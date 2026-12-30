// Área de desenho: zoom, deslocação, ferramentas, seleção e barra de estado.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as KE, type PointerEvent as PE } from 'react'
import { layerEditavel, useEditor } from '../estado/editor'
import { criarObjeto, pontosNecessarios } from '../modelo/criar'
import { aGrelha, ajustar, ajustarDeslocacao, distancia, limites, limitesTodos, ortogonal, pontosNotaveis } from '../modelo/geometria'
import { construirLegenda, numerosDaLegenda, objetosVisiveis } from '../modelo/legenda'
import { formatarMm } from '../modelo/numeros'
import { contornos, pecaEm, pecasDe } from '../modelo/pecas'
import type { Grelha, Ponto } from '../modelo/tipos'
import { limitesFundo, pontosFundo } from '../modelo/fundo'
import { lerMarca } from '../modelo/ponteTermica'
import { ampliar, enquadrar, paraEcra, paraModelo, type Vista } from '../modelo/vista'
import { centro, dizerPonto, dizerSelecao, passoDaSeta, seguinte, trazer } from '../modelo/teclado'
import { t } from '../textos'
import { DesenhoPonte } from './DesenhoPonte'
import { usePsi } from './usePsi'
import { Pinos } from './Pinos'
import { DesenhoObjeto, RAIO_ETIQUETA } from './DesenhoObjeto'
import { DesenhoFundo } from './DesenhoFundo'
import { FundoGrelha, REGUA, Reguas } from './Reguas'

const PX_POR_MM = 96 / 25.4
const TOLERANCIA = 9
type Gesto =
  | { tipo: 'pan'; ultimo: Ponto }
  | { tipo: 'mover'; inicio: Ponto; inicioEcra: Ponto; ativo: boolean }
  | { tipo: 'marcar'; inicioEcra: Ponto }

export const emCampo = (alvo: EventTarget | null) =>
  alvo instanceof HTMLElement && (/^(INPUT|SELECT|TEXTAREA)$/.test(alvo.tagName) || alvo.isContentEditable)

/** Só os pontos do fundo ao alcance do que se move: um fundo pode ter milhares. */
function pertoDe(fundo: Ponto[], movidos: Ponto[], d: Ponto, tolerancia: number): Ponto[] {
  if (!movidos.length || !fundo.length) return []
  const xs = movidos.map((p) => p.x + d.x), ys = movidos.map((p) => p.y + d.y), [x1, x2, y1, y2] = [Math.min(...xs) - tolerancia, Math.max(...xs) + tolerancia, Math.min(...ys) - tolerancia, Math.max(...ys) + tolerancia]
  return fundo.filter((p) => p.x >= x1 && p.x <= x2 && p.y >= y1 && p.y <= y2)
}

export function AreaDesenho() {
  const { doc, selecao, ferramenta, layerAtivo, grelha, ajuste, aviso, confirmacao, realce, verPonte } = useEditor()
  const acoes = useEditor.getState()
  const svg = useRef<SVGSVGElement>(null)
  const [dim, setDim] = useState({ l: 0, a: 0 })
  const [vista, setVista] = useState<Vista | null>(null)
  const [cursor, setCursor] = useState<{ ponto: Ponto; aPonto: boolean } | null>(null)
  const [rascunho, setRascunho] = useState<Ponto[]>([])
  const [desvio, setDesvio] = useState<Ponto | null>(null)
  const [espaco, setEspaco] = useState(false)
  const gesto = useRef<Gesto | null>(null)
  /** Foco pelo teclado: muda a ajuda. `aponta`: o ponto a marcar é o das setas, não o do rato. */
  const [teclado, setTeclado] = useState(false), [aponta, setAponta] = useState(false)

  const visiveis = useMemo(() => {
    const layers = new Map(doc.layers.map((l) => [l.id, l]))
    return doc.objetos.flatMap((o) => { const l = layers.get(o.layerId); return l?.visivel ? [{ o, cor: l.cor }] : [] })
  }, [doc])
  const ponte = useMemo(() => (verPonte === 'desenho' ? null : lerMarca(doc, t)), [doc, verPonte]), psi = usePsi(verPonte === 'temperaturas' ? doc : null)
  const pecas = useMemo(() => visiveis.flatMap(({ o }) => pecasDe(o)), [visiveis])
  const arestas = useMemo(() => contornos(pecas), [pecas])
  const numeros = useMemo(() => {
    const daLegenda = numerosDaLegenda(construirLegenda(doc))
    const objetos = visiveis.map(({ o }) => o)
    return new Map(objetos.flatMap((o) => (o.tipo === 'etiqueta' ? [[o.id, daLegenda.get(pecaEm(objetos, o.a)?.materialId ?? '')] as const] : [])))
  }, [doc, visiveis])
  const pontos = useMemo(() => visiveis.flatMap(({ o }) => pontosNotaveis(o)), [visiveis])

  const doFundo = useMemo(() => (doc.fundo ? pontosFundo(doc.fundo) : []), [doc.fundo])
  // Ao mover o fundo, agarra-se primeiro um ponto dele e depois um do desenho
  const agarrar = useMemo(() => (ferramenta === 'fundo' ? (rascunho.length ? pontos : doFundo) : [...pontos, ...doFundo]), [ferramenta, rascunho.length, pontos, doFundo])

  const verTudo = useCallback(() => {
    const d = useEditor.getState().doc
    const [a, b] = [limitesTodos(d.objetos, d.escala), d.fundo ? limitesFundo(d.fundo) : null]
    const tudo = a && b ? { x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1), x2: Math.max(a.x2, b.x2), y2: Math.max(a.y2, b.y2) } : a ?? b
    const v = enquadrar(tudo ?? { x1: 0, y1: 0, x2: 1000, y2: 800 }, dim.l - REGUA, dim.a - REGUA, 30)
    setVista({ ...v, ox: v.ox + REGUA, oy: v.oy + REGUA })
  }, [dim])

  useLayoutEffect(() => {
    const obs = new ResizeObserver(([e]) => setDim({ l: e.contentRect.width, a: e.contentRect.height }))
    obs.observe(svg.current!)
    return () => obs.disconnect()
  }, [])
  useEffect(() => { if (!vista && dim.l > 0) verTudo() }, [vista, dim, verTudo])
  useEffect(() => {
    setRascunho([]); setDesvio(null); gesto.current = null
    // Escolhida a ferramenta, segue-se logo para o desenho
    if (ferramenta !== 'selecionar') svg.current!.focus({ preventScroll: true })
  }, [ferramenta])

  // A roda tem de ser ouvida fora do React para se poder impedir o zoom da página
  useEffect(() => {
    const el = svg.current!
    const roda = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      const centro = { x: e.clientX - r.left, y: e.clientY - r.top }
      const k = e.deltaMode === 1 ? 16 : 1
      setVista((v) => v && (e.ctrlKey || e.metaKey
        ? ampliar(v, Math.exp(Math.max(-60, Math.min(60, -e.deltaY * k)) * 0.008), centro)
        : { ...v, ox: v.ox - (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * k, oy: v.oy - (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * k }))
    }
    el.addEventListener('wheel', roda, { passive: false })
    return () => el.removeEventListener('wheel', roda)
  }, [])

  const terminar = useCallback((ps: Ponto[], fechada = false) => {
    const e = useEditor.getState()
    if (e.ferramenta === 'comentario') { e.escolherFerramenta('selecionar'); useEditor.setState({ pontoComentario: ps[0], comentario: null }); return }
    if (e.ferramenta === 'fundo') {
      const f = e.doc.fundo
      if (f) e.alterarFundo({ dx: f.dx + ps[1].x - ps[0].x, dy: f.dy + ps[1].y - ps[0].y })
      e.escolherFerramenta('selecionar'); return
    }
    const feito = criarObjeto(e.ferramenta, ps, e.layerAtivo, fechada)
    const o = feito?.tipo === 'etiqueta' ? { ...feito, objetoId: pecaEm(objetosVisiveis(e.doc), feito.a)?.objetoId ?? '' } : feito
    setRascunho([])
    if (o && e.acrescentar(o) && (o.tipo === 'texto' || o.tipo === 'elemento')) {
      e.escolherFerramenta('selecionar')
      e.selecionar([o.id])
    }
  }, [])

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (emCampo(e.target)) return
      if (e.key === ' ' && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); setEspaco(true) }
      if (e.key === 'Enter' && rascunho.length > 1 && ferramenta === 'polilinha') { e.preventDefault(); terminar(rascunho) }
      if (e.key === 'Escape') {
        if (desvio) { gesto.current = null; setDesvio(null) }
        else if (rascunho.length) setRascunho([])
        else if (ferramenta !== 'selecionar') acoes.escolherFerramenta('selecionar')
        else acoes.selecionar([])
      }
    }
    const solta = (e: KeyboardEvent) => { if (e.key === ' ') setEspaco(false) }
    const larga = () => setEspaco(false)
    window.addEventListener('keydown', tecla); window.addEventListener('keyup', solta); window.addEventListener('blur', larga)
    return () => { window.removeEventListener('keydown', tecla); window.removeEventListener('keyup', solta); window.removeEventListener('blur', larga) }
  }, [rascunho, ferramenta, desvio, acoes, terminar])

  const noEcra = (e: PE): Ponto => { const r = svg.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  const noModelo = (e: PE) => {
    const p = paraModelo(vista!, noEcra(e))
    // A etiqueta aponta para dentro do material: o primeiro ponto não se agarra a cantos nem à grelha
    if (ferramenta === 'comentario' || (ferramenta === 'etiqueta' && !rascunho.length)) return { ponto: p, aPonto: false }
    const r = ajuste ? ajustar(p, grelha, ferramenta === 'fundo' ? agarrar : [...agarrar, ...rascunho], TOLERANCIA / vista!.zoom) : { ponto: p, aPonto: false }
    const ultimo = rascunho[rascunho.length - 1]
    return e.shiftKey && ultimo && ferramenta !== 'cota' ? { ponto: ortogonal(ultimo, r.ponto), aPonto: false } : r
  }

  const marcar = (p: Ponto) => {
    if (ferramenta !== 'fundo' && ferramenta !== 'comentario' && !layerEditavel(doc, layerAtivo)) { useEditor.setState({ aviso: t.avisos.layerIndisponivel }); return }
    if (ferramenta === 'polilinha' && rascunho.length > 2 && distancia(p, rascunho[0]) === 0) return terminar(rascunho, true)
    if (ferramenta === 'etiqueta' && !rascunho.length && !pecaEm(visiveis.map(({ o }) => o), p)) { useEditor.setState({ aviso: t.avisos.semMaterial }); return }
    if (aviso) acoes.limparAviso()
    const ultimo = rascunho[rascunho.length - 1]
    if (ultimo && distancia(p, ultimo) === 0) return
    const ps = [...rascunho, p]
    if (ps.length >= pontosNecessarios[ferramenta]) terminar(ps)
    else setRascunho(ps)
  }

  const teclar = (e: KE<SVGSVGElement>) => {
    if (!vista || e.altKey || e.ctrlKey || e.metaKey) return
    setTeclado(true)
    const feito = () => { e.preventDefault(); e.stopPropagation() }
    if (e.key === '+' || e.key === '=') { feito(); return aoCentro(1.25) }
    if (e.key === '-') { feito(); return aoCentro(1 / 1.25) }
    if (e.key === '0') { feito(); return verTudo() }
    const mostrar = (p: Ponto) => setVista((v) => v && trazer(v, p, dim.l, dim.a, REGUA + 24))
    if (ferramenta === 'selecionar') {
      const px = passoDaSeta(e.key, e.shiftKey, 40)
      if (e.key === 'Enter') {
        feito()
        const o = seguinte(doc, selecao, e.shiftKey ? -1 : 1)
        if (o) { acoes.selecionar([o.id]); mostrar(centro(o)) }
      } else if (px && !selecao.length) { feito(); setVista({ ...vista, ox: vista.ox - px.x, oy: vista.oy + px.y }) }
      return // com objetos escolhidos, as setas movem-nos (App)
    }
    const d = passoDaSeta(e.key, e.shiftKey, grelha)
    // Enter com a polilinha feita ao rato continua a terminá-la
    if (!d && (e.key !== 'Enter' || (!aponta && rascunho.length))) return
    feito()
    const meio = paraModelo(vista, { x: dim.l / 2, y: dim.a / 2 }), de = cursor?.ponto ?? meio
    if (d || !aponta) {
      const p = { x: aGrelha(de.x, grelha) + (d?.x ?? 0), y: aGrelha(de.y, grelha) + (d?.y ?? 0) }
      setCursor({ ponto: p, aPonto: false }); setAponta(true); mostrar(p); return
    }
    const ultimo = rascunho[rascunho.length - 1]
    if (ferramenta === 'polilinha' && rascunho.length > 1 && distancia(de, ultimo) === 0) terminar(rascunho)
    else marcar(de)
  }

  const baixar = (e: PE<SVGSVGElement>) => {
    if (!vista) return
    setTeclado(false)
    svg.current!.focus({ preventScroll: true })
    svg.current!.setPointerCapture(e.pointerId)
    const ecra = noEcra(e)
    if (e.button === 1 || (e.button === 0 && espaco)) { gesto.current = { tipo: 'pan', ultimo: ecra }; return }
    if (e.button !== 0) return
    if (ferramenta !== 'selecionar') { gesto.current = { tipo: 'marcar', inicioEcra: ecra }; marcar(noModelo(e).ponto); return }
    const id = (e.target as Element).closest('[data-id]')?.getAttribute('data-id')
    const o = doc.objetos.find((x) => x.id === id)
    if (!o || !layerEditavel(doc, o.layerId)) { if (!e.shiftKey) acoes.selecionar([]); return }
    if (e.shiftKey) { acoes.selecionar(selecao.includes(o.id) ? selecao.filter((x) => x !== o.id) : [...selecao, o.id]); return }
    if (!selecao.includes(o.id)) acoes.selecionar([o.id])
    gesto.current = { tipo: 'mover', inicio: paraModelo(vista, ecra), inicioEcra: ecra, ativo: false }
  }

  const andar = (e: PE<SVGSVGElement>) => {
    if (!vista) return
    const g = gesto.current
    const ecra = noEcra(e)
    if (g?.tipo === 'pan') {
      const { x, y } = g.ultimo
      g.ultimo = ecra
      setVista((v) => v && { ...v, ox: v.ox + ecra.x - x, oy: v.oy + ecra.y - y })
      return
    }
    setCursor(noModelo(e)); setAponta(false)
    if (g?.tipo === 'mover') {
      if (!g.ativo && distancia(ecra, g.inicioEcra) < 4) return
      g.ativo = true
      const p = paraModelo(vista, ecra)
      let d = { x: p.x - g.inicio.x, y: p.y - g.inicio.y }
      if (e.shiftKey) d = ortogonal({ x: 0, y: 0 }, d)
      if (ajuste) {
        const movidos = doc.objetos.filter((o) => selecao.includes(o.id)).flatMap(pontosNotaveis)
        const fixos = [...visiveis.filter(({ o }) => !selecao.includes(o.id)).flatMap(({ o }) => pontosNotaveis(o)), ...pertoDe(doFundo, movidos, d, TOLERANCIA / vista.zoom)]
        d = ajustarDeslocacao(d, movidos, fixos, grelha, TOLERANCIA / vista.zoom)
      }
      setDesvio(d)
    }
  }

  const soltar = (e: PE<SVGSVGElement>) => {
    const g = gesto.current
    gesto.current = null
    if (g?.tipo === 'mover' && desvio) acoes.moverSelecao(desvio.x, desvio.y)
    setDesvio(null)
    // Também se pode desenhar arrastando, sem segundo clique
    if (g?.tipo === 'marcar' && pontosNecessarios[ferramenta] === 2 && rascunho.length === 1 && distancia(noEcra(e), g.inicioEcra) > 6) marcar(noModelo(e).ponto)
  }

  const aoCentro = (f: number) => setVista((v) => v && ampliar(v, f, { x: dim.l / 2, y: dim.a / 2 }))
  const previa = cursor && rascunho.length ? criarObjeto(ferramenta, [...rascunho, cursor.ponto], layerAtivo) : null
  const corAtiva = doc.layers.find((l) => l.id === layerAtivo)?.cor ?? '#22282b'
  const g = vista && `translate(${vista.ox} ${vista.oy}) scale(${vista.zoom})`

  return (
    <>
      <svg ref={svg} className="area" tabIndex={0} role="application" aria-label={t.desenho} aria-describedby="ajuda-desenho"
        onKeyDown={teclar} onFocus={(e) => setTeclado(e.currentTarget.matches(':focus-visible'))} onBlur={() => setTeclado(false)}
        style={{ cursor: espaco ? 'grab' : ferramenta === 'selecionar' ? 'default' : 'crosshair' }}
        onPointerDown={baixar} onPointerMove={andar} onPointerUp={soltar}
        onPointerCancel={() => { gesto.current = null; setDesvio(null) }} onPointerLeave={() => { if (!aponta) setCursor(null) }}>
        {vista && (
          <>
            <FundoGrelha vista={vista} grelha={grelha} />
            <g transform={g!}>
              {doc.fundo && <g transform={ferramenta === 'fundo' && rascunho[0] && cursor ? `translate(${cursor.ponto.x - rascunho[0].x} ${rascunho[0].y - cursor.ponto.y})` : undefined}><DesenhoFundo f={doc.fundo} /></g>}
              {visiveis.map(({ o, cor }) => {
                const d = desvio && selecao.includes(o.id) ? desvio : null
                return (
                  <g key={o.id} transform={d ? `translate(${d.x} ${-d.y})` : undefined}>
                    <DesenhoObjeto o={o} cor={cor} escala={doc.escala} proprios={doc.materiais} contornos={arestas} numero={numeros.get(o.id)} />
                  </g>
                )
              })}
              {previa && <g opacity={0.6} pointerEvents="none"><DesenhoObjeto o={previa} cor={corAtiva} escala={doc.escala} proprios={doc.materiais} /></g>}
              {ponte && <DesenhoPonte p={ponte} escala={doc.escala} temperaturas={psi?.ok ? psi.valor : undefined} />}
              {realce && <g className="realce" pointerEvents="none">{pecas.filter((q) => q.materialId === realce).map((q) => <polygon key={q.chave} points={q.poligono.map((v) => `${v.x},${-v.y}`).join(' ')} />)}</g>}
            </g>
            <g pointerEvents="none" className="marcas">
              {doc.objetos.filter((o) => selecao.includes(o.id)).map((o) => {
                const c = limites(o)
                if (o.tipo === 'etiqueta') {
                  const p = paraEcra(vista, { x: o.b.x + (desvio?.x ?? 0), y: o.b.y + (desvio?.y ?? 0) })
                  return <circle key={o.id} className="selecao" cx={p.x} cy={p.y} r={RAIO_ETIQUETA * doc.escala * vista.zoom + 4} />
                }
                const p = paraEcra(vista, { x: c.x1 + (desvio?.x ?? 0), y: c.y2 + (desvio?.y ?? 0) })
                const largura = o.tipo === 'texto' ? o.conteudo.length * o.altura * doc.escala * 0.56 * vista.zoom : (c.x2 - c.x1) * vista.zoom
                const altura = o.tipo === 'texto' ? o.altura * doc.escala * vista.zoom : (c.y2 - c.y1) * vista.zoom
                return <rect key={o.id} className="selecao" x={p.x - 3} y={(o.tipo === 'texto' ? p.y - altura : p.y) - 3} width={largura + 6} height={altura + 6} />
              })}
              {rascunho.map((q, i) => { const p = paraEcra(vista, q); return <circle key={i} cx={p.x} cy={p.y} r={3.5} className="ponto" /> })}
              {cursor && ferramenta !== 'selecionar' && (() => {
                const p = paraEcra(vista, cursor.ponto)
                return cursor.aPonto ? <rect x={p.x - 5} y={p.y - 5} width={10} height={10} className="iman" /> : <circle cx={p.x} cy={p.y} r={3} className="ponto" />
              })()}
            </g>
            <Pinos vista={vista} clicavel={ferramenta === 'selecionar'} />
            <Reguas vista={vista} largura={dim.l} altura={dim.a} />
          </>
        )}
      </svg>
      <p className="so-leitor" aria-live="polite">{ferramenta === 'selecionar' ? dizerSelecao(doc, selecao, t) : aponta && cursor ? `${dizerPonto(doc, cursor.ponto, t)}${rascunho.length ? `. ${t.teclado.marcados}: ${rascunho.length}` : ''}` : ''}</p>
      <footer>
        <span className="coord">x {cursor ? formatarMm(cursor.ponto.x) : '–'}</span>
        <span className="coord">y {cursor ? formatarMm(cursor.ponto.y) : '–'} mm</span>
        <label>{t.estado.grelha} <select value={grelha} onChange={(e) => acoes.definirGrelha(Number(e.target.value) as Grelha)}>
          {[1, 5, 10].map((v) => <option key={v} value={v}>{v} mm</option>)}</select></label>
        <button aria-pressed={ajuste} onClick={acoes.alternarAjuste}>{t.estado.ajuste} {ajuste ? t.estado.ligado : t.estado.desligado}</button>
        <span id="ajuda-desenho" className={aviso ? `ajuda ${aviso === confirmacao ? 'feito' : 'aviso'}` : 'ajuda'} role="status">{aviso ?? (teclado ? (ferramenta === 'selecionar' || ferramenta === 'polilinha' ? t.teclado[ferramenta] : t.teclado.desenhar) : t.ajudas[ferramenta])}</span>
        <button aria-label={t.estado.reduzir} onClick={() => aoCentro(1 / 1.25)}>−</button>
        <span className="zoom" title={t.estado.papel}>{vista ? Math.round((vista.zoom * doc.escala / PX_POR_MM) * 100) : 100}%</span>
        <button aria-label={t.estado.ampliar} onClick={() => aoCentro(1.25)}>+</button>
        <button onClick={verTudo}>{t.estado.enquadrar}</button>
      </footer>
    </>
  )
}
