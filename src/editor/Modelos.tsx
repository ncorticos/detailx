// Página «Modelos»: escolher um modelo, acertar as medidas com o desenho à vista e usá-lo.
import { useMemo, useState } from 'react'
import { useEditor } from '../estado/editor'
import { construirLegenda } from '../modelo/legenda'
import { medidasIniciais, modelos, type GrupoPonte, type Medidas, type Modelo } from '../modelo/modelos'
import { t } from '../textos'
import { Amostra } from './DesenhoTrama'
import { Descrever } from './Descrever'
import { Previsao } from './Previsao'

const x = t.modelos

export function Modelos({ aoUsar }: { aoUsar(): void }) {
  const [escolhido, setEscolhido] = useState<Modelo | null>(null)
  const [grupo, setGrupo] = useState<GrupoPonte | null>(null)
  const iniciais = useMemo(() => modelos.map((m) => ({ m, doc: m.criar({}, t) })), [])
  if (escolhido) return <Medir modelo={escolhido} aoVoltar={() => setEscolhido(null)} aoUsar={aoUsar} />
  const cartoes = (pontes: boolean) => iniciais.filter(({ m }) => !!m.ponte === pontes && (!pontes || !grupo || m.ponte === grupo)).map(({ m, doc }) => (
    <li key={m.id}><button onClick={() => setEscolhido(m)}>
      <Previsao doc={doc} comPonte />
      <strong>{x.lista[m.id].nome}</strong>
      <span className="nota">{construirLegenda(doc).reduce((s, g) => s + g.itens.length, 0)} {x.materiais}, {x.escala} 1:{doc.escala}</span>
    </button></li>
  ))
  return (
    <section role="main" className="pagina galeria" aria-labelledby="titulo-modelos">
      <div className="topo"><h1 id="titulo-modelos">{x.titulo}</h1><button onClick={() => { useEditor.getState().novoDetalhe(); aoUsar() }}>{x.branco}</button></div>
      <Descrever aoUsar={aoUsar} />
      <h2>{t.descrever.ou}</h2>
      <ul>{cartoes(false)}</ul>
      <h2 id="titulo-pontes">{x.pontes}</h2>
      <p className="nota">{x.pontesNota}</p>
      <div className="por-grupo" role="group" aria-label={x.filtrar}>
        {([null, ...(Object.keys(x.grupos) as GrupoPonte[])]).map((g) => <button key={g} aria-pressed={g === grupo} onClick={() => setGrupo(g)}>{g ? x.grupos[g] : x.todas}</button>)}</div>
      <ul aria-labelledby="titulo-pontes">{cartoes(true)}</ul>
    </section>
  )
}

function Medir({ modelo, aoVoltar, aoUsar }: { modelo: Modelo; aoVoltar(): void; aoUsar(): void }) {
  const [medidas, setMedidas] = useState<Medidas>(() => medidasIniciais(modelo))
  const doc = useMemo(() => modelo.criar(medidas, t), [modelo, medidas])
  const legenda = useMemo(() => construirLegenda(doc), [doc])
  const texto = x.lista[modelo.id]
  return (
    <section role="main" className="pagina medir" aria-labelledby="titulo-modelo">
      <Previsao doc={doc} comPonte />
      <div className="lateral">
        <button className="simples" autoFocus onClick={aoVoltar}>{x.voltar}</button>
        <h1 id="titulo-modelo">{texto.nome}</h1>
        <p className="nota">{texto.nota}</p>
        <h2>{x.medidas}</h2>
        {modelo.parametros.map((p) => (
          <div key={p.id} className="campo"><label htmlFor={`medida-${p.id}`}>{x.parametros[p.id]}, mm</label>
            <select id={`medida-${p.id}`} value={medidas[p.id]} onChange={(e) => setMedidas({ ...medidas, [p.id]: Number(e.target.value) })}>{p.opcoes.map((v) => <option key={v} value={v}>{v || x.nenhum}</option>)}</select></div>
        ))}
        <button className="principal" onClick={() => { useEditor.getState().novoDetalhe(doc); aoUsar() }}>{x.usar}</button>
        <p className="nota">{x.aviso} {x.depois}</p>
        <div className="legenda">{legenda.map((g) => (
          <div key={g.arteId}><h3>{g.nome}</h3><ul>{g.itens.map(({ numero, material: m }) => <li key={m.id}><b>{numero}</b><Amostra cor={m.cor} trama={m.trama} /><span>{m.nome}</span></li>)}</ul></div>
        ))}</div>
      </div>
    </section>
  )
}
