// Página «Relatórios»: linhas de cálculo do projeto, marcadas no desenho, e os relatórios de cada uma.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useEditor } from '../estado/editor'
import { escreverSvg } from '../exportar/svg'
import { calcularCarbono } from '../modelo/carbono'
import { calcularBalancoAnual } from '../modelo/balancoAnual'
import { calcularCondensacao } from '../modelo/condensacao'
import { calcularExigencias, resumoU } from '../modelo/exigencias'
import type { LinhaRelatorio } from '../modelo/relatorio'
import { caixaFormas, formasDesenho, transformar } from '../modelo/desenho'
import { dizerPonto, passoDaSeta } from '../modelo/teclado'
import { limitesTodos } from '../modelo/geometria'
import { formasLinha } from '../modelo/folhaRelatorios'
import { ortogonal } from '../modelo/geometria'
import { documentoDe, nomeCompleto } from '../modelo/projeto'
import { relatorioBalanco } from '../modelo/relatorioBalanco'
import { LARGURA_GLASER, relatorioCondensacao } from '../modelo/relatorioCondensacao'
import { relatorioCarbono } from '../modelo/relatorioCarbono'
import { relatorioExigencias } from '../modelo/relatorioExigencias'
import { comLocalDaObra, JANELA, localDaJanela } from '../modelo/comparaU'
import { calcularJanela } from '../modelo/janela'
import { relatorioJanela } from '../modelo/relatorioJanela'
import { relatorioSol } from '../modelo/relatorioSol'
import { calcularPassos } from '../modelo/passos'
import { relatorioPassos } from '../modelo/relatorioPassos'
import { relatorioSom } from '../modelo/relatorioSom'
import { relatorioTermico } from '../modelo/relatorioTermico'
import { calcularSom } from '../modelo/som'
import { formasPonte, lerMarca } from '../modelo/ponteTermica'
import { ligacoesDe, relatorioPontes } from '../modelo/relatorioPontes'
import { atravessar, calcularTermica } from '../modelo/termica'
import { novoId, VENTILACOES, type Documento, type LinhaCalculo, type Ponto, type Ventilacao } from '../modelo/tipos'
import { t } from '../textos'
import { RelatorioPontes } from './RelatorioPontes'
import { SomPassos } from './SomPassos'
import { Separadores } from './Separadores'
import { DesenhoJanela, Janela, JuntarJanela } from './Janela'
import { BalancoAnual } from './BalancoAnual'
import { Chuva } from './Chuva'
import { Condensacao } from './Condensacao'
import { ComparaSolucoes, EscolhasLegais, MaximoLegal } from './Exigencias'
import { Fonte, TabelaRelatorio } from './TabelaRelatorio'
import { FolhaRelatorios } from './FolhaRelatorios'

const x = t.relatorios

/** Desenho com a linha a vermelho. Em `marcar`, dois cliques fazem uma linha nova. */
function Desenho({ doc, linha, marcar, aoMarcar, comPonte }: { comPonte: boolean; doc: Documento; linha: LinhaCalculo | undefined; marcar: boolean; aoMarcar(a: Ponto, b: Ponto): void }) {
  const svg = useRef<SVGSVGElement>(null)
  const [a, setA] = useState<Ponto | null>(null)
  const [cursor, setCursor] = useState<Ponto | null>(null)
  const [aponta, setAponta] = useState(false)
  useEffect(() => { setA(null); setCursor(null); setAponta(false); if (marcar) svg.current?.focus({ preventScroll: true }) }, [marcar])
  const k = 1 / doc.escala
  const quadro = useMemo(() => {
    const travessia = linha && !marcar ? atravessar(doc, linha) : null, ponte = comPonte ? lerMarca(doc, t) : null
    // Sem as etiquetas da legenda: aqui os números são os da tabela, pela ordem das camadas
    const formas = [...formasDesenho({ ...doc, objetos: doc.objetos.filter((o) => o.tipo !== 'etiqueta') }), ...(travessia ? formasLinha(travessia, doc.escala) : []), ...(ponte ? formasPonte(ponte, doc.escala) : [])], c = caixaFormas(formas)
    if (!c) return null
    const dx = 5 - c.x1 * k, dy = 5 - c.y1 * k, l = (c.x2 - c.x1) * k + 10, h = (c.y2 - c.y1) * k + 10
    return { dx, dy, l, h, src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(escreverSvg(transformar(formas, k, dx, dy), l, h, doc.nome))}` }
  }, [doc, linha, marcar, k, comPonte])
  if (!quadro) return <p className="nota">{t.folha.vazia}</p>
  const { dx, dy, l, h, src } = quadro
  const ponto = (e: React.PointerEvent): Ponto => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse())
    return { x: Math.round((p.x - dx) / k), y: Math.round((h - p.y - dy) / k) }
  }
  const b = a && cursor && ortogonal(a, cursor), em = (p: Ponto) => ({ x: p.x * k + dx, y: h - (p.y * k + dy) })
  const clicar = (e: React.PointerEvent) => {
    if (marcar) { setAponta(false); por(ponto(e)) }
  }
  const por = (p: Ponto) => {
    if (!a) { setA(p); setCursor(p); return }
    const fim = ortogonal(a, p)
    if (fim.x === a.x && fim.y === a.y) return
    aoMarcar(a, fim)
  }
  const teclar = (e: React.KeyboardEvent) => {
    if (!marcar || e.altKey || e.ctrlKey || e.metaKey) return
    const d = passoDaSeta(e.key, e.shiftKey, 10)
    if (!d && e.key !== 'Enter') return
    e.preventDefault()
    const c = limitesTodos(doc.objetos, doc.escala)!, de = cursor ?? { x: Math.round((c.x1 + c.x2) / 20) * 10, y: Math.round((c.y1 + c.y2) / 20) * 10 }
    if (d || !aponta) { setAponta(true); setCursor({ x: de.x + (d?.x ?? 0), y: de.y + (d?.y ?? 0) }) }
    else por(de)
  }
  return (
    <><svg ref={svg} tabIndex={marcar ? 0 : undefined} onKeyDown={teclar} viewBox={`0 0 ${l} ${h}`} preserveAspectRatio="xMidYMin meet" className={marcar ? 'marcar' : undefined} role={marcar ? 'application' : 'img'} aria-label={`${nomeCompleto(doc)}${linha ? `, ${x.comLinha}` : ''}`} onPointerDown={clicar} onPointerMove={(e) => { if (a) { setCursor(ponto(e)); setAponta(false) } }}>
      <image href={src} width={l} height={h} />
      {a && b && <path d={`M${em(a).x} ${em(a).y}L${em(b).x} ${em(b).y}`} />}
      {a && <circle cx={em(a).x} cy={em(a).y} r={1.1} />}
      {aponta && cursor && <circle className="aponta" cx={em(cursor).x} cy={em(cursor).y} r={1.4} />}
    </svg><p className="so-leitor" aria-live="polite">{aponta && cursor ? `${dizerPonto(doc, cursor, t)}${a ? `. ${t.teclado.marcados}: 1` : ''}` : ''}</p></>
  )
}

const ABAS = ['termica', 'janela', 'carbono', 'som', 'exigencias', 'pontes'] as const
/** Ordem das folhas do PDF. */
const FOLHAS = ['termica', 'condensacao', 'balanco', 'carbono', 'som', 'exigencias'] as const
export type Aba = (typeof ABAS)[number]
export interface Preencher { materialId: string; espessura: number; detalheId: string; dado: Exclude<Aba, 'pontes' | 'exigencias' | 'janela'> | 'vapor' }

export function Relatorios({ aba, aoMudarAba, aoPreencher }: { aba: Aba; aoMudarAba(a: Aba): void; aoPreencher(p: Preencher): void }) {
  const projeto = useEditor((s) => s.projeto), ativo = useEditor((s) => s.ativo)
  const { definirLinha, apagarLinha, definirJanela } = useEditor.getState()
  const [linhaId, setLinhaId] = useState<string | null>(null)
  const [marcar, setMarcar] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [folha, setFolha] = useState(false)
  const d = projeto.detalhes.find((y) => y.id === ativo) ?? projeto.detalhes[0]
  const doc = useMemo(() => documentoDe(projeto, d.id), [projeto, d.id])
  const linhas = d.linhas ?? [], guardada = linhas.find((l) => l.id === linhaId) ?? linhas[0]
  const linha = useMemo(() => guardada && comLocalDaObra(projeto, guardada), [projeto, guardada])
  const conta = useMemo(() => (linha ? calcularTermica(doc, linha) : null), [doc, linha])
  const condensacao = useMemo(() => (conta && linha ? calcularCondensacao(conta, linha) : null), [conta, linha])
  const balanco = useMemo(() => (conta && linha && condensacao ? calcularBalancoAnual(conta, linha, condensacao) : null), [conta, linha, condensacao])
  const passos = useMemo(() => (linha ? calcularPassos(doc, linha) : null), [doc, linha]), relPassos = useMemo(() => passos && relatorioPassos(passos.conta, t), [passos])
  const exigencias = useMemo(() => (conta && linha ? calcularExigencias(conta, linha, passos?.conta.L ?? null) : null), [conta, linha, passos])
  const relatorios = useMemo(() => {
    const carbono = linha && calcularCarbono(doc, linha), som = linha && calcularSom(doc, linha)
    return conta && condensacao && balanco && carbono && som && exigencias ? { termica: relatorioTermico(conta, t, exigencias.chuva), condensacao: relatorioCondensacao(condensacao, t), balanco: relatorioBalanco(balanco, LARGURA_GLASER, t), carbono: relatorioCarbono(carbono, t, new Date().getFullYear(), conta.entreEspacos), som: relatorioSom(som, t, conta.entreEspacos), exigencias: relatorioExigencias(exigencias, t) } : null
  }, [doc, linha, conta, condensacao, balanco, exigencias])
  const daJanela = aba === 'janela', localJanela = useMemo(() => localDaJanela(projeto, d), [projeto, d]), janela = useMemo(() => (d.janela ? calcularJanela(d.janela, localJanela) : null), [d.janela, localJanela]), relJanela = useMemo(() => janela && relatorioJanela(janela, t), [janela])
  /** A parede que a linha atravessa desenha-se à volta da janela. */
  const parede = useMemo(() => (conta && conta.fluxo === 'horizontal' && !conta.terreno && conta.camadas.length ? conta.camadas : null), [conta]), relSol = useMemo(() => janela && relatorioSol(janela, parede, t), [janela, parede])
  const daPonte = aba === 'pontes', ligacoes = useMemo(() => (daPonte ? ligacoesDe(projeto, t) : []), [projeto, daPonte]), relPontes = useMemo(() => relatorioPontes(ligacoes, t), [ligacoes])
  const rel = aba === 'pontes' || aba === 'janela' ? null : relatorios?.[aba], todos = useMemo(() => [...(relatorios ? FOLHAS.flatMap((y) => (y === 'som' && relPassos ? [relatorios.som, relPassos] : [relatorios[y]])) : []), ...(relJanela ? [relJanela] : []), ...(relSol ? [relSol] : [])], [relatorios, relPassos, relJanela, relSol])
  const vazio = !d.objetos.length
  useEffect(() => {
    if (!marcar) return
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMarcar(false); setErro(null) } }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [marcar])
  const nova = useRef<HTMLButtonElement>(null), marcou = useRef(false)
  useEffect(() => { if (marcou.current && !marcar && !document.activeElement?.closest('button, input, a')) nova.current?.focus({ preventScroll: true }); marcou.current = marcar }, [marcar])
  const escolher = (detalhe: string, l: string | null) => { useEditor.getState().abrirDetalhe(detalhe); setLinhaId(l); setMarcar(false); setErro(null) }
  const preencher = (l: LinhaRelatorio, dado: Preencher['dado']) => aoPreencher({ materialId: l.preencher!, espessura: conta!.camadas[l.numero! - 1].espessura, detalheId: d.id, dado })
  const aoMarcar = (a: Ponto, b: Ponto) => {
    if (!atravessar(doc, { a, b })) { setErro(x.naoAtravessa); setMarcar(false); return }
    const l = { id: novoId(), a, b }
    definirLinha(d.id, l); setLinhaId(l.id); setMarcar(false); setErro(null)
  }
  const formula = rel && <><h2>{x.formula}</h2>
    <div className="formula">{rel.formula.map((f) => <div key={f}>{f}</div>)}{rel.fonteFormula && <div><Fonte texto={rel.fonteFormula.texto} url={rel.fonteFormula.ligacao} /></div>}{aba !== 'exigencias' && <div><a href="../contas/" target="_blank" rel="noopener noreferrer">{t.contas.ver}</a></div>}</div></>
  return (
    <section role="main" className="pagina relatorios" aria-label={t.paginas.relatorios}>
      <div className="esquerda">
        <ul>{projeto.detalhes.flatMap((y) => {
          const ls = !daPonte && !daJanela && y.linhas?.length ? y.linhas : [null]
          return ls.map((l, i) => {
            const aqui = y.id === d.id && (daPonte || daJanela || (l?.id ?? null) === (linha?.id ?? null))
            return <li key={y.id + (l?.id ?? '')}><button aria-pressed={aqui} onClick={() => escolher(y.id, l?.id ?? null)}>{nomeCompleto(y)} <span>{[y.nota, ls.length > 1 ? `${x.linha} ${i + 1}` : '', l || daPonte || daJanela ? '' : x.semLinha].filter(Boolean).join('. ')}</span></button></li>
          })
        })}</ul>
        {!daPonte && !daJanela && <><div className="linha">
          <button ref={nova} aria-pressed={marcar} disabled={vazio} onClick={() => { setMarcar(!marcar); setErro(null) }}>{marcar ? x.cancelar : x.nova}</button>
          {linha && !marcar && <><button className="simples" onClick={() => definirLinha(d.id, { ...guardada, a: linha.b, b: linha.a })}>{x.trocar}</button><button className="simples" onClick={() => { apagarLinha(d.id, linha.id); setLinhaId(null) }}>{x.apagar}</button></>}
        </div>
        <p className={erro ? 'erro' : 'nota'} role="status">{erro ?? (marcar ? x.marca : x.ajuda)}</p></>}
        {daJanela && janela && (janela.areas || !janela.escolha.horizontal) ? <DesenhoJanela janela={janela.escolha} parede={parede} /> : <Desenho key={d.id} doc={doc} linha={daPonte || daJanela ? undefined : linha} marcar={marcar} aoMarcar={aoMarcar} comPonte={daPonte} />}
      </div>
      <div className="direita">
        <div className="topo"><h1>{daPonte ? projeto.nome || t.documento.projetoSemNome : nomeCompleto(d)}</h1><button className="principal" disabled={daPonte ? !ligacoes.length : !todos.length} onClick={() => setFolha(true)}>{x.ver}</button></div>
        <Separadores rotulo={x.separadores} prefixo="rel" painel="relatorio" opcoes={ABAS} nomes={x.abas} ativo={aba} aoMudar={(y) => { setMarcar(false); setErro(null); aoMudarAba(y) }} />
        <div id="relatorio" role="tabpanel" aria-labelledby={`rel-${aba}`}>
        {aba === 'pontes' ? <RelatorioPontes ligacoes={ligacoes} rel={relPontes} /> : daJanela ? (janela ? <Janela key={d.id} conta={janela} local={localJanela} comLinha={linhas.length > 0} aoMudar={(j) => definirJanela(d.id, j)} aoRetirar={() => definirJanela(d.id)} aoAbrirLocal={() => { setLinhaId(linhas[0].id); aoMudarAba('exigencias') }} /> : <JuntarJanela horizontal={d.modelo?.id === 'claraboia'} aoMudar={(j) => definirJanela(d.id, j)} />) : !linha ? <p className="nota">{vazio ? t.folha.vazia : x.semLinhaAjuda}</p> : !rel || !conta ? <p className="erro">{x.perdida}</p> : <>
          <p className="resultado"><strong>{rel.resultado}</strong> <span>{rel.nota}</span></p>
          {rel.complemento && <p className="nota">{rel.complemento}</p>}
          {aba === 'termica' && exigencias && <MaximoLegal conta={exigencias} aoAbrir={() => aoMudarAba('exigencias')} />}
          {rel.avisos.map((a) => <p key={a} className="diferente">{a}</p>)}
          {aba === 'termica' && <label className="opcao"><input type="checkbox" checked={conta.entreEspacos} onChange={(e) => { const { entreEspacos: _, ...l } = guardada; definirLinha(d.id, e.target.checked ? { ...l, entreEspacos: true } : l) }} />{x.entre}</label>}
          {aba === 'termica' && conta.caixa && <><div className="campo ventilacao"><label htmlFor="rel-ventilacao">{x.ventilacao}</label><select id="rel-ventilacao" value={conta.caixa.ventilacao ?? 'nao'} onChange={(e) => { const { ventilacao: _, ...l } = guardada; definirLinha(d.id, e.target.value === 'nao' ? l : { ...l, ventilacao: e.target.value as Ventilacao }) }}>{(['nao', ...VENTILACOES] as const).map((k) => <option key={k} value={k}>{x.ventilacoes[k]}</option>)}</select></div><p className="nota">{x.ventilacaoNota}</p></>}
          {aba === 'exigencias' && exigencias && <EscolhasLegais conta={exigencias} aoMudar={(legal) => definirLinha(d.id, { ...guardada, legal })} />}
          {aba === 'exigencias' && <ComparaSolucoes projeto={projeto} atual={d.id + linha.id} aoEscolher={(detalhe, l) => { if (l === JANELA) { escolher(detalhe, null); aoMudarAba('janela') } else escolher(detalhe, l) }} />}
          {aba !== 'exigencias' && formula}
          <h2>{rel.dados}</h2>
          <TabelaRelatorio rel={rel} aoPreencher={(l) => { if (aba !== 'exigencias') preencher(l, aba) }} />
          {aba === 'exigencias' && formula}
          <h2>{x.naoInclui}</h2>
          <ul>{rel.exclusoes.map((e) => <li key={e}>{e}</li>)}</ul>
          {aba === 'termica' && exigencias?.chuva && <Chuva doc={doc} linha={linha} termica={conta} conta={exigencias.chuva} max={resumoU(exigencias)?.max ?? null} aoMudar={(chuva) => definirLinha(d.id, { ...guardada, chuva })} />}
          {aba === 'termica' && condensacao && relatorios && <Condensacao doc={doc} linha={linha} conta={condensacao} rel={relatorios.condensacao} aoMudar={(vapor) => definirLinha(d.id, { ...guardada, vapor })} aoPreencher={(l) => preencher(l, condensacao.camadas[l.numero! - 1].R === null ? 'termica' : 'vapor')} />}
          {aba === 'som' && (passos && relPassos ? <SomPassos doc={doc} linha={linha} relato={passos} rel={relPassos} aoMudar={(p) => definirLinha(d.id, { ...guardada, passos: p })} />
            : conta.fluxo !== 'horizontal' && !conta.terreno && !conta.entreEspacos && <section className="condensacao"><h2>{x.passos.titulo}</h2><p className="nota">{x.passos.soInteriores}</p><label className="opcao"><input type="checkbox" checked={false} onChange={() => definirLinha(d.id, { ...guardada, entreEspacos: true })} />{x.entre}</label></section>)}
          {aba === 'termica' && balanco && relatorios && <BalancoAnual conta={balanco} rel={relatorios.balanco} />}
        </>}
        </div>
      </div>
      {folha && daPonte && <FolhaRelatorios doc={{ ...doc, codigo: '', nome: '' }} conta={null} relatorios={[relPontes]} daObra aoVoltar={() => setFolha(false)} />}
      {folha && !daPonte && todos.length > 0 && <FolhaRelatorios doc={doc} conta={conta} relatorios={todos} aoVoltar={() => setFolha(false)} />}
    </section>
  )
}
