// Larguras da Helvetica e códigos Windows-1252, para o PDF e o DXF.
const LARGURAS = ('278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 '
  + '1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 '
  + '333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584').split(' ').map(Number)

/** Sinais fora do ASCII cuja largura se afasta da média. */
const OUTRAS: Record<string, number> = { '²': 333, '³': 333, '·': 278, 'º': 365, 'ª': 370, 'Σ': 592, '₂': 361 }

/** Largura de um texto em Helvetica, na unidade de `tamanho`. O negrito é estimado por excesso. */
export function larguraHelvetica(texto: string, tamanho: number, negrito = false): number {
  let soma = 0
  for (const c of texto.normalize('NFD').replace(/\p{M}/gu, '')) soma += LARGURAS[c.charCodeAt(0) - 32] ?? OUTRAS[c] ?? 600
  return (soma / 1000) * tamanho * (negrito ? 1.07 : 1)
}

const ALTOS = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ'
/** Código Windows-1252 do carácter, ou null se não existir. */
export function codigo1252(c: string): number | null {
  const n = c.codePointAt(0)!
  if ((n >= 32 && n < 127) || (n >= 160 && n < 256)) return n
  const i = ALTOS.indexOf(c)
  return i >= 0 && n > 255 ? 128 + i : null
}
/** Sinais que a Helvetica não tem e a letra Symbol, também de origem no PDF, tem. */
export const SYMBOL: Record<string, [codigo: number, largura: number]> = {
  '≤': [0xa3, 549], '≥': [0xb3, 549], '≈': [0xbb, 549], '≠': [0xb9, 549], '→': [0xae, 987], '←': [0xac, 987], '∅': [0xc6, 823],
  'μ': [0x6d, 576], '∞': [0xa5, 713], 'λ': [0x6c, 549], 'Δ': [0x44, 612], 'ψ': [0x79, 686], 'Ψ': [0x59, 795], 'α': [0x61, 631], 'β': [0x62, 549], 'θ': [0x71, 521], 'ρ': [0x72, 549], 'π': [0x70, 549], 'Σ': [0x53, 592], 'Ω': [0x57, 768],
}
