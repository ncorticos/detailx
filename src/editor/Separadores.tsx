// Separadores: Tab entra no escolhido, as setas passam aos outros.
import type { KeyboardEvent } from 'react'

export function Separadores<T extends string>({ rotulo, prefixo, painel, opcoes, nomes, ativo, aoMudar }: {
  rotulo: string; prefixo: string; painel: string; opcoes: readonly T[]; nomes: Record<T, string>; ativo: T; aoMudar(v: T): void
}) {
  const tecla = (e: KeyboardEvent) => {
    const i = opcoes.indexOf(ativo), n = opcoes.length
    const para = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key]
    if (para === undefined || e.altKey || e.ctrlKey || e.metaKey) return
    e.preventDefault(); e.stopPropagation()
    aoMudar(opcoes[para]); document.getElementById(`${prefixo}-${opcoes[para]}`)?.focus()
  }
  return (
    <div className="separadores" role="tablist" aria-label={rotulo} onKeyDown={tecla}>{opcoes.map((x) => (
      <button key={x} role="tab" id={`${prefixo}-${x}`} aria-controls={painel} aria-selected={ativo === x} tabIndex={ativo === x ? 0 : -1} onClick={() => aoMudar(x)}>{nomes[x]}</button>
    ))}</div>
  )
}
