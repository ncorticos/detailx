// Página «Modelos»: escolher um modelo, acertar as medidas com o desenho à vista e usá-lo.
import { useMemo, useState } from 'react'
import { useEditor } from '../estado/editor'
import { construirLegenda } from '../modelo/legenda'
import { medidasIniciais, modelos, type GrupoPonte, type Medidas, type Modelo } from '../modelo/modelos'
import { t } from '../textos'
import { criarSituacao, ligacoes, type Escolha, type TipoLigacao } from '../modelo/catalogo'
import { Descrever } from './Descrever'
import { EscolherSituacao } from './EscolherSituacao'
import { ItensLegenda } from './ItensLegenda'
import { ListaSituacoes } from './ListaSituacoes'
import { Previsao } from './Previsao'

const x = t.modelos

export function Modelos({ aoUsar }: { aoUsar(): void }) {
  const [escolhido, setEscolhido] = useState<Modelo | null>(null)
  const [situacao, setSituacao] = useState<{ tipo: TipoLigacao; escolha: Escolha } | null>(null)
  const [lista, setLista] = useState(false)
  const [grupo, setGrupo] = useState<GrupoPonte | null>(null)
  const iniciais = useMemo(() => modelos.filter((m) => !m.ponte || !ligacoes.some((l) => l.grupo === m.ponte)).map((m) => ({ m, doc: m.criar({}, t) })), []), tipos = useMemo(() => ligacoes.map((l) => ({ l, doc: criarSituacao(l, {}, t) })), [])
  if (escolhido) return <Medir modelo={escolhido} aoVoltar={() => setEscolhido(null)} aoUsar={aoUsar} />
  if (situacao) return <EscolherSituacao tipo={situacao.tipo} partida={situacao.escolha} aoVoltar={() => setSituacao(null)} aoUsar={aoUsar} />
  if (lista) return <ListaSituacoes aoVer={(tipo, escolha) => setSituacao({ tipo, escolha })} aoVoltar={() => setLista(false)} />
  const cartoes = (g?: GrupoPonte) => iniciais.filter(({ m }) => m.ponte === g).map(({ m, doc }) => (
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
      <ul>{cartoes()}</ul>
      <h2 id="titulo-pontes">{x.pontes}</h2>
      <p className="nota">{x.pontesNota}</p>
      <div className="por-grupo" role="group" aria-label={x.filtrar}>
        {([null, ...(Object.keys(x.grupos) as GrupoPonte[])]).map((g) => <button key={g} aria-pressed={g === grupo} onClick={() => setGrupo(g)}>{g ? x.grupos[g] : x.todas}</button>)}<span className="espaco" /><button onClick={() => setLista(true)}>{t.catalogo.lista_}</button></div>
      {(Object.keys(x.grupos) as GrupoPonte[]).filter((g) => !grupo || g === grupo).map((g) => (
        <section key={g} aria-labelledby={`grupo-${g}`}><h3 id={`grupo-${g}`}>{x.grupos[g]}</h3><ul aria-labelledby={`grupo-${g}`}>
          {tipos.filter(({ l }) => l.grupo === g).map(({ l, doc }) => (
            <li key={l.id}><button onClick={() => setSituacao({ tipo: l, escolha: {} })}><Previsao doc={doc} comPonte /><strong>{t.catalogo.lista[l.id].nome}</strong><span className="nota">{l.situacoes === 1 ? t.catalogo.umaSituacao : t.catalogo.situacoes.replace('{n}', String(l.situacoes))}</span></button></li>))}
          {cartoes(g)}</ul></section>
      ))}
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
        <ItensLegenda legenda={legenda} />
      </div>
    </section>
  )
}
