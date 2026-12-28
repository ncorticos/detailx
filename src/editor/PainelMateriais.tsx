// Separador «Materiais»: procura, lista por arte e ficha de cada material.
import { useId, useState } from 'react'
import { useBiblioteca } from '../estado/biblioteca'
import { useEditor } from '../estado/editor'
import { procurar, todosMateriais } from '../modelo/biblioteca'
import { agrupar, arteDe } from '../modelo/legenda'
import type { Material } from '../modelo/materiais'
import { temArea } from '../modelo/pecas'
import { t } from '../textos'
import { Amostra } from './DesenhoTrama'
import { DadosMaterial } from './FichaMaterial'

const x = t.materiais

export function PainelMateriais({ aoAbrir }: { aoAbrir(id: string): void }) {
  const doc = useEditor((s) => s.doc)
  const [texto, setTexto] = useState('')
  const [aberto, setAberto] = useState<string | null>(null)
  const meus = useBiblioteca((s) => s.materiais)
  const todos = todosMateriais(doc.materiais, meus)
  const m = todos.find((y) => y.id === aberto)
  if (m) return <Ficha m={m} aoAbrir={() => aoAbrir(m.id)} aoVoltar={() => setAberto(null)} />
  const grupos = agrupar(doc, procurar(todos, texto))
  return (
    <div className="biblioteca">
      <h2 className="so-leitor">{t.separadores.materiais}</h2>
      <input type="search" aria-label={x.procurar} placeholder={x.procurar} value={texto} onChange={(e) => setTexto(e.target.value)} />
      {!grupos.length && <p className="nota">{x.nenhum}</p>}
      {grupos.map((g) => (
        <div key={g.arteId ?? 'sem'}>
          <h3>{g.nome ?? t.legenda.porAtribuir}</h3>
          <ul>{g.materiais.map((m) => <li key={m.id}><button onClick={() => setAberto(m.id)}><Amostra cor={m.cor} trama={m.trama} /><span>{m.nome}</span></button></li>)}</ul>
        </div>
      ))}
    </div>
  )
}

function Ficha({ m, aoVoltar, aoAbrir }: { m: Material; aoVoltar(): void; aoAbrir(): void }) {
  const { doc, selecao } = useEditor()
  const { mudarArte, aplicarMaterial } = useEditor.getState()
  const campo = useId()
  const alvos = doc.objetos.filter((o) => selecao.includes(o.id))
  const elementos = alvos.some((o) => o.tipo === 'elemento')
  const serve = elementos || alvos.some(temArea)
  return (
    <>
      <button className="simples" onClick={aoVoltar}>{x.voltar}</button>
      <div className="ficha"><Amostra cor={m.cor} trama={m.trama} /><h2>{m.nome}</h2></div>
      <div className="campo"><label htmlFor={campo}>{x.arte}</label>
        <select id={campo} value={arteDe(doc, m) ?? ''} onChange={(e) => mudarArte(m.id, e.target.value)}>
          {arteDe(doc, m) === null && <option value="">{t.legenda.porAtribuir}</option>}
          {doc.artes.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
        </select></div>
      <button className="principal" disabled={!serve} onClick={() => aplicarMaterial(m.id)}>{elementos ? x.camada : x.aplicar}</button>
      {!serve && <p className="nota">{x.selecionaAntes}</p>}
      <DadosMaterial m={m} />
      <button className="simples" onClick={aoAbrir}>{t.biblioteca.abrir}</button>
    </>
  )
}
