import { describe, expect, it } from 'vitest'
import { t } from '../textos'
import { CLIMAS } from './clima'
import { calcularExigencias, zonaDe, type Exigencias } from './exigencias'
import { documentoVazio } from './exemplo'
import { escreverProjeto, lerProjeto } from './ficheiro'
import { comporRelatorios } from './folhaRelatorios'
import { ligacaoDe } from './fontes'
import { modelos } from './modelos'
import { parede } from './modelos/pecasModelo'
import { projetoDe } from './projeto'
import { relatorioExigencias } from './relatorioExigencias'
import { calcularTermica } from './termica'
import type { LinhaCalculo } from './tipos'

const doc = (isolante: number, fora = 'eps') => ({ ...documentoVazio('x'), objetos: [parede('P', 0, 0, 500, [[fora, isolante], ['tijolo', 220]])] })
const conta = (d = doc(80), extra: Partial<LinhaCalculo> = {}, m = {}): Exigencias => { const l: LinhaCalculo = { id: 'l', a: { x: -50, y: 100 }, b: { x: 900, y: 100 }, ...extra }; return calcularExigencias({ ...calcularTermica(d, l)!, ...m }, l) }
const vapor = (local: string) => ({ vapor: { local, uso: 55 as const } }), legal = (edificio: 'habitacao' | 'isolada' | 'servicos', altura: 'baixa' | 'media' | 'alta' = 'baixa', zona?: 1 | 2 | 3) => ({ legal: { edificio, altura, ...(zona ? { zona } : {}) } })
const us = (r: Exigencias) => r.lista.flatMap((e) => (e.tipo === 'U' ? [[e.caso, e.max, e.estado]] : [])), fogo = (r: Exigencias) => r.lista.flatMap((e) => (e.tipo === 'fogo' ? [[e.caso, e.classe]] : [])), som = (r: Exigencias) => r.lista.flatMap((e) => (e.tipo === 'som' ? [[e.caso, e.dB]] : []))

describe('exigências legais', () => {
  it('todos os locais têm zona, com contas feitas à parte', () => {
    for (const c of CLIMAS) expect(zonaDe(c.id), c.id).not.toBeNull()
    expect(zonaDe('lisboa')!.gd).toBeCloseTo(994.5, 1); expect(zonaDe('lisboa')!.zona).toBe(1)
    expect(zonaDe('guarda')!.gd).toBeCloseTo(2201, 0); expect(zonaDe('guarda')!.zona).toBe(3)
    expect(zonaDe('viseu')!.gd).toBeCloseTo(1648.8, 1); expect(zonaDe('viseu')!.zona).toBe(2); expect(zonaDe('outro')).toBeNull()
  })
  it('U máximo por zona, edifício e região', () => {
    expect(us(conta())[0].slice(0, 2)).toEqual(['exterior', 0.5]); expect(us(conta(doc(80), vapor('guarda')))[0][1]).toBe(0.35)
    expect(us(conta(doc(80), legal('servicos', 'baixa', 2)))[0][1]).toBe(0.6); expect(us(conta(doc(80), vapor('ponta-delgada'))).map((u) => u[1])).toEqual([1.75])
    expect(us(conta(doc(80), { entreEspacos: true })).map((u) => u.slice(0, 2))).toEqual([['espacoFrio', 0.5], ['espacoTemperado', 2]])
    expect(us(conta(doc(80), {}, { fluxo: 'ascendente' }))[0][1]).toBe(0.4)
  })
  it('compara o U como se escreve, com duas casas', () => {
    const estado = (U: number, m = {}) => us(conta(doc(80), {}, { U, faltam: [], ...m }))[0][2]
    expect([estado(0.504), estado(0.505001), estado(0.51)]).toEqual(['cumpre', 'naoCumpre', 'naoCumpre'])
    expect(estado(0.6, { faltam: [{}] })).toBe('porConfirmar'); expect(estado(0.4, { faltam: [{}] })).toBe('cumpre')
    expect(conta(doc(80), {}, { U: 0.9, faltam: [] }).comConforto).toBe(true); expect(conta(doc(80), {}, { U: 0.91, faltam: [] }).comConforto).toBe(false); expect(conta(doc(80), legal('servicos'), { U: 0.9, faltam: [] }).comConforto).toBe(false)
  })
  it('sem zona ou no terreno não compara', () => {
    const r = conta(doc(80), vapor('outro')); expect(us(r)).toEqual([]); expect(relatorioExigencias(r, t).avisos).toContain(t.relatorios.exigencias.semZona)
    expect(us(conta(doc(80), { ...vapor('outro'), ...legal('habitacao', 'baixa', 3) }))[0][1]).toBe(0.35)
    const s = conta(doc(80), {}, { terreno: true, U: null }); expect(s.lista).toEqual([]); expect(relatorioExigencias(s, t).avisos).toEqual([t.relatorios.exigencias.terreno])
  })
  it('fogo: classes por altura e tipo de fachada', () => {
    expect(fogo(conta(doc(80), legal('habitacao', 'alta')))).toEqual([['semAberturas', 'C-s3,d1'], ['comAberturas', 'B-s2,d0'], ['caixilharia', 'C-s3,d0'], ['etics', 'B-s2,d0'], ['eticsIsolante', 'B-s2,d0']])
    expect(fogo(conta(doc(80), legal('isolada')))[0]).toEqual(['moradia', 'E'])
    expect(fogo(conta(doc(80), legal('habitacao', 'media'), { caixa: { ventilacao: 'forte' } }))).toEqual([['suporte', 'B-s2,d0'], ['ventilada', 'B-s2,d0'], ['ventiladaIsolante', 'B-s2,d0']])
    expect(fogo(conta(doc(80), legal('habitacao', 'alta'), { fluxo: 'ascendente' }))).toEqual([['terraco', 'B-s1'], ['inclinada', 'C-s2,d0']]); expect(fogo(conta(doc(80), {}, { fluxo: 'descendente' }))).toEqual([])
  })
  it('som: fachadas, paredes e pavimentos entre espaços', () => {
    expect(som(conta())).toEqual([['fachadaMista', 33], ['fachadaSensivel', 28]]); expect(som(conta(doc(80), legal('servicos')))).toEqual([['fachadaEscritorio', 30], ['fachadaOutros', 25]])
    expect(som(conta(doc(80), { entreEspacos: true }, { fluxo: 'descendente' })).map((s) => s[1])).toEqual([50, 48, 58, 60, 50]); expect(som(conta(doc(80), { entreEspacos: true, ...legal('isolada') }))).toEqual([])
  })
  it('o relatório de todos os modelos cita fontes com ligação e cabe no PDF', () => {
    let n = 0
    for (const m of modelos) { const d = m.criar({}, t); for (const l of d.linhas ?? []) for (const extra of [{}, legal('servicos', 'alta', 3)]) {
      const c = calcularTermica(d, l)!, r = relatorioExigencias(calcularExigencias(c, { ...l, ...extra }), t); n++
      for (const x of r.linhas) { expect(x.ligacao, x.fonte).toBe(ligacaoDe(x.fonte)); expect(x.ligacao).toMatch(/^https/); expect(x.nome).toBeTruthy() }
      const f = comporRelatorios(d, c, [r], t, new Date(0)); expect(f.semLetra).toEqual([]); expect(f.paginas.length).toBeLessThanOrEqual(2)
    } }
    expect(n).toBeGreaterThan(20)
  })
  it('guarda-se no ficheiro e recusa valores estranhos', () => {
    const d = modelos.find((m) => m.id === 'ventilada')!.criar({}, t), com = { ...d, linhas: [{ ...d.linhas![0], ...legal('servicos', 'alta', 2) }] }, s = escreverProjeto(projetoDe(com))
    expect(JSON.stringify(lerProjeto(s))).toContain('"legal":{"edificio":"servicos","altura":"alta","zona":2}')
    const mau = s.replace(/"zona": ?2/, '"zona":7'); expect(mau).not.toBe(s); let r: unknown = null; try { r = lerProjeto(mau) } catch { /* recusou */ } expect(JSON.stringify(r)).not.toContain('"zona":7')
  })
})
