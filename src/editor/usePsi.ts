// ψ de um detalhe, calculado fora do desenho do ecrã: um de cada vez, para a página não parar.
import { useEffect, useState } from 'react'
import { psiDe, psiFeito } from '../modelo/ponteTermica'
import type { ResultadoPsi } from '../modelo/psi'
import type { Documento } from '../modelo/tipos'
import { t } from '../textos'

const fila = new Set<() => void>()
let marcada = false
const seguir = () => { const [f] = fila; if (!f) { marcada = false; return } fila.delete(f); f(); setTimeout(seguir, 0) }

/** `undefined` enquanto se calcula; `null` se não há ponte térmica ou documento. */
export function usePsi(doc: Documento | null): ResultadoPsi | null | undefined {
  const [feita, setFeita] = useState<{ doc: Documento; r: ResultadoPsi | null } | null>(null), pronta = doc && psiFeito(doc)
  useEffect(() => {
    if (!doc || psiFeito(doc) !== undefined) return
    const f = () => setFeita({ doc, r: psiDe(doc, t) })
    // Espera um pouco: enquanto se arrasta uma peça, o desenho muda muitas vezes por segundo
    const espera = setTimeout(() => { fila.add(f); if (!marcada) { marcada = true; setTimeout(seguir, 0) } }, 120)
    return () => { clearTimeout(espera); fila.delete(f) }
  }, [doc])
  return !doc ? null : pronta !== undefined ? pronta : feita?.doc === doc ? feita.r : undefined
}
