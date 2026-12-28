// Pergunta de confirmação antes de uma ação que perde trabalho.
import { useEffect, useRef } from 'react'

export function Pergunta({ titulo, texto, confirmar, cancelar, aoConfirmar, aoFechar }: { titulo: string; texto: string; confirmar: string; cancelar: string; aoConfirmar(): void; aoFechar(): void }) {
  const d = useRef<HTMLDialogElement>(null)
  useEffect(() => { const x = d.current!; x.showModal(); return () => x.close() }, [])
  return (
    <dialog ref={d} aria-labelledby="titulo-pergunta" onCancel={(e) => { e.preventDefault(); aoFechar() }}>
      <h2 id="titulo-pergunta">{titulo}</h2>
      <p>{texto}</p>
      <div className="botoes"><button autoFocus onClick={aoFechar}>{cancelar}</button><button className="principal" onClick={() => { aoFechar(); aoConfirmar() }}>{confirmar}</button></div>
    </dialog>
  )
}
