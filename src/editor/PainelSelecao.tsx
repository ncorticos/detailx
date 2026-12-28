// Painel «Seleção»: medidas do objeto escolhido e lista de camadas do elemento.
import { useId, type ReactNode } from 'react'
import { useEditor } from '../estado/editor'
import { todosMateriais } from '../modelo/biblioteca'
import { useBiblioteca } from '../estado/biblioteca'
import { formatarValor } from '../modelo/numeros'
import { espessuraTotal } from '../modelo/camadas'
import { medirCota } from '../modelo/cotas'
import { agrupar, construirLegenda, numerosDaLegenda, objetosVisiveis } from '../modelo/legenda'
import { material } from '../modelo/materiais'
import { formatarMm } from '../modelo/numeros'
import { pecaEm } from '../modelo/pecas'
import { novoId, type Camada, type Elemento, type Objeto } from '../modelo/tipos'
import { t } from '../textos'
import { CampoNumero, CampoTexto } from './Campos'
import { Amostra } from './DesenhoTrama'

const s = t.selecao

export function PainelSelecao() {
  const { doc, selecao } = useEditor()
  const { alterarObjeto, ordenarSelecao, apagarSelecao } = useEditor.getState()
  if (!selecao.length) return <div className="vazio"><h2>{s.vazia}</h2><p>{s.vaziaAjuda}</p></div>
  const o = selecao.length === 1 ? doc.objetos.find((x) => x.id === selecao[0]) : undefined
  return (
    <>
      <h2>{o ? (o.tipo === 'elemento' ? o.nome : t.tipos[o.tipo]) : `${selecao.length} ${s.varios}`}</h2>
      {o && <Medidas key={o.id} o={o} />}
      {o && (
        <CampoEscolha rotulo={s.layer} valor={o.layerId} opcoes={doc.layers.filter((l) => l.visivel && !l.bloqueado).map((l) => [l.id, l.nome])}
          aoMudar={(layerId) => alterarObjeto(o.id, (x) => ({ ...x, layerId }))} />
      )}
      <div className="acoes">
        <button onClick={() => ordenarSelecao('frente')}>{s.frente}</button>
        <button onClick={() => ordenarSelecao('tras')}>{s.tras}</button>
        <button onClick={apagarSelecao}>{s.apagar}</button>
      </div>
    </>
  )
}

/** Opções de material agrupadas pelas artes do projeto. */
function OpcoesMaterial() {
  const doc = useEditor((e) => e.doc)
  const meus = useBiblioteca((e) => e.materiais)
  return <>{agrupar(doc, todosMateriais(doc.materiais, meus)).map((g) => (
    <optgroup key={g.arteId ?? 'sem'} label={g.nome ?? t.legenda.porAtribuir}>{g.materiais.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</optgroup>
  ))}</>
}
function CampoMaterial({ valor, aoMudar }: { valor?: string; aoMudar(v?: string): void }) {
  const id = useId()
  return (
    <div className="campo"><label htmlFor={id}>{s.material}</label>
      <select id={id} value={valor ?? ''} onChange={(e) => aoMudar(e.target.value || undefined)}><option value="">{s.semMaterial}</option><OpcoesMaterial /></select></div>
  )
}
function MedidasEtiqueta({ o }: { o: Extract<Objeto, { tipo: 'etiqueta' }> }): ReactNode {
  const doc = useEditor((e) => e.doc)
  const peca = pecaEm(objetosVisiveis(doc), o.a)
  return (
    <>
      <div className="total"><span>{s.numero}</span><span>{peca ? numerosDaLegenda(construirLegenda(doc)).get(peca.materialId) : '?'}</span></div>
      <p className="nota">{peca ? material(peca.materialId, doc.materiais).nome : t.avisos.semMaterial}</p>
    </>
  )
}

function CampoEscolha({ rotulo, valor, opcoes, aoMudar }: { rotulo: string; valor: string; opcoes: string[][]; aoMudar(v: string): void }) {
  const id = useId()
  return (
    <div className="campo"><label htmlFor={id}>{rotulo}</label>
      <select id={id} value={valor} onChange={(e) => aoMudar(e.target.value)}>{opcoes.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></div>
  )
}

function Medidas({ o }: { o: Objeto }) {
  const { alterarObjeto } = useEditor.getState()
  const mudar = <T extends Objeto>(_: T, m: Partial<T>) => alterarObjeto(o.id, (x) => ({ ...x, ...m }) as Objeto)
  const xy = (x: number, y: number, f: (p: { x: number; y: number }) => void, rx = s.x, ry = s.y) => (
    <><CampoNumero rotulo={rx} valor={x} aoMudar={(v) => f({ x: v, y })} /><CampoNumero rotulo={ry} valor={y} aoMudar={(v) => f({ x, y: v })} /></>
  )
  switch (o.tipo) {
    case 'linha':
    case 'rotura': return <div className="grelha2">{xy(o.a.x, o.a.y, (a) => mudar(o, { a }), s.x1, s.y1)}{xy(o.b.x, o.b.y, (b) => mudar(o, { b }), s.x2, s.y2)}</div>
    case 'polilinha': return <><label className="visto"><input type="checkbox" checked={o.fechada} disabled={o.pontos.length < 3} onChange={(e) => mudar(o, { fechada: e.target.checked })} />{s.fechada}</label>{o.fechada && <CampoMaterial valor={o.materialId} aoMudar={(materialId) => mudar(o, { materialId })} />}</>
    case 'retangulo': return (
      <>
        <div className="grelha2">{xy(o.x, o.y, (p) => mudar(o, p))}
          <CampoNumero positivo rotulo={s.largura} valor={o.largura} aoMudar={(largura) => mudar(o, { largura })} />
          <CampoNumero positivo rotulo={s.altura} valor={o.altura} aoMudar={(altura) => mudar(o, { altura })} /></div>
        <CampoMaterial valor={o.materialId} aoMudar={(materialId) => mudar(o, { materialId })} />
      </>
    )
    case 'circulo': return <><div className="grelha2">{xy(o.centro.x, o.centro.y, (centro) => mudar(o, { centro }))}<CampoNumero positivo rotulo={s.raio} valor={o.raio} aoMudar={(raio) => mudar(o, { raio })} /></div><CampoMaterial valor={o.materialId} aoMudar={(materialId) => mudar(o, { materialId })} /></>
    case 'texto': return <><CampoTexto rotulo={s.conteudo} valor={o.conteudo} aoMudar={(conteudo) => mudar(o, { conteudo })} /><CampoNumero positivo rotulo={`${s.alturaPapel} (mm)`} valor={o.altura} aoMudar={(altura) => mudar(o, { altura })} /></>
    case 'cota': return <div className="total"><span>{s.valor}</span><span>{formatarMm(medirCota(o))} mm</span></div>
    case 'elemento': return <Camadas e={o} />
    case 'etiqueta': return <MedidasEtiqueta o={o} />
  }
}

function Camadas({ e }: { e: Elemento }) {
  const { alterarObjeto } = useEditor.getState()
  const mudar = (m: Partial<Elemento>) => alterarObjeto(e.id, (x) => ({ ...x, ...m }) as Objeto)
  const total = espessuraTotal(e.camadas)
  const proprios = useEditor((x) => x.doc.materiais)
  // Na horizontal a face de cima fica fixa quando muda a espessura
  const gravar = (camadas: Camada[]) => mudar({ camadas, y: e.direcao === 'horizontal' ? e.y + total - espessuraTotal(camadas) : e.y })
  const trocar = (i: number, j: number) => { const c = [...e.camadas]; [c[i], c[j]] = [c[j], c[i]]; gravar(c) }
  return (
    <>
      <CampoTexto rotulo={s.nome} valor={e.nome} aoMudar={(nome) => mudar({ nome })} />
      <div className="grelha2">
        <CampoNumero rotulo={s.x} valor={e.x} aoMudar={(x) => mudar({ x })} />
        <CampoNumero rotulo={s.y} valor={e.y} aoMudar={(y) => mudar({ y })} />
        <CampoNumero positivo rotulo={s.comprimento} valor={e.comprimento} aoMudar={(comprimento) => mudar({ comprimento })} />
      </div>
      <p className="nota">{e.direcao === 'vertical' ? s.camadasV : s.camadasH}</p>
      <ol className="camadas">
        {e.camadas.map((c, i) => (
          <li key={c.id}>
            <span className="ordem">
              <button aria-label={`${s.subir}: ${material(c.materialId, proprios).nome}`} title={s.subir} disabled={i === 0} onClick={() => trocar(i, i - 1)}>▲</button>
              <button aria-label={`${s.descer}: ${material(c.materialId, proprios).nome}`} title={s.descer} disabled={i === e.camadas.length - 1} onClick={() => trocar(i, i + 1)}>▼</button>
            </span>
            <Amostra cor={material(c.materialId, proprios).cor} trama={material(c.materialId, proprios).trama} />
            <select aria-label={s.material} value={c.materialId} onChange={(ev) => gravar(e.camadas.map((x) => (x.id === c.id ? { ...x, materialId: ev.target.value } : x)))}>
              <OpcoesMaterial />
            </select>
            <CampoNumero positivo oculto rotulo={`${s.espessura}: ${material(c.materialId, proprios).nome}`} valor={c.espessura} aoMudar={(espessura) => gravar(e.camadas.map((x) => (x.id === c.id ? { ...x, espessura } : x)))} />
            <button className="retirar" aria-label={`${s.retirar}: ${material(c.materialId, proprios).nome}`} title={s.retirar} disabled={e.camadas.length === 1} onClick={() => gravar(e.camadas.filter((x) => x.id !== c.id))}>×</button>
            {material(c.materialId, proprios).espessuras && <span className="comerciais" role="group" aria-label={t.biblioteca.espessuras}>{material(c.materialId, proprios).espessuras!.map((n) => (
              <button key={n} aria-pressed={n === c.espessura} onClick={() => gravar(e.camadas.map((x) => (x.id === c.id ? { ...x, espessura: n } : x)))}>{formatarValor(n)}</button>))}</span>}
          </li>
        ))}
      </ol>
      <div className="total"><span>{s.total}</span><span>{formatarMm(total)} mm</span></div>
      <button onClick={() => gravar([...e.camadas, { id: novoId(), materialId: 'reboco', espessura: 15 }])}>{s.acrescentar}</button>
      <label className="visto"><input type="checkbox" checked={e.cotas} onChange={(ev) => mudar({ cotas: ev.target.checked })} />{s.cotas}</label>
    </>
  )
}
