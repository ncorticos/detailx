// Criar um detalhe a partir de uma frase, lida pelas regras da app ou por uma IA de conversa, por copiar e colar.
import { useId, useMemo, useState } from 'react'
import { useEditor } from '../estado/editor'
import { propor, responder, type Falta, type Interpretacao, type Linha, type Origem, type Pergunta } from '../modelo/descrever/interpretacao'
import { escreverPedido, lerResposta } from '../modelo/descrever/pedidoIA'
import { lerDescricao } from '../modelo/descrever/regras'
import { material } from '../modelo/materiais'
import { modelos, type NomeModelo } from '../modelo/modelos'
import { formatarMm } from '../modelo/numeros'
import type { Documento } from '../modelo/tipos'
import { t } from '../textos'
import { PorIA, textoErro, type Quem } from './PorIA'
import { Previsao } from './Previsao'

const x = t.descrever, m = t.modelos
type Resultado = { tipo: 'proposta'; i: Interpretacao; duvidas: string[] } | { tipo: 'fora'; trecho: string | null; duvidas: string[] } | { tipo: 'qual'; ids: NomeModelo[] } | { tipo: 'erro'; texto: string }

const origem = (o: Origem) => (o.tipo === 'frase' ? `${x.origens.frase} «${o.trecho}»${o.lido ? `, ${x.origens.lidoEm} ${o.lido}` : ''}` : o.tipo === 'ia' && o.duvidosa ? x.origens.duvidosa : x.origens[o.tipo])
const parte = (l: Linha) => (l.tipo === 'modelo' ? x.pormenor : l.tipo === 'medida' ? m.parametros[l.id] : x.partes[l.id])
const valor = (l: Linha) => (l.tipo === 'modelo' ? m.lista[l.valor].nome : l.tipo === 'medida' ? (l.valor ? `${formatarMm(l.valor)} mm` : m.nenhum) : material(l.valor, []).nome)
export const motivo = (f: Falta) => x.motivos[f.motivo].replace('{min}', String(f.min)).replace('{max}', String(f.max))

export function Descrever({ aoUsar }: { aoUsar(): void }) {
  const id = useId()
  const [frase, setFrase] = useState('')
  const [quem, setQuem] = useState<Quem>('regras')
  const [r, setR] = useState<Resultado | null>(null)
  const vazia = !frase.trim()
  const proposta = useMemo(() => (r?.tipo === 'proposta' ? propor(r.i, t) : null), [r])

  const regras = (texto: string, escolhido?: NomeModelo) => {
    const l = lerDescricao(texto, escolhido)
    setR('interpretacao' in l ? { tipo: 'proposta', i: l.interpretacao, duvidas: [] } : 'fora' in l ? { tipo: 'fora', trecho: l.fora, duvidas: [] } : { tipo: 'qual', ids: l.qual })
  }
  const mudarFrase = (texto: string) => { setFrase(texto); setR(null) }
  const ler = (resposta: string) => {
    const l = lerResposta(resposta, frase)
    if ('interpretacao' in l) setR({ tipo: 'proposta', i: l.interpretacao, duvidas: l.duvidas })
    else if ('nenhum' in l) setR({ tipo: 'fora', trecho: null, duvidas: l.duvidas })
    else setR({ tipo: 'erro', texto: textoErro(l) })
  }
  const usar = (doc?: Documento) => { useEditor.getState().novoDetalhe(doc); aoUsar() }

  return (
    <div className="descrever">
      <div>
        <label htmlFor={`${id}-frase`}>{x.titulo}</label>
        <textarea id={`${id}-frase`} rows={3} maxLength={1000} value={frase} placeholder={x.exemploCampo} onChange={(e) => mudarFrase(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && quem === 'regras' && !e.nativeEvent.isComposing) { e.preventDefault(); if (!vazia) regras(frase) } }} />
        <div className="linha"><label htmlFor={`${id}-quem`}>{x.quem}</label>
          <select id={`${id}-quem`} value={quem} onChange={(e) => { setQuem(e.target.value as Quem); setR(null) }}>{(Object.keys(x.quems) as Quem[]).map((q) => <option key={q} value={q}>{x.quems[q]}</option>)}</select>
          {quem === 'regras' && <button className="principal" disabled={vazia} onClick={() => regras(frase)}>{x.ver}</button>}
        </div>
        {quem === 'regras' ? <p className="nota">{x.regrasNota}</p> : (
          <PorIA key={quem} quem={quem} nota={x.iaNota} pedido={vazia ? null : escreverPedido(frase, t)} aoMudar={() => setR(null)} aoLer={ler} />
        )}
        <div aria-live="polite">
          {r?.tipo === 'erro' && <p className="erro">{r.texto}</p>}
          {r?.tipo === 'fora' && <div className="realce"><strong>{r.trecho ? x.fora : x.iaNenhum}</strong><p>{r.trecho ? x.foraTexto.replace('{x}', `«${r.trecho}»`) : r.duvidas.join(' ')}</p>
            <div className="linha"><Escolher ids={modelos.map((o) => o.id)} aoEscolher={(o) => regras(frase, o)} /><button onClick={() => usar()}>{x.branco}</button></div></div>}
          {r?.tipo === 'qual' && <div className="realce"><strong>{x.qual}</strong><p>{x.qualTexto}</p><div className="linha"><Escolher ids={r.ids.length ? r.ids : modelos.map((o) => o.id)} aoEscolher={(o) => regras(frase, o)} /></div></div>}
          {r?.tipo === 'proposta' && proposta && <>
            {r.i.perguntas.map((p, k) => <Perguntar key={k} i={r.i} p={p} aoResponder={(n) => setR({ ...r, i: responder(r.i, p, n) })} />)}
            {(proposta.faltas.length > 0 || r.i.semUso.length > 0 || r.duvidas.length > 0) && <div className="realce">
              {proposta.faltas.length > 0 && <><strong>{x.naoEntrou}</strong><ul>{proposta.faltas.map((f, k) => <li key={k}>«{f.trecho}»: {motivo(f)}.</li>)}</ul></>}
              {r.i.semUso.length > 0 && <p>{x.semUso} {r.i.semUso.map((s) => `«${s}»`).join(', ')}.</p>}
              {r.duvidas.length > 0 && <p>{x.duvidas} {r.duvidas.join(' ')}</p>}
            </div>}
            <h2>{x.confirma}</h2>
            <table><thead><tr><th>{x.parte}</th><th>{x.percebeu}</th><th>{x.origem}</th></tr></thead>
              <tbody>{proposta.linhas.map((l) => <tr key={l.tipo + ('id' in l ? l.id : '')} className={l.origem.tipo === 'ia' && l.origem.duvidosa ? 'duvidosa' : undefined}><td>{parte(l)}</td><td><b>{valor(l)}</b></td><td>{origem(l.origem)}</td></tr>)}</tbody></table>
            <div className="linha"><button className="principal" disabled={!proposta.pronta} onClick={() => usar(proposta.doc)}>{x.desenhar}</button><span className="nota">{x.mudar}</span></div>
          </>}
        </div>
        {!r && <><h2>{x.exemplos}</h2><ul className="frases">{x.frases.map((f) => <li key={f}><button className="simples" onClick={() => { mudarFrase(f); if (quem === 'regras') regras(f) }}>{f}</button></li>)}</ul></>}
      </div>
      <div className="vista">{proposta?.pronta ? <><h2>{x.previsao}</h2><Previsao doc={proposta.doc} /></> : <p className="nota">{x.vazio}</p>}</div>
    </div>
  )
}

const Escolher = ({ ids, aoEscolher }: { ids: NomeModelo[]; aoEscolher(id: NomeModelo): void }) => <>{ids.map((o) => <button key={o} onClick={() => aoEscolher(o)}>{m.lista[o].nome}</button>)}</>

function Perguntar({ i, p, aoResponder }: { i: Interpretacao; p: Pergunta; aoResponder(n: number): void }) {
  const opcoes = p.tipo === 'material' ? p.opcoes.map((o) => ({ nome: material(o, []).nome, ativa: i.materiais[p.parte]?.valor === o })) : p.opcoes.map((o) => ({ nome: `${m.parametros[o.parametro]}, ${formatarMm(o.valor)} mm`, ativa: i.medidas[o.parametro]?.origem.tipo === 'escolha' }))
  return <div className="realce" role="group" aria-label={x.falta}><strong>{x.falta}</strong> {p.tipo === 'material' ? x.materialIsolamento : x.qualIsolamento}<div className="linha">{opcoes.map((o, n) => <button key={o.nome} aria-pressed={o.ativa} onClick={() => aoResponder(n)}>{o.nome}</button>)}</div></div>
}
