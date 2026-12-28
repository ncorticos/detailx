// Compõe a folha A4 horizontal: desenho à escala, legenda por arte, escala gráfica e legenda da folha.
import { caixaFormas, formasDesenho, formasMaterial, TINTA, transformar, type Forma } from './desenho'
import { formasQr, ladoImpresso, type Qr } from '../partilha/qr'
import { construirLegenda } from './legenda'
import { codigo1252, larguraHelvetica, SYMBOL } from './letras'
import { nomeCompleto } from './projeto'
import type { Documento, Escala, Ponto } from './tipos'
import type { Textos } from '../textos/pt'

export const A4 = { largura: 297, altura: 210 }
const MARGEM = 10
const ALTURA_BLOCO = 18
const LEGENDA = { x: 186, largura: 96, topo: 194, base: MARGEM + ALTURA_BLOCO + 5 }
/** Espaço do desenho, em mm de papel. */
export const AREA = { x: 14, y: 45, largura: 168, altura: 152 }
const SUAVE = '#5b666a'

const base = { layer: null, cor: TINTA }
export const rectangulo = (x: number, y: number, l: number, a: number): Ponto[] => [{ x, y }, { x: x + l, y }, { x: x + l, y: y + a }, { x, y: y + a }]
export const linhas = (segmentos: [number, number, number, number][], espessura: number): Forma => ({ ...base, t: 'tracos', segmentos, espessura })
/** Texto que encolhe se não couber na largura dada. */
export const escrever = (x: number, y: number, texto: string, tamanho: number, max = Infinity, extra: { negrito?: boolean; cor?: string; ancora?: 'inicio' | 'meio' } = {}): Forma =>
  ({ ...base, ancora: 'inicio', ...extra, t: 'texto', x, y, texto, tamanho: Math.min(tamanho, (tamanho * max) / Math.max(larguraHelvetica(texto, tamanho, extra.negrito), 1e-6)) })

/** Legenda em mm de papel, a partir do canto superior esquerdo (0, 0). Aperta as linhas até caber; `cabe` diz se conseguiu. */
export function formasLegenda(doc: Documento, largura: number, alturaMax: number, semArte: string, comNumeros = true): { formas: Forma[]; cabe: boolean } {
  const grupos = construirLegenda(doc)
  const altura = grupos.length * 10 + grupos.reduce((s, g) => s + g.itens.length * 7, 0)
  const k = Math.max(0.6, Math.min(1, alturaMax / Math.max(altura, 1)))
  const formas: Forma[] = []
  let y = 0
  for (const g of grupos) {
    y -= 4 * k
    formas.push(escrever(0, y, g.nome ?? semArte, 3.2 * k, largura, { negrito: true }), linhas([[0, y - 1.5 * k, largura, y - 1.5 * k]], 0.18))
    y -= 3 * k
    for (const { numero, material: m } of g.itens) {
      const e = comNumeros ? 0 : 7, quadro = rectangulo(7 - e, y - 5 * k, 10, 5 * k)
      formas.push(...(comNumeros ? [escrever(2.5, y - 3.6 * k, String(numero), 3 * k, 5, { negrito: true, ancora: 'meio' })] : []), ...formasMaterial(m, quadro, 1, 0, base),
        { ...base, t: 'polilinha', pontos: quadro, fechada: true, espessura: 0.13 }, escrever(20 - e, y - 3.6 * k, m.nome, 3 * k, largura - 20 + e))
      y -= 7 * k
    }
    y -= 3 * k
  }
  return { formas, cabe: altura * k <= alturaMax + 1e-6 }
}

export function escalaGrafica(escala: Escala): Forma[] {
  const [x, y, passo] = [20, 38, 10 * escala]
  return [
    linhas([[x, y, x + 30, y], ...[0, 1, 2, 3].map((i): [number, number, number, number] => [x + i * 10, y - 1, x + i * 10, y + 1])], 0.25),
    ...[0, 1, 2, 3].map((i) => escrever(x + i * 10, y - 4.4, String(i * passo), 2.4, Infinity, { ancora: 'meio' })),
    escrever(x + 34, y - 4.4, 'mm', 2.4),
  ]
}

/** Moldura e legenda da folha A4. */
export function formasMoldura(doc: Documento, t: Textos, data: Date, nome: string, escala: Escala, numero: number, total: number): Forma[] {
  const [x, y, L] = [MARGEM, MARGEM, A4.largura - 2 * MARGEM]
  const colunas = [
    { x: 10, titulo: t.folha.projeto, valor: doc.projeto }, { x: 120, titulo: t.folha.detalhe, valor: nome },
    { x: 200, titulo: t.barra.escala, valor: `1:${escala}` },
    { x: 228, titulo: t.folha.data, valor: [data.getDate(), data.getMonth() + 1].map((n) => String(n).padStart(2, '0')).join('/') + `/${data.getFullYear()}` },
    { x: 262, titulo: t.folha.folha, valor: `${numero} ${t.folha.de} ${total}` },
  ]
  return [
    { ...base, t: 'polilinha', pontos: rectangulo(x, y, L, A4.altura - 2 * MARGEM), fechada: true, espessura: 0.25 },
    linhas([[x, y + ALTURA_BLOCO, x + L, y + ALTURA_BLOCO], ...colunas.slice(1).map((q): [number, number, number, number] => [q.x, y, q.x, y + ALTURA_BLOCO])], 0.25),
    ...colunas.flatMap((q, i) => {
      const max = (colunas[i + 1]?.x ?? x + L) - q.x - 6
      return [escrever(q.x + 3, y + 13, q.titulo, 2.4, max, { cor: SUAVE }), escrever(q.x + 3, y + 6, q.valor, 3.6, max)]
    }),
  ]
}
/** Caracteres que o PDF não consegue escrever. */
export const semLetraEm = (formas: Forma[]) => [...new Set(formas.flatMap((f) => (f.t === 'texto' ? [...f.texto.normalize('NFC')] : [])))].filter((q) => codigo1252(q) === null && !SYMBOL[q])

export interface Folha {
  formas: Forma[]
  desenhoCabe: boolean
  legendaCabe: boolean
  /** Falso se foi pedido um QR que não coube ao lado da legenda. */
  qrCabe: boolean
  /** Caracteres que o PDF não consegue escrever. */
  semLetra: string[]
}

export function comporFolha(doc: Documento, t: Textos, data: Date, { numero, total, qr }: { numero: number; total: number; qr?: { qr: Qr; versao: number } } = { numero: 1, total: 1 }): Folha {
  const desenho = formasDesenho(doc, TINTA)
  const c = caixaFormas(desenho)
  const k = 1 / doc.escala
  const l = c ? (c.x2 - c.x1) * k : 0, a = c ? (c.y2 - c.y1) * k : 0
  const lado = qr ? ladoImpresso(qr.qr) : 0, legendaCom = (reserva: number) => formasLegenda(doc, LEGENDA.largura, LEGENDA.topo - LEGENDA.base - reserva, t.legenda.porAtribuir)
  // O QR fica por baixo da legenda; se os dois não couberem, fica a legenda
  const comQr = qr ? legendaCom(lado) : null, qrCabe = !comQr || comQr.cabe, legenda = comQr?.cabe ? comQr : legendaCom(0)
  const xQr = LEGENDA.x + LEGENDA.largura - lado + 2, yQr = LEGENDA.base - 3
  const formas: Forma[] = [
    ...(c ? transformar(desenho, k, AREA.x + (AREA.largura - l) / 2 - c.x1 * k, AREA.y + (AREA.altura - a) / 2 - c.y1 * k) : []),
    ...transformar(legenda.formas, 1, LEGENDA.x, LEGENDA.topo),
    ...(qr && qrCabe ? [...formasQr(qr.qr, xQr, yQr, lado), escrever(LEGENDA.x, yQr + 8, `${t.revisao.versao} ${qr.versao}`, 3.2, xQr - LEGENDA.x, { negrito: true }), escrever(LEGENDA.x, yQr + 4, t.partilhar.naObra, 2.6, xQr - LEGENDA.x)] : []),
    ...escalaGrafica(doc.escala),
    ...formasMoldura(doc, t, data, nomeCompleto(doc), doc.escala, numero, total),
  ]
  return {
    formas, desenhoCabe: l <= AREA.largura && a <= AREA.altura, legendaCabe: legenda.cabe, qrCabe,
    semLetra: semLetraEm(formas),
  }
}
