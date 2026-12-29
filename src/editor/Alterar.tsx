// Alterar o detalhe aberto a partir de uma frase, com o antes e o depois à vista. Nada muda sem confirmar.
import { useId, useMemo, useState } from 'react'
import { useEditor } from '../estado/editor'
import { conferirIA, diferencas, lerAlteracao, type Troco } from '../modelo/descrever/alteracao'
import { responder, respondida, type Interpretacao, type Pergunta } from '../modelo/descrever/interpretacao'
import { escreverPedidoAlteracao, lerResposta } from '../modelo/descrever/pedidoIA'
import { material } from '../modelo/materiais'
import type { NomeParametro, NomeParte } from '../modelo/modelos'
import { lerAtual, remodelar } from '../modelo/modelos/remodelar'
import { formatarMm } from '../modelo/numeros'
import type { Documento } from '../modelo/tipos'
import { alterarSituacao, type LeituraSituacao } from '../modelo/descrever/situacoes'
import { acertar, ajustesDe, ligacaoDe, type Escolha, type NomeEixo } from '../modelo/catalogo'
import { trocarSituacao } from '../modelo/ponteTermica'
import { t } from '../textos'
import { dizerOpcao } from './EscolherSituacao'
import { motivo } from './Descrever'
import { PorIA, textoErro, type Quem } from './PorIA'
import { Previsao } from './Previsao'

const x = t.alterar, d = t.descrever, m = t.modelos
/** Guarda o desenho sobre o qual se leu o pedido: se mudar entretanto, a leitura deixa de valer. */
type Resultado = { doc: Documento } & ({ tipo: 'leitura'; i: Interpretacao; duvidas: string[] } | { tipo: 'erro'; texto: string } | { tipo: 'feito' })
const contar = (n: number, [um, varios]: readonly string[]) => (n === 1 ? um : varios.replace('{n}', String(n)))

export function Alterar({ frase, aoMudarFrase }: { frase: string; aoMudarFrase(f: string): void }) {
  const id = useId()
  const doc = useEditor((s) => s.doc)
  const [quem, setQuem] = useState<Quem>('regras')
  const [lido, setR] = useState<Resultado | null>(null)
  const atual = useMemo(() => lerAtual(doc, t), [doc])
  const r = lido?.doc === doc ? lido : null
  const mudanca = useMemo(() => {
    if (r?.tipo !== 'leitura' || !atual) return null
    const dif = diferencas(r.i, atual)
    return { linhas: dif.linhas, novo: dif.linhas.length ? remodelar(doc, dif.medidas, dif.materiais, t) : null }
  }, [r, atual, doc])
  if (doc.ligacao) return <AlterarSituacao frase={frase} aoMudarFrase={aoMudarFrase} />
  if (!atual) return <p className="nota">{x.semModelo}</p>

  const vazia = !frase.trim()
  const ver = (f: string) => setR({ doc, tipo: 'leitura', i: lerAlteracao(f, atual), duvidas: [] })
  const mudar = (f: string) => { aoMudarFrase(f); setR(null) }
  const ler = (resposta: string) => {
    const l = lerResposta(resposta, frase, t)
    if ('erro' in l) setR({ doc, tipo: 'erro', texto: textoErro(l) })
    else if ('nenhum' in l || 'situacao' in l || 'desenho' in l || 'problemas' in l || l.interpretacao.modelo.valor !== atual.id) setR({ doc, tipo: 'erro', texto: 'nenhum' in l && l.duvidas.length ? l.duvidas.join(' ') : x.outroModelo })
    else setR({ doc, tipo: 'leitura', i: conferirIA(l.interpretacao, frase, atual), duvidas: l.duvidas })
  }
  const aplicar = (novo: Documento) => {
    useEditor.getState().alterarDesenho(novo)
    aoMudarFrase(''); setR({ doc: useEditor.getState().doc, tipo: 'feito' })
  }
  const nomeParte = (l: Troco) => (l.tipo === 'medida' ? m.parametros[l.id as NomeParametro] : d.partes[l.id as NomeParte])
  const valor = (l: Troco, v: string | number) => (l.tipo === 'medida' ? (v ? `${formatarMm(v as number)} mm` : m.nenhum) : material(v as string, doc.materiais).nome)
  const novo = mudanca?.novo ?? null

  return (
    <div className="descrever alterar">
      <label htmlFor={`${id}-frase`}>{x.titulo}</label>
      <textarea id={`${id}-frase`} rows={3} maxLength={1000} value={frase} placeholder={x.exemploCampo} onChange={(e) => mudar(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && quem === 'regras' && !e.nativeEvent.isComposing) { e.preventDefault(); if (!vazia) ver(frase) } }} />
      <div className="linha"><label htmlFor={`${id}-quem`}>{d.quem}</label>
        <select id={`${id}-quem`} value={quem} onChange={(e) => { setQuem(e.target.value as Quem); setR(null) }}>{(Object.keys(d.quems) as Quem[]).map((q) => <option key={q} value={q}>{d.quems[q]}</option>)}</select></div>
      {quem === 'regras' ? <button className="principal" disabled={vazia} onClick={() => ver(frase)}>{x.ver}</button>
        : <PorIA key={quem} quem={quem} nota={x.iaNota} pedido={vazia ? null : escreverPedidoAlteracao(frase, atual, t)} aoMudar={() => setR(null)} aoLer={ler} />}
      <div aria-live="polite">
        {r?.tipo === 'erro' && <p className="erro">{r.texto}</p>}
        {r?.tipo === 'feito' && <p>{x.feito}</p>}
        {r?.tipo === 'leitura' && mudanca && <>
          {r.i.perguntas.map((p, k) => p.tipo === 'qualIsolamento' && <Qual key={k} i={r.i} p={p} aoResponder={(n) => setR({ ...r, i: responder(r.i, p, n) })} />)}
          {(r.i.faltas.length > 0 || r.i.semUso.length > 0 || r.duvidas.length > 0) && <div className="realce">
            {r.i.faltas.length > 0 && <><strong>{x.naoEntrou}</strong><ul>{r.i.faltas.map((f, k) => <li key={k}>«{f.trecho}»: {motivo(f)}.</li>)}</ul></>}
            {r.i.semUso.length > 0 && <p>{d.semUso} {r.i.semUso.map((s) => `«${s}»`).join(', ')}.</p>}
            {r.duvidas.length > 0 && <p>{d.duvidas} {r.duvidas.join(' ')}</p>}
          </div>}
          {novo ? <>
            <h2>{x.confirma}</h2>
            <table><thead><tr><th>{x.parte}</th><th>{x.antes}</th><th>{x.depois}</th></tr></thead>
              <tbody>{mudanca.linhas.map((l) => <tr key={l.tipo + l.id} className={l.duvidosa ? 'duvidosa' : undefined}><td>{nomeParte(l)}</td><td>{valor(l, l.antes)}</td><td><b>{valor(l, l.depois)}</b>{l.duvidosa && <small>{x.confere}</small>}</td></tr>)}</tbody></table>
            {novo.mexidas > 0 && <p className="realce">{contar(novo.mexidas, x.mexidas)}</p>}
            {novo.acrescentados > 0 && <p className="nota">{contar(novo.acrescentados, x.acrescentados)}</p>}
            {novo.bloqueado && <p className="erro">{x.bloqueado}</p>}
            <div className="linha"><button className="principal" disabled={novo.bloqueado || !r.i.perguntas.every((p) => respondida(r.i, p))} onClick={() => aplicar(novo.doc)}>{x.aplicar}</button><button onClick={() => setR(null)}>{x.cancelar}</button></div>
            <h2>{x.previsao}</h2><div className="depois"><Previsao doc={novo.doc} /></div>
          </> : r.i.perguntas.every((p) => respondida(r.i, p)) && <p>{x.nada}</p>}
        </>}
      </div>
      {!r && <><h2>{d.exemplos}</h2><ul className="frases">{x.exemplos[atual.id].map((f) => <li key={f}><button className="simples" onClick={() => { mudar(f); if (quem === 'regras') ver(f) }}>{f}</button></li>)}</ul></>}
    </div>
  )
}

/** O mesmo pedido, num desenho do catálogo. Lê-se com as regras da app. */
function AlterarSituacao({ frase, aoMudarFrase }: { frase: string; aoMudarFrase(f: string): void }) {
  const id = useId(), doc = useEditor((s) => s.doc), { id: ligacao, escolha: antes } = doc.ligacao!, tipo = ligacaoDe(ligacao)!
  const [lido, setR] = useState<{ doc: Documento; i: LeituraSituacao | null } | null>(null), r = lido?.doc === doc ? lido : null
  const depois = useMemo(() => (r?.i ? acertar(tipo, { ...antes, ...Object.fromEntries(Object.entries(r.i.escolha).map(([k, v]) => [k, v.valor])) }) : null), [r, tipo, antes])
  const valor = (e: Escolha, k: NomeEixo) => { const o = [...tipo.eixos(e), ...ajustesDe(tipo, e)].find(([x]) => x === k); return o ? dizerOpcao(k, e[k] ?? o[2] ?? o[1][0]) : '–' }
  const mudam = depois ? (Object.keys(t.catalogo.eixos) as NomeEixo[]).filter((k) => valor(antes, k) !== valor(depois, k)) : [], novo = depois && mudam.length ? trocarSituacao(doc, depois, t) : null
  const vazia = !frase.trim(), ver = (f: string) => setR({ doc, i: alterarSituacao(f, ligacao, antes) }), mudar = (f: string) => { aoMudarFrase(f); setR(null) }
  const faltas = [...(r?.i?.faltas ?? []), ...(r?.i?.porVerificar ?? []).map((v): { trecho: string; motivo: 'naoMuda' } => ({ trecho: v.trecho, motivo: 'naoMuda' }))]
  return (
    <div className="descrever alterar">
      <label htmlFor={`${id}-frase`}>{x.titulo}</label>
      <textarea id={`${id}-frase`} rows={3} maxLength={1000} value={frase} placeholder={x.exemploCampo} onChange={(e) => mudar(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (!vazia) ver(frase) } }} />
      <button className="principal" disabled={vazia} onClick={() => ver(frase)}>{x.ver}</button>
      <div aria-live="polite">
        {r && !r.i && <p>{x.feito}</p>}
        {r?.i && <>
          {(faltas.length > 0 || r.i.semUso.length > 0) && <div className="realce">
            {faltas.length > 0 && <><strong>{x.naoEntrou}</strong><ul>{faltas.map((f, k) => <li key={k}>«{f.trecho}»: {motivo(f)}.</li>)}</ul></>}
            {r.i.semUso.length > 0 && <p>{d.semUso} {r.i.semUso.map((s) => `«${s}»`).join(', ')}.</p>}
          </div>}
          {novo ? <>
            <h2>{x.confirma}</h2>
            <table><thead><tr><th>{x.parte}</th><th>{x.antes}</th><th>{x.depois}</th></tr></thead>
              <tbody>{mudam.map((k) => <tr key={k}><td>{t.catalogo.eixos[k]}</td><td>{valor(antes, k)}</td><td><b>{valor(depois!, k)}</b></td></tr>)}</tbody></table>
            {novo.mexido && <p className="realce">{x.perde}</p>}{novo.bloqueado && <p className="erro">{x.bloqueado}</p>}
            <div className="linha"><button className="principal" disabled={novo.bloqueado} onClick={() => { useEditor.getState().trocarSituacao(depois!); aoMudarFrase(''); setR({ doc: useEditor.getState().doc, i: null }) }}>{x.aplicar}</button><button onClick={() => setR(null)}>{x.cancelar}</button></div>
            <h2>{x.previsao}</h2><div className="depois"><Previsao doc={novo.doc} /></div>
          </> : <p>{x.nada}</p>}
        </>}
      </div>
      {!r && <><h2>{d.exemplos}</h2><ul className="frases">{x.exemplosSituacao.map((f) => <li key={f}><button className="simples" onClick={() => { mudar(f); ver(f) }}>{f}</button></li>)}</ul></>}
    </div>
  )
}

function Qual({ i, p, aoResponder }: { i: Interpretacao; p: Extract<Pergunta, { tipo: 'qualIsolamento' }>; aoResponder(n: number): void }) {
  const isolamento = p.opcoes.every((o) => o.parametro.startsWith('isolamento'))
  return <div className="realce" role="group" aria-label={d.falta}><strong>{d.falta}</strong> {isolamento ? d.qualIsolamento : x.qualMedida}<div className="linha">{p.opcoes.map((o, n) => <button key={o.parametro} aria-pressed={i.medidas[o.parametro]?.origem.tipo === 'escolha'} onClick={() => aoResponder(n)}>{m.parametros[o.parametro]}, {formatarMm(o.valor)} mm</button>)}</div></div>
}
