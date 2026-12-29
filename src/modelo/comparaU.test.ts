import { describe, expect, it } from 'vitest'
import { comLocalDaObra, compararSolucoes } from './comparaU'
import { documentoVazio } from './exemplo'
import { parede } from './modelos/pecasModelo'
import { projetoDe } from './projeto'
import type { Legal, LinhaCalculo, Projeto } from './tipos'

const linha: LinhaCalculo = { id: 'l', a: { x: -50, y: 100 }, b: { x: 900, y: 100 } }, sintra = (altitude: number): Legal => ({ edificio: 'habitacao', altura: 'baixa', concelho: 'Sintra', altitude })
const obra = (...s: [isolante: number, legal?: Legal][]): Projeto => {
  const ps = s.map(([e, legal]) => projetoDe({ ...documentoVazio('x'), linhas: [{ ...linha, ...(legal ? { legal } : {}) }], objetos: [parede('P', 0, 0, 500, [['eps', e], ['tijolo', 220]])] }))
  return { ...ps[0], detalhes: ps.map((p, i) => ({ ...p.detalhes[0], id: `d${i}`, nome: `S${i}`, linhas: p.detalhes[0].linhas!.map((l) => ({ ...l, id: `l${i}` })) })) }
}
describe('soluções do projeto comparadas com o máximo', () => {
  it('a altitude muda o máximo e o resultado da mesma parede', () => {
    const em = (z: number) => compararSolucoes(obra([80, sintra(z)]))[0]
    expect(em(200).resumo).toEqual({ estado: 'cumpre', max: 0.5 }); expect(em(300).resumo!.max).toBe(0.4); expect(em(200).conta.U).toBeCloseTo(em(300).conta.U!, 9)
  })
  it('mais isolamento passa de acima a dentro do máximo, e o local vale para todas', () => {
    const r = compararSolucoes(obra([20, sintra(300)], [120])); expect(r.map((s) => [s.nome.includes('S'), s.resumo!.max, s.resumo!.estado])).toEqual([[true, 0.4, 'naoCumpre'], [true, 0.4, 'cumpre']])
    expect(r[1].conta.lugar).toMatchObject({ concelho: 'Sintra', altitude: 300 })
  })
  it('o local próprio de uma linha ganha ao da obra', () => { const p = obra([80, sintra(300)], [80, sintra(100)]); expect(comLocalDaObra(p, p.detalhes[1].linhas![0]).legal!.altitude).toBe(100) })
  it('sem altitude não há máximo; sem linhas não há soluções', () => {
    expect(compararSolucoes(obra([80, { edificio: 'habitacao', altura: 'baixa', concelho: 'Sintra' }]))[0].resumo).toBeNull(); expect(compararSolucoes(projetoDe(documentoVazio('x')))).toEqual([])
  })
})
