// Medição e disposição dos números das cotas, sem sobreposições.
import { formatarMm } from './numeros'
import { espessuraTotal } from './camadas'
import type { Segmento } from './tramas'
import type { Cota, Direcao, Elemento, Ponto } from './tipos'

export const medirCota = (c: Pick<Cota, 'a' | 'b' | 'direcao'>) =>
  Math.abs(c.direcao === 'horizontal' ? c.b.x - c.a.x : c.b.y - c.a.y)

/** Mede na horizontal ou na vertical conforme o lado para onde se puxa a cota. */
export function direcaoCota(a: Ponto, b: Ponto, pos: Ponto): Direcao {
  if (a.y === b.y) return 'horizontal'
  if (a.x === b.x) return 'vertical'
  const fora = (v: number, p: number, q: number) => Math.max(Math.min(p, q) - v, v - Math.max(p, q), 0)
  return fora(pos.y, a.y, b.y) >= fora(pos.x, a.x, b.x) ? 'horizontal' : 'vertical'
}

export const larguraTexto = (texto: string, altura: number) => texto.length * altura * 0.58

export interface NumeroCota { texto: string; centro: number; nivel: number }

/**
 * Dispõe os números de uma cadeia de medidas ao longo de um eixo.
 * `extensao` é o espaço que cada número ocupa nesse eixo. O que não cabe no seu troço
 * sai para fora (primeiro e último) ou sobe de nível (intermédios). Com `aoLado`, os números
 * ficam ao lado da linha (cotas verticais) e podem exceder um pouco o troço.
 */
export function disporCadeia(medidas: number[], extensao: (texto: string) => number, folga: number, aoLado = false): NumeroCota[] {
  const total = medidas.reduce((s, m) => s + m, 0)
  const ocupados: { de: number; ate: number; nivel: number }[] = []
  let inicio = 0
  const lista = medidas.map((m, i) => {
    const texto = formatarMm(m)
    const e = extensao(texto)
    const cabe = (aoLado ? e * 0.75 : e + folga) <= m
    const meio = inicio + m / 2
    inicio += m
    const primeiro = !cabe && i === 0 && medidas.length > 1
    const ultimo = !cabe && i === medidas.length - 1
    return { texto, e, cabe, centro: primeiro ? -folga - e / 2 : ultimo ? total + folga + e / 2 : meio, nivel: cabe || primeiro || ultimo ? 0 : 1 }
  })
  return lista.map(({ texto, e, centro, nivel }) => {
    const de = centro - e / 2 - folga / 2
    const ate = centro + e / 2 + folga / 2
    while (ocupados.some((o) => o.nivel === nivel && o.de < ate && de < o.ate)) nivel++
    ocupados.push({ de, ate, nivel })
    return { texto, centro, nivel }
  })
}

/** Tamanho dos números e espessura das linhas, em mm de papel. */
export const ALTURA_COTA = 2.5
export const TRACO_COTA = 0.13

export interface TextoCota { x: number; y: number; texto: string; ancora: 'inicio' | 'meio' }
export interface DesenhoCota { segmentos: Segmento[]; textos: TextoCota[] }

const dispor = (direcao: Direcao, medidas: number[], p: number) =>
  disporCadeia(medidas, (s) => (direcao === 'horizontal' ? larguraTexto(s, ALTURA_COTA * p) : ALTURA_COTA * p), 0.8 * p, direcao === 'vertical')

/**
 * Uma cadeia: `marcas` ao longo do eixo medido, `origens` onde começam as linhas de chamada,
 * `linha` a posição da linha de cota no outro eixo. `p` converte mm de papel em mm do modelo.
 */
function cadeia(direcao: Direcao, marcas: number[], origens: number[], linha: number, p: number): DesenhoCota {
  const h = direcao === 'horizontal'
  const seg = (u1: number, v1: number, u2: number, v2: number): Segmento => (h ? [u1, v1, u2, v2] : [v1, u1, v2, u2])
  const medidas = marcas.slice(1).map((m, i) => Math.abs(m - marcas[i]))
  const sentido = marcas[marcas.length - 1] >= marcas[0] ? 1 : -1
  const ext = 1.3 * p
  const segmentos = [seg(marcas[0] - sentido * ext, linha, marcas[marcas.length - 1] + sentido * ext, linha)]
  marcas.forEach((m, i) => {
    const lado = linha >= origens[i] ? 1 : -1
    if (Math.abs(linha - origens[i]) > ext) segmentos.push(seg(m, origens[i] + lado * p, m, linha + lado * ext))
    segmentos.push(seg(m - 0.7 * p, linha - 0.7 * p, m + 0.7 * p, linha + 0.7 * p))
  })
  const textos = dispor(direcao, medidas, p).map((n): TextoCota => {
    const u = marcas[0] + sentido * n.centro
    return h ? { x: u, y: linha + (0.9 + n.nivel * 3.2) * p, texto: n.texto, ancora: 'meio' }
      : { x: linha + (1.6 + n.nivel * 7) * p, y: u - ALTURA_COTA * 0.36 * p, texto: n.texto, ancora: 'inicio' }
  })
  return { segmentos, textos }
}

export function cotasElemento(e: Elemento, p: number): DesenhoCota {
  const total = espessuraTotal(e.camadas)
  const vertical = e.direcao === 'vertical'
  const direcao: Direcao = vertical ? 'horizontal' : 'vertical'
  const sentido = vertical ? 1 : -1
  const marcas = [vertical ? e.x : e.y + total]
  e.camadas.forEach((c) => marcas.push(marcas[marcas.length - 1] + sentido * c.espessura))
  const origem = (vertical ? e.y : e.x) + e.comprimento
  const linha = origem + 6 * p
  const parciais = cadeia(direcao, marcas, marcas.map(() => origem), linha, p)
  if (e.camadas.length < 2) return parciais
  const nivel = Math.max(0, ...dispor(direcao, e.camadas.map((c) => c.espessura), p).map((n) => n.nivel))
  const linhaTotal = linha + (vertical ? 5 + nivel * 3.2 : 10 + nivel * 7) * p
  const soma = cadeia(direcao, [marcas[0], marcas[marcas.length - 1]], [linhaTotal - 3 * p, linhaTotal - 3 * p], linhaTotal, p)
  return { segmentos: [...parciais.segmentos, ...soma.segmentos], textos: [...parciais.textos, ...soma.textos] }
}

export function cotaSimples(c: Cota, p: number): DesenhoCota {
  if (medirCota(c) === 0) return { segmentos: [], textos: [] }
  const h = c.direcao === 'horizontal'
  const pares = [c.a, c.b].map((q) => (h ? [q.x, q.y] : [q.y, q.x])).sort((m, n) => (h ? m[0] - n[0] : n[0] - m[0]))
  return cadeia(c.direcao, pares.map((q) => q[0]), pares.map((q) => q[1]), h ? c.pos.y : c.pos.x, p)
}
