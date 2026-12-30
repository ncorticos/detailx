// Página «Modelos»: escolher um modelo, acertar as medidas com o desenho à vista e usá-lo.
import { useMemo, useState } from 'react'
import { useEditor } from '../estado/editor'
import { construirLegenda } from '../modelo/legenda'
import { medidasIniciais, modelos, type GrupoPonte, type Medidas, type Modelo } from '../modelo/modelos'
import { formatarValor } from '../modelo/numeros'
import { passoBom, passoDe } from '../modelo/passoEscada'
import { t } from '../textos'
import { criarSituacao, ligacoes, porParede, posicaoDe, desenhosDe, type Escolha, type Posicao, type TipoLigacao } from '../modelo/catalogo'
import { temPonte, type VistaPonte } from '../modelo/ponteTermica'
import { ContaPsi, PsiCurto, VistasPonte } from './ContaPsi'
import { usePsi } from './usePsi'
import { DaConversa } from './DaConversa'
import { EscolherSituacao } from './EscolherSituacao'
import { ItensLegenda } from './ItensLegenda'
import { LigarIA } from './LigarIA'
import { ListaSituacoes, resto } from './ListaSituacoes'
import { Previsao } from './Previsao'
import type { DaIA } from '../partilha/ligacaoIA'

const x = t.modelos, c = t.catalogo

export function Modelos({ aoUsar, daIA }: { aoUsar(): void; daIA: DaIA | 'estragada' | null }) {
  const [escolhido, setEscolhido] = useState<Modelo | null>(null)
  const [situacao, setSituacao] = useState<{ tipo: TipoLigacao; escolha: Escolha } | null>(null)
  const [lista, setLista] = useState(false)
  const [grupo, setGrupo] = useState<GrupoPonte | null>(null)
  const iniciais = useMemo(() => modelos.filter((m) => !m.ponte).map((m) => ({ m, doc: m.criar({}, t) })), [])
  const [posicao, setPosicao] = useState<Posicao | null>(null)
  // Sem escolher a posição, um desenho por parede; com ela, todos os que há
  const tipos = useMemo(() => ligacoes.map((l) => ({ l, cartoes: (posicao ? desenhosDe(l).filter((s) => posicaoDe(s.escolha) === posicao).map(({ escolha, ficha }) => ({ escolha, temFicha: ficha !== null, nota: resto(l, escolha) })) : porParede(l).map(({ escolha, quantos, temFicha }) => ({ escolha, temFicha, nota: quantos === 1 ? c.umDesenho : c.nDesenhos.replace('{n}', String(quantos)) }))).map((k) => ({ ...k, doc: criarSituacao(l, k.escolha, t) })) })).filter(({ cartoes }) => cartoes.length), [posicao])
  if (escolhido) return <Medir modelo={escolhido} aoVoltar={() => setEscolhido(null)} aoUsar={aoUsar} />
  if (situacao) return <EscolherSituacao tipo={situacao.tipo} partida={situacao.escolha} aoVoltar={() => setSituacao(null)} aoUsar={aoUsar} />
  if (lista) return <ListaSituacoes aoVer={(tipo, escolha) => setSituacao({ tipo, escolha })} aoVoltar={() => setLista(false)} />
  const cartoes = iniciais.map(({ m, doc }) => (
    <li key={m.id}><button onClick={() => setEscolhido(m)}>
      <Previsao doc={doc} />
      <strong>{x.lista[m.id].nome}</strong>
      <span className="nota">{construirLegenda(doc).reduce((s, g) => s + g.itens.length, 0)} {x.materiais}, {x.escala} 1:{doc.escala}</span>
      {temPonte(doc) && <PsiCurto doc={doc} />}
    </button></li>
  ))
  return (
    <section role="main" className="pagina galeria" aria-labelledby="titulo-modelos">
      <div className="topo"><h1 id="titulo-modelos">{x.titulo}</h1></div>
      {daIA && daIA !== 'estragada' ? <DaConversa daIA={daIA} aoUsar={aoUsar} /> : <div className="descrever comecar">
        <div>{daIA && <p className="erro" role="alert">{t.descrever.ligacaoEstragada}</p>}<LigarIA /></div>
        <div><h2>{x.aMao}</h2><p>{x.aMaoNota}</p><button className="principal" onClick={() => { useEditor.getState().novoDetalhe(); aoUsar() }}>{x.branco}</button></div>
      </div>}
      <h2>{t.descrever.ou}</h2>
      <ul>{cartoes}</ul>
      <h2 id="titulo-pontes">{x.pontes}</h2>
      <p className="nota">{x.pontesNota}</p>
      <div className="por-grupo" role="group" aria-label={x.filtrar}>
        {([null, ...(Object.keys(x.grupos) as GrupoPonte[])]).map((g) => <button key={g} aria-pressed={g === grupo} onClick={() => setGrupo(g)}>{g ? x.grupos[g] : x.todas}</button>)}<span className="espaco" /><button onClick={() => setLista(true)}>{t.catalogo.lista_}</button></div>
      <div className="por-grupo" role="group" aria-labelledby="titulo-posicao"><span id="titulo-posicao">{c.posicao}</span>
        {([null, ...(Object.keys(c.posicoes) as Posicao[])]).map((p) => <button key={p} aria-pressed={p === posicao} onClick={() => setPosicao(p)}>{p ? c.posicoes[p] : c.todasParedes}</button>)}</div>
      {(Object.keys(x.grupos) as GrupoPonte[]).filter((g) => (!grupo || g === grupo) && tipos.some(({ l }) => l.grupo === g)).map((g) => (
        <section key={g} aria-labelledby={`grupo-${g}`}><h3 id={`grupo-${g}`}>{x.grupos[g]}</h3>
          {tipos.filter(({ l }) => l.grupo === g).map(({ l, cartoes }) => (
            <div key={l.id} className="tipo"><h4 id={`tipo-${l.id}`}>{c.lista[l.id].nome}</h4><span className="nota">{l.situacoes === 1 ? c.umaSituacao : c.situacoes.replace('{n}', String(l.situacoes))}</span>
              <ul aria-labelledby={`tipo-${l.id}`}>{cartoes.map(({ escolha, nota, temFicha, doc }) => (
                <li key={JSON.stringify(escolha)}><button onClick={() => setSituacao({ tipo: l, escolha })}><Previsao doc={doc} comPonte />{posicao && posicao !== 'outras' && nota ? <strong className="longo">{nota}</strong> : <><strong>{c.paredes[escolha.parede!] ?? c.opcoes.parede[escolha.parede!]}</strong><span className="nota">{nota}</span></>}{!temFicha && <span className="nota sem-ficha">{c.semFichaCurto}</span>}</button></li>))}</ul></div>))}</section>
      ))}
    </section>
  )
}

function Medir({ modelo, aoVoltar, aoUsar }: { modelo: Modelo; aoVoltar(): void; aoUsar(): void }) {
  const [medidas, setMedidas] = useState<Medidas>(() => medidasIniciais(modelo))
  const doc = useMemo(() => modelo.criar(medidas, t), [modelo, medidas])
  const legenda = useMemo(() => construirLegenda(doc), [doc])
  const texto = x.lista[modelo.id], ponte = temPonte(doc), passo = passoDe(medidas)
  const [vista, setVista] = useState<VistaPonte>('ponte'), psi = usePsi(ponte && vista === 'temperaturas' ? doc : null)
  return (
    <section role="main" className="pagina medir" aria-labelledby="titulo-modelo">
      <Previsao doc={doc} comPonte={vista !== 'desenho'} temperaturas={psi?.ok ? psi.valor : undefined} />
      <div className="lateral">
        <button className="simples" autoFocus onClick={aoVoltar}>{x.voltar}</button>
        <h1 id="titulo-modelo">{texto.nome}</h1>
        <p className="nota">{texto.nota}</p>
        <h2>{x.medidas}</h2>
        {modelo.parametros.map((p) => (
          <div key={p.id} className="campo"><label htmlFor={`medida-${p.id}`}>{x.parametros[p.id]}, mm</label>
            <select id={`medida-${p.id}`} value={medidas[p.id]} onChange={(e) => setMedidas({ ...medidas, [p.id]: Number(e.target.value) })}>{p.opcoes.map((v) => <option key={v} value={v}>{v ? formatarValor(v) : x.nenhum}</option>)}</select></div>
        ))}
        {passo !== null && <p className={passoBom(passo) ? 'nota' : 'diferente'}>{x.passo.replace('{e}', String(medidas.espelho)).replace('{c}', String(medidas.cobertor)).replace('{n}', String(passo))} {passoBom(passo) ? x.passoBom : x.passoMau}</p>}
        {ponte && <><h2>{t.ponte.titulo}</h2><VistasPonte vista={vista} aoMudar={setVista} />{vista === 'temperaturas' && <p className="nota">{t.ponte.linhas}</p>}<ContaPsi doc={doc} /></>}
        <button className="principal" onClick={() => { useEditor.getState().novoDetalhe(doc); aoUsar() }}>{x.usar}</button>
        <p className="nota">{x.aviso} {x.depois}</p>
        <ItensLegenda legenda={legenda} />
      </div>
    </section>
  )
}
