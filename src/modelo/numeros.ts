// Leitura e escrita de medidas no formato da língua: vírgula decimal em português, ponto em inglês.
import { comVirgula, EN } from '../textos/idioma'
export function lerNumero(texto: string): number | null {
  // Em inglês, «1,200» são mil e duzentos; «0,045» continua a ser um decimal europeu
  const limpo = (EN && /^-?[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(texto.trim()) ? texto.trim().replaceAll(',', '') : texto.trim()).replace(',', '.')
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(limpo)) return null
  return Number(limpo)
}
/** Medida positiva; recusa zero, negativos e texto. */
export function lerMedida(texto: string): number | null {
  const n = lerNumero(texto)
  return n !== null && n > 0 ? n : null
}
export const formatarValor = (n: number) => (n === Infinity ? '∞' : comVirgula(String(n)))
export function formatarMm(v: number): string {
  const r = Math.round(v * 10) / 10
  return comVirgula(String(r === 0 ? 0 : r))
}
