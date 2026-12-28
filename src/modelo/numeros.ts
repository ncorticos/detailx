// Leitura e escrita de medidas em formato português.
export function lerNumero(texto: string): number | null {
  const limpo = texto.trim().replace(',', '.')
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(limpo)) return null
  return Number(limpo)
}
/** Medida positiva; recusa zero, negativos e texto. */
export function lerMedida(texto: string): number | null {
  const n = lerNumero(texto)
  return n !== null && n > 0 ? n : null
}
export const formatarValor = (n: number) => (n === Infinity ? '∞' : String(n).replace('.', ','))
export function formatarMm(v: number): string {
  const r = Math.round(v * 10) / 10
  return String(r === 0 ? 0 : r).replace('.', ',')
}
