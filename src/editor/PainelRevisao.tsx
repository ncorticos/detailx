// Separador «Revisão»: comentários presos ao desenho e versões do detalhe.
import { EN, REGIAO } from '../textos/idioma'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useEditor } from '../estado/editor'
import { mesmoDesenho, proximaVersao } from '../modelo/versoes'
import { t } from '../textos'
import { CompararVersao } from './CompararVersao'

const x = t.revisao
export const diaHora = (iso: string, comHora = true) => new Date(iso).toLocaleString(REGIAO, { day: EN ? 'numeric' : '2-digit', month: EN ? 'short' : '2-digit', year: 'numeric', ...(comHora ? { hour: '2-digit', minute: '2-digit' } : {}) })

function EscreverComentario() {
  const [texto, setTexto] = useState(''), campo = useRef<HTMLTextAreaElement>(null)
  // Só depois de o clique acabar: o browser dá primeiro o foco ao desenho
  useEffect(() => { const h = setTimeout(() => campo.current?.focus(), 0); return () => clearTimeout(h) }, [])
  const cancelar = () => useEditor.setState({ pontoComentario: null })
  return (
    <div className="novo-comentario">
      <label htmlFor="novo-comentario">{x.texto}</label>
      <textarea ref={campo} id="novo-comentario" rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') cancelar() }} />
      <div className="acoes-fundo"><button disabled={!texto.trim()} onClick={() => useEditor.getState().comentar(texto)}>{x.guardar}</button><button onClick={cancelar}>{x.cancelar}</button></div>
    </div>
  )
}

export function PainelRevisao() {
  const { projeto, ativo, ferramenta, pontoComentario, comentario } = useEditor(), a = useEditor.getState()
  const d = projeto.detalhes.find((y) => y.id === ativo)!
  const [nota, setNota] = useState(''), [compara, setCompara] = useState<number | null>(null)
  const lista = useRef<HTMLUListElement>(null)
  useEffect(() => { if (comentario) lista.current?.querySelector('.apontado')?.scrollIntoView({ block: 'nearest' }) }, [comentario])
  const versoes = useMemo(() => [...(d.versoes ?? [])].sort((p, q) => q.numero - p.numero), [d.versoes])
  const igual = useMemo(() => versoes.find((v) => mesmoDesenho(v, d)), [versoes, d])
  const comparada = versoes.find((v) => v.numero === compara), n = proximaVersao(d)
  return (
    <div className="revisao">
      <h2>{x.comentarios}</h2>
      {!d.comentarios?.length && <p className="nota">{x.sem}</p>}
      <ul ref={lista}>{d.comentarios?.map((c) => (
        <li key={c.id} className={`${c.resolvido ? 'resolvido' : ''}${comentario === c.letra ? ' apontado' : ''}`}>
          <button className="letra" aria-label={`${x.mostrar}: ${c.letra}`} title={x.mostrar} aria-pressed={comentario === c.letra} onClick={() => useEditor.setState({ comentario: comentario === c.letra ? null : c.letra })}>{c.letra}</button>
          <div><p>{c.texto}</p>
            <span className="nota">{diaHora(c.data, false)}{c.resolvido && `, ${x.resolvido}`}</span>
            <button className="simples" aria-label={`${c.resolvido ? x.reabrir : x.resolver}: ${c.letra}`} onClick={() => a.resolverComentario(c.id)}>{c.resolvido ? x.reabrir : x.resolver}</button>
            <button className="simples" aria-label={`${x.apagar}: ${c.letra}`} onClick={() => a.apagarComentario(c.id)}>{x.apagar}</button></div>
        </li>
      ))}</ul>
      {pontoComentario ? <EscreverComentario /> : <p className="acao-comentario"><button aria-pressed={ferramenta === 'comentario'} onClick={() => a.escolherFerramenta(ferramenta === 'comentario' ? 'selecionar' : 'comentario')}>{x.novo}</button> {x.clica}</p>}

      <h2>{x.versoes}</h2>
      {igual ? <p className="nota">{x.igual} {igual.numero}.</p> : <>
        <label htmlFor="nota-versao">{x.nota}</label>
        <textarea id="nota-versao" rows={2} value={nota} placeholder={x.exemplo} onChange={(e) => setNota(e.target.value)} />
        <button className="guardar-versao" onClick={() => { a.guardarVersao(nota); setNota('') }}>{x.guardarVersao} {n}</button>
      </>}
      <ul>{versoes.map((v) => (
        <li key={v.numero} className="versao"><b>{x.versao} {v.numero}</b> <span className="nota">{diaHora(v.data)}</span>
          <p>{v.nota || x.semNota}</p>
          {v !== igual && <button className="simples" aria-label={`${x.comparar}: ${x.versao} ${v.numero}`} onClick={() => setCompara(v.numero)}>{x.comparar}</button>}</li>
      ))}</ul>
      <p className="nota">{x.ficam}</p>
      {comparada && <CompararVersao v={comparada} aoFechar={() => setCompara(null)} />}
    </div>
  )
}
