// QR de uma ligação, como formas: o mesmo para a janela, a folha SVG e a folha PDF.
import { encode } from 'uqr'
import type { Forma } from '../modelo/desenho'
import type { Projeto } from '../modelo/tipos'
import { documentoDe } from '../modelo/projeto'
import { escreverFragmento, ligacao, versaoAtual } from './ligacao'

/** Quadrados pretos por linhas, já com a margem branca de 4 que a norma pede. */
export type Qr = boolean[][]
/** Impresso: cada quadrado com 0,36 mm, e nunca menos de 0,3 mm, para o telemóvel o ler. */
const LADO_MAX = 45, LADO_MIN = 28, QUADRADO = 0.36, QUADRADO_MIN = 0.3
export const ladoImpresso = (qr: Qr) => Math.min(LADO_MAX, Math.max(LADO_MIN, qr.length * QUADRADO))
export const imprimivel = (qr: Qr) => LADO_MAX / qr.length >= QUADRADO_MIN

/** null se a ligação for grande demais para um QR. */
export function qrDe(texto: string): Qr | null {
  for (const ecc of ['M', 'L'] as const) {
    try {
      const q = encode(texto, { ecc, border: 4 }).data
      if (ecc === 'L' || imprimivel(q)) return q
    } catch { /* não cabe com esta correção de erros */ }
  }
  return null
}
/** (x, y) é o canto inferior esquerdo. */
export function formasQr(qr: Qr, x: number, y: number, lado: number): Forma[] {
  const m = lado / qr.length, formas: Forma[] = []
  // Retângulos cheios, e não traços: há leitores de PDF que não desenham um traço de comprimento zero
  qr.forEach((linha, i) => {
    const y2 = y + lado - i * m, y1 = y2 - m * 1.02
    for (let j = 0; j < linha.length; j++) if (linha[j]) {
      const x1 = x + j * m
      while (linha[j + 1]) j++
      const x2 = x + (j + 1) * m
      formas.push({ layer: null, cor: '#000000', t: 'area', poligono: [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 }] })
    }
  })
  return formas
}

export type QrFolha = { qr: Qr; versao: number } | { falta: 'versao' | 'grande' }
/** QR a pôr na folha de um detalhe; undefined se não foi pedido. */
export async function qrDaFolha(p: Projeto, id: string): Promise<QrFolha | undefined> {
  if (!p.detalhes.find((d) => d.id === id)?.qr) return undefined
  const v = versaoAtual(p, id)
  if (!v) return { falta: 'versao' }
  const qr = qrDe(ligacao(await escreverFragmento(documentoDe(p, id), v)))
  return qr && imprimivel(qr) ? { qr, versao: v.numero } : { falta: 'grande' }
}
export const qrsDoProjeto = async (p: Projeto) => new Map(await Promise.all(p.detalhes.map(async (d) => [d.id, await qrDaFolha(p, d.id)] as const)))
