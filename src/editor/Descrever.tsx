// Criar um detalhe a partir de uma frase, lida pelas regras da app ou por uma IA de conversa, por copiar e colar.
import { useId, useMemo, useState } from 'react'
import { useEditor } from '../estado/editor'
import { propor, responder, type Falta, type Interpretacao, type Linha, type Origem, type Pergunta } from '../modelo/descrever/interpretacao'
import { escreverPedido, lerResposta } from '../modelo/descrever/pedidoIA'
import { lerDescricao } from '../modelo/descrever/regras'
import { lerFrase, lerSituacaoDescrita, proporSituacao, type LeituraSituacao } from '../modelo/descrever/situacoes'
import { ligacaoDe, ligacoes, type NomeEixo, type NomeLigacao } from '../modelo/catalogo'
import { material } from '../modelo/materiais'
import { modelos, type NomeModelo } from '../modelo/modelos'
import { formatarMm } from '../modelo/numeros'
import type { Documento } from '../modelo/tipos'
import { t } from '../textos'
import { dizerOpcao, Ficha } from './EscolherSituacao'
import { LigarIA } from './LigarIA'
import { PorIA, textoErro, type Quem } from './PorIA'
import { Previsao } from './Previsao'
import { DesenhoDaIA, DesenhoRecusado } from './DesenhoDaIA'
import type { DaIA } from '../partilha/ligacaoIA'
import type { DesenhoLivre, Problema } from '../modelo/descrever/desenhoLivre'

const x = t.descrever, m = t.modelos
type Resultado = { tipo: 'desenho'; d: DesenhoLivre; duvidas: string[] } | { tipo: 'recusado'; problemas: Problema[] } | { tipo: 'situacao'; i: LeituraSituacao; duvidas: string[] } | { tipo: 'proposta'; i: Interpretacao; duvidas: string[] } | { tipo: 'fora'; trecho: string | null; duvidas: string[] } | { tipo: 'qual'; ids: NomeModelo[] } | { tipo: 'erro'; texto: string }

type Modo = keyof typeof x.modos
type QuemIA = Exclude<Quem, 'regras'>
const MODOS: Modo[] = ['ia', 'regras'], IAS: QuemIA[] = ['claude', 'chatgpt', 'outra']
/** Fica no browser a última escolha, para não a repetir a cada pormenor. */
const CHAVE = 'detalhes-construtivos:descrever'
const lembrada = (): { modo: Modo; ia: QuemIA } => {
  let g: unknown = null
  try { g = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') } catch { /* fica a de partida */ }
  const { modo, ia } = (g && typeof g === 'object' ? g : {}) as Record<string, unknown>
  return { modo: MODOS.find((v) => v === modo) ?? 'ia', ia: IAS.find((v) => v === ia) ?? 'claude' }
}

const origem = (o: Origem) => (o.tipo === 'frase' ? `${x.origens.frase} «${o.trecho}»${o.lido ? `, ${x.origens.lidoEm} ${o.lido}` : ''}` : o.tipo === 'ia' && o.duvidosa ? x.origens.duvidosa : x.origens[o.tipo])
const parte = (l: Linha) => (l.tipo === 'modelo' ? x.pormenor : l.tipo === 'medida' ? m.parametros[l.id] : x.partes[l.id])
const valor = (l: Linha) => (l.tipo === 'modelo' ? m.lista[l.valor].nome : l.tipo === 'medida' ? (l.valor ? `${formatarMm(l.valor)} mm` : m.nenhum) : material(l.valor, []).nome)
export const motivo = (f: Falta) => x.motivos[f.motivo].replace('{min}', f.min === undefined ? '' : formatarMm(f.min)).replace('{max}', f.max === undefined ? '' : formatarMm(f.max))

function resultadoDe(resposta: string, frase: string): Resultado {
  const l = lerResposta(resposta, frase, t)
  if ('desenho' in l) return { tipo: 'desenho', d: l.desenho, duvidas: l.duvidas }
  if ('problemas' in l) return { tipo: 'recusado', problemas: l.problemas }
  if ('situacao' in l) return { tipo: 'situacao', i: l.situacao, duvidas: l.duvidas }
  if ('interpretacao' in l) return { tipo: 'proposta', i: l.interpretacao, duvidas: l.duvidas }
  return 'nenhum' in l ? { tipo: 'fora', trecho: null, duvidas: l.duvidas } : { tipo: 'erro', texto: textoErro(l) }
}

/** `daIA` é o que veio numa ligação aberta a partir da conversa. */
export function Descrever({ aoUsar, daIA }: { aoUsar(): void; daIA: DaIA | 'estragada' | null }) {
  const id = useId()
  const [frase, setFrase] = useState(daIA && daIA !== 'estragada' ? daIA.frase : '')
  const [{ modo, ia }, setEscolha] = useState(() => (daIA ? { ...lembrada(), modo: 'ia' as Modo } : lembrada())), quem: Quem = modo === 'ia' ? ia : 'regras'
  const [r, setR] = useState<Resultado | null>(() => (!daIA ? null : daIA === 'estragada' ? { tipo: 'erro', texto: x.ligacaoEstragada } : resultadoDe(daIA.resposta, daIA.frase)))
  /** Enquanto se vê o que veio da conversa, não é preciso copiar nem colar. */
  const [veio, setVeio] = useState(!!daIA && daIA !== 'estragada')
  const vazia = !frase.trim()
  const proposta = useMemo(() => (r?.tipo === 'proposta' ? propor(r.i, t) : null), [r]), situacao = useMemo(() => (r?.tipo === 'situacao' ? proporSituacao(r.i, t) : null), [r]), vista = proposta?.doc ?? situacao?.doc ?? (r?.tipo === 'desenho' ? r.d.doc : undefined)

  const regras = (texto: string, escolhido?: NomeModelo) => {
    const l = escolhido ? lerDescricao(texto, escolhido) : lerFrase(texto, t)
    setR('situacao' in l ? { tipo: 'situacao', i: l.situacao, duvidas: [] } : 'interpretacao' in l ? { tipo: 'proposta', i: l.interpretacao, duvidas: [] } : 'fora' in l ? { tipo: 'fora', trecho: l.fora, duvidas: [] } : { tipo: 'qual', ids: l.qual })
  }
  const escolher = (e: Partial<{ modo: Modo; ia: QuemIA }>) => {
    const nova = { modo, ia, ...e }
    setEscolha(nova); setR(null); setVeio(false)
    try { localStorage.setItem(CHAVE, JSON.stringify(nova)) } catch { /* só não fica lembrada */ }
  }
  const pedirIA = modo === 'regras' ? () => escolher({ modo: 'ia' }) : undefined
  const mudarFrase = (texto: string) => { setFrase(texto); setR(null); setVeio(false) }
  const ler = (resposta: string) => setR(resultadoDe(resposta, frase))
  const usar = (doc?: Documento) => { useEditor.getState().novoDetalhe(doc); aoUsar() }

  return (
    <div className="descrever">
      <div>
        <div className="modos" role="group" aria-label={x.modo}>{MODOS.map((v) => <button key={v} aria-pressed={v === modo} onClick={() => { if (v !== modo) escolher({ modo: v }) }}>{x.modos[v]}</button>)}</div>
        <label htmlFor={`${id}-frase`}>{x.titulo}</label>
        <textarea id={`${id}-frase`} rows={3} maxLength={1000} value={frase} placeholder={modo === 'ia' ? x.exemploCampoIA : x.exemploCampo} onChange={(e) => mudarFrase(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && quem === 'regras' && !e.nativeEvent.isComposing) { e.preventDefault(); if (!vazia) regras(frase) } }} />
        <div className="linha">{veio ? null : modo === 'ia' ? <><label htmlFor={`${id}-quem`}>{x.quemDesenha}</label>
          <select id={`${id}-quem`} value={ia} onChange={(e) => escolher({ ia: e.target.value as QuemIA })}>{IAS.map((q) => <option key={q} value={q}>{x.quems[q]}</option>)}</select></>
          : <button className="principal" disabled={vazia} onClick={() => regras(frase)}>{x.ver}</button>}
        </div>
        {veio ? <p className="nota">{x.daLigacao}</p> : quem === 'regras' ? <p className="nota">{x.regrasNota}</p> : (
          <><PorIA key={quem} quem={quem} nota={x.iaNota} pedido={vazia ? null : escreverPedido(frase, t)} aoMudar={() => setR(null)} aoLer={ler} /><LigarIA key={`ligar-${quem}`} quem={quem} /></>
        )}
        <div aria-live="polite">
          {r?.tipo === 'erro' && <p className="erro">{r.texto}</p>}
          {r?.tipo === 'fora' && <div className="realce"><strong>{r.trecho ? x.fora : x.iaNenhum}</strong><p>{r.trecho ? x.foraTexto.replace('{x}', `«${r.trecho}»`) : r.duvidas.join(' ')}</p>
            <div className="linha"><Escolher ids={modelos.map((o) => o.id)} aoEscolher={(o) => regras(frase, o)} /><button onClick={() => usar()}>{x.branco}</button>{pedirIA && <button className="principal" onClick={pedirIA}>{x.pedirIA}</button>}</div></div>}
          {r?.tipo === 'recusado' && <DesenhoRecusado problemas={r.problemas} />}
          {r?.tipo === 'desenho' && <DesenhoDaIA desenho={r.d} duvidas={r.duvidas} aoJuntar={() => usar(r.d.doc)} />}
          {r?.tipo === 'qual' && <div className="realce"><strong>{x.qual}</strong><p>{x.qualTexto}</p><div className="linha"><Escolher ids={r.ids.length ? r.ids : modelos.map((o) => o.id)} aoEscolher={(o) => regras(frase, o)} /></div></div>}
          {r?.tipo === 'proposta' && proposta && <>
            {r.i.perguntas.map((p, k) => <Perguntar key={k} i={r.i} p={p} aoResponder={(n) => setR({ ...r, i: responder(r.i, p, n) })} />)}
            <NaoEntrou faltas={proposta.faltas} semUso={r.i.semUso} duvidas={r.duvidas} aoPedirIA={pedirIA} />
            <h2>{x.confirma}</h2>
            <table><thead><tr><th>{x.parte}</th><th>{x.percebeu}</th><th>{x.origem}</th></tr></thead>
              <tbody>{proposta.linhas.map((l) => <tr key={l.tipo + ('id' in l ? l.id : '')} className={l.origem.tipo === 'ia' && l.origem.duvidosa ? 'duvidosa' : undefined}><td>{parte(l)}</td><td><b>{valor(l)}</b></td><td>{origem(l.origem)}</td></tr>)}</tbody></table>
            <div className="linha"><button className="principal" onClick={() => usar(proposta.doc)}>{x.desenhar}</button><span className="nota">{x.mudar}</span></div>
          </>}
          {r?.tipo === 'situacao' && situacao && <Situacao i={r.i} p={situacao} duvidas={r.duvidas} aoPedirIA={pedirIA} aoMudar={(i) => setR({ ...r, i })} aoTrocar={(l) => setR({ tipo: 'situacao', i: lerSituacaoDescrita(frase, ligacaoDe(l)!, { tipo: 'escolha' }), duvidas: [] })} aoUsar={() => usar(situacao.doc)} />}
        </div>
        {!r && <><h2>{x.exemplos}</h2><ul className="frases">{(modo === 'ia' ? x.frasesIA : x.frases).map((f) => <li key={f}><button className="simples" onClick={() => { mudarFrase(f); if (quem === 'regras') regras(f) }}>{f}</button></li>)}</ul></>}
      </div>
      <div className="vista">{vista ? <><h2>{x.previsao}</h2><Previsao doc={vista} /></> : <p className="nota">{x.vazio}</p>}</div>
    </div>
  )
}

function NaoEntrou({ faltas, semUso, duvidas, aoPedirIA }: { faltas: Falta[]; semUso: string[]; duvidas: string[]; /** Só quando a leitura foi feita pelas regras. */ aoPedirIA?(): void }) {
  if (!faltas.length && !semUso.length && !duvidas.length) return null
  return <div className="realce">
    {faltas.length > 0 && <><strong>{x.naoEntrou}</strong><ul>{faltas.map((f, k) => <li key={k}>«{f.trecho}»: {motivo(f)}.</li>)}</ul></>}
    {semUso.length > 0 && <p>{x.semUso} {semUso.map((s) => `«${s}»`).join(', ')}.</p>}
    {duvidas.length > 0 && <p>{x.duvidas} {duvidas.join(' ')}</p>}
    {aoPedirIA && faltas.some((f) => f.motivo === 'semDesenho') && <div className="linha"><button onClick={aoPedirIA}>{x.pedirIA}</button></div>}
  </div>
}

/** Proposta de uma situação do catálogo: cada linha muda-se logo ali, antes de desenhar. */
function Situacao({ i, p, duvidas, aoPedirIA, aoMudar, aoTrocar, aoUsar }: { i: LeituraSituacao; p: ReturnType<typeof proporSituacao>; duvidas: string[]; aoPedirIA?(): void; aoMudar(i: LeituraSituacao): void; aoTrocar(l: NomeLigacao): void; aoUsar(): void }) {
  const mudar = (k: NomeEixo, valor: string) => aoMudar({ ...i, escolha: { ...i.escolha, [k]: { valor, origem: { tipo: 'escolha' } } } })
  return <>
    <NaoEntrou faltas={p.faltas} semUso={i.semUso} duvidas={duvidas} aoPedirIA={aoPedirIA} />
    <h2>{x.confirma}</h2>
    <table className="com-escolhas"><thead><tr><th>{x.parte}</th><th>{x.percebeu}</th><th>{x.origem}</th></tr></thead><tbody>
      <tr><td>{x.pormenor}</td><td><select aria-label={x.pormenor} value={i.ligacao.valor} onChange={(e) => aoTrocar(e.target.value as NomeLigacao)}>{ligacoes.map((l) => <option key={l.id} value={l.id}>{t.catalogo.lista[l.id].nome}</option>)}</select></td><td>{origem(i.ligacao.origem)}</td></tr>
      {p.linhas.map((l) => <tr key={l.id} className={l.origem.tipo === 'ia' && l.origem.duvidosa ? 'duvidosa' : undefined}><td>{t.catalogo.eixos[l.id]}</td><td><select aria-label={t.catalogo.eixos[l.id]} value={l.valor} onChange={(e) => mudar(l.id, e.target.value)}>{l.opcoes.map((v) => <option key={v} value={v}>{dizerOpcao(l.id, v)}</option>)}</select></td><td>{origem(l.origem)}</td></tr>)}
    </tbody></table>
    <div className="linha"><button className="principal" onClick={aoUsar}>{x.desenhar}</button><span className="nota">{x.mudarSituacao}</span></div>
    <Ficha tipo={ligacaoDe(i.ligacao.valor)!} escolha={p.escolha} />
  </>
}

const Escolher = ({ ids, aoEscolher }: { ids: NomeModelo[]; aoEscolher(id: NomeModelo): void }) => <>{ids.map((o) => <button key={o} onClick={() => aoEscolher(o)}>{m.lista[o].nome}</button>)}</>

function Perguntar({ i, p, aoResponder }: { i: Interpretacao; p: Pergunta; aoResponder(n: number): void }) {
  const opcoes = p.tipo === 'material' ? p.opcoes.map((o) => ({ nome: material(o, []).nome, ativa: i.materiais[p.parte]?.valor === o })) : p.opcoes.map((o) => ({ nome: `${m.parametros[o.parametro]}, ${formatarMm(o.valor)} mm`, ativa: i.medidas[o.parametro]?.origem.tipo === 'escolha' }))
  return <div className="realce" role="group" aria-label={x.falta}><strong>{x.falta}</strong> {p.tipo === 'material' ? x.materialIsolamento : x.qualIsolamento}<div className="linha">{opcoes.map((o, n) => <button key={o.nome} aria-pressed={o.ativa} onClick={() => aoResponder(n)}>{o.nome}</button>)}</div></div>
}
