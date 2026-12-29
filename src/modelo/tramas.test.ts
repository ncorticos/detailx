import { describe, expect, it } from 'vitest'
import { procurar } from './biblioteca'
import { artesIniciais, materiais } from './materiais'
import { dentro, gerarTrama } from './tramas'
import type { Ponto } from './tipos'

const ret = (x: number, y: number, l: number, a: number): Ponto[] => [{ x, y }, { x: x + l, y }, { x: x + l, y: y + a }, { x, y: y + a }]
const emL: Ponto[] = [{ x: 0, y: 0 }, { x: 300, y: 0 }, { x: 300, y: 100 }, { x: 100, y: 100 }, { x: 100, y: 300 }, { x: 0, y: 300 }]
const tramas = [...new Set(materiais.map((m) => m.trama))]

describe('biblioteca', () => {
  it('tem 61 materiais, sem repetidos, todos com arte existente', () => {
    expect(materiais).toHaveLength(61)
    expect(new Set(materiais.map((m) => m.id)).size).toBe(materiais.length)
    expect(new Set(materiais.map((m) => m.nome)).size).toBe(materiais.length)
    const artes = new Set(artesIniciais().map((a) => a.id)); materiais.forEach((m) => expect(artes.has(m.arte)).toBe(true))
  })
  it('não traz valores físicos sem fonte', () => materiais.forEach((m) => [...Object.values(m.propriedades), ...(m.resistencias ?? [])].forEach((p) => { expect(p.fonte).toBeTruthy(); expect(p.revisao).toMatch(/^\d{4}-\d\d-\d\d$/) })))
  it('procura sem acentos', () => {
    expect(procurar(materiais, 'cortica').map((m) => m.id)).toEqual(['cortica'])
    expect(procurar(materiais, 'BETAO armado').map((m) => m.id)).toEqual(['betao-armado'])
    expect(procurar(materiais, 'zzz')).toEqual([])
  })
})

describe('tramas', () => {
  it('nunca saem do contorno, mesmo em forma de L', () => {
    for (const nome of tramas) for (const eixo of [0, 90]) {
      const t = gerarTrama(nome, emL, 10, eixo)
      for (const [x1, y1, x2, y2] of t.segmentos) for (const k of [0.001, 0.25, 0.5, 0.75, 0.999])
        expect(dentro(emL, { x: x1 + (x2 - x1) * k, y: y1 + (y2 - y1) * k }), `${nome} ${eixo}`).toBe(true)
      t.pontos.forEach((p) => expect(dentro(emL, p)).toBe(true))
    }
  })
  it('todas as tramas não vazias desenham alguma coisa', () => {
    for (const nome of tramas) if (nome !== 'vazio' && nome !== 'cheio') { const t = gerarTrama(nome, ret(0, 0, 300, 300), 10); expect(t.segmentos.length + t.pontos.length, nome).toBeGreaterThan(3) }
  })
  it('são contínuas entre peças vizinhas', () => {
    const c = (s: number[]) => Math.round((s[1] - s[0]) * 100) / 100 + 0
    const a = new Set(gerarTrama('diagonal', ret(0, 0, 80, 200), 10).segmentos.map(c)), b = new Set(gerarTrama('diagonal', ret(0, 200, 80, 200), 10).segmentos.map(c))
    // As retas que atravessam a junta existem dos dois lados
    const comuns = [...a].filter((v) => v > 125 && v < 195); expect(comuns.length).toBeGreaterThan(1); comuns.forEach((v) => expect(b.has(v)).toBe(true))
  })
  it('espaçam-se em mm de papel e limitam os pontos', () => {
    const n = (e: number) => gerarTrama('diagonal', ret(0, 0, 1000, 1000), e).segmentos.length
    expect(n(5) / n(10)).toBeCloseTo(2, 1)
    expect(gerarTrama('pontos-finos', ret(0, 0, 20000, 5000), 5).pontos.length).toBeLessThan(13000)
  })
})
