import { describe, expect, it } from 'vitest'
import { ADIABATICO, linhasDaMalha, resolver, SOLIDO, type Malha } from './calor2d'

const malha = (xs: number[], ys: number[], em: (x: number, y: number) => [tipo: number, lambda: number]): Malha => {
  const nx = xs.length - 1, ny = ys.length - 1, lambda = new Float64Array(nx * ny), tipo = new Int8Array(nx * ny)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) [tipo[j * nx + i], lambda[j * nx + i]] = em((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2)
  return { xs, ys, lambda, tipo }
}

describe('calor em 2D: EN ISO 10211:2017, anexo C', () => {
  it('caso 1: 28 temperaturas a menos de 0,1 °C', () => {
    // Meia coluna de 400 × 800 mm: 20 °C em cima, 0 °C à esquerda e em baixo, simetria à direita
    const m = malha(linhasDaMalha([-10, 0, 400], 5, [-10, 400], 5), linhasDaMalha([-10, 0, 800, 810], 5, [-10, 810], 5), (x, y) => (y > 800 ? [2, 1] : x < 0 || y < 0 ? [1, 1] : [SOLIDO, 1]))
    const c = resolver(m, { temperatura: (t) => (t === 2 ? 20 : 0), rs: () => 0 }), nx = m.xs.length - 1
    // Média das células à volta do ponto da grelha, que fica num canto delas ou no eixo de simetria
    const em = (x: number, y: number) => { const i = m.xs.findIndex((v) => Math.abs(v - x) < 0.01), j = m.ys.findIndex((v) => Math.abs(v - y) < 0.01), l = [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]].filter(([a]) => a < nx); return l.reduce((s, [a, b]) => s + c.T[b * nx + a], 0) / l.length }
    const norma = [[9.7, 13.4, 14.7, 15.1], [5.3, 8.6, 10.3, 10.8], [3.2, 5.6, 7, 7.5], [2, 3.6, 4.7, 5], [1.3, 2.3, 3, 3.2], [0.7, 1.4, 1.8, 1.9], [0.3, 0.6, 0.8, 0.9]]
    norma.forEach((l, j) => l.forEach((v, i) => expect(Math.abs(em((i + 1) * 100, 700 - j * 100) - v), `${i} ${j}`).toBeLessThan(0.1)))
  })
  it('caso 2: 9 temperaturas a menos de 0,1 °C e fluxo a menos de 0,1 W/m', () => {
    // Medidas de cima para baixo: betão 6, madeira 15 × 5 e isolamento, alumínio dobrado de 1,5
    const y = (v: number) => 47.5 - v, m = malha(linhasDaMalha([0, 1.5, 15, 500], 1, [0, 500], 1), linhasDaMalha([-1, 0, 1.5, 35, 36.5, 41.5, 47.5, 48.5], 0.5, [-1, 48.5], 0.5), (x, v) => {
      const d = y(v)
      return d < 0 ? [1, 1] : d > 47.5 ? [2, 1] : d < 6 ? [SOLIDO, 1.15] : d < 11 && x < 15 ? [SOLIDO, 0.12] : d > 46 || (d > 11 && d < 12.5 && x < 15) || (d > 11 && x < 1.5) ? [SOLIDO, 230] : [SOLIDO, 0.029]
    })
    const c = resolver(m, { temperatura: (t) => (t === 2 ? 20 : 0), rs: (t) => (t === 2 ? 0.11 : 0.06) }), nx = m.xs.length - 1
    expect(c.fluxo.get(2)! + c.fluxo.get(1)!).toBeCloseTo(0, 6); expect(Math.abs(c.fluxo.get(2)! - 9.5)).toBeLessThan(0.1)
    const face = (t: number, x: number) => c.faces.filter((f) => f.tipo === t).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0].T
    // Numa junta, a temperatura vem dos fluxos dos dois lados dela
    const junta = (x: number, d: number) => { const i = Math.min(nx - 1, Math.max(0, m.xs.findIndex((v) => v > x) - 1)), j = m.ys.findIndex((v) => Math.abs(v - y(d)) < 0.01), a = (j - 1) * nx + i, b = j * nx + i, ga = m.lambda[a] / (m.ys[j] - m.ys[j - 1]), gb = m.lambda[b] / (m.ys[j + 1] - m.ys[j]); return (ga * c.T[a] + gb * c.T[b]) / (ga + gb) }
    const r = { A: face(1, 0), B: face(1, 500), C: junta(0.1, 6), D: (junta(14.9, 6) + junta(15.1, 6)) / 2, E: junta(499.9, 6), F: junta(0.1, 11), G: junta(14.9, 11), H: face(2, 0), I: face(2, 500) }
    for (const [k, v] of Object.entries({ A: 7.1, B: 0.8, C: 7.9, D: 6.3, E: 0.8, F: 16.4, G: 16.3, H: 16.8, I: 18.3 })) expect(Math.abs(r[k as keyof typeof r] - v), `${k} ${r[k as keyof typeof r]}`).toBeLessThan(0.1)
  })
  it('numa parede plana dá o U da conta camada a camada, e o corte não deixa passar calor', () => {
    const m = malha(linhasDaMalha([-10, 0, 80, 300, 310], 10, [-10, 310], 10), linhasDaMalha([0, 500, 520], 10, [0, 520], 10), (x, y) => (y > 500 ? [ADIABATICO, 1] : x < 0 ? [1, 1] : x > 300 ? [2, 1] : [SOLIDO, x < 80 ? 0.04 : 0.4]))
    const c = resolver(m, { temperatura: (t) => (t === 2 ? 1 : 0), rs: (t) => (t === 2 ? 0.13 : 0.04) }); expect(c.fluxo.get(2)).toBeCloseTo(0.5 / (0.17 + 2 + 0.55), 8)
  })
})
