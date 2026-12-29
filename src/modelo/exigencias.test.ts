import { describe, expect, it } from 'vitest'
import { t } from '../textos'
import { CLIMAS } from './clima'
import { CONCELHOS, NUTS, nutsDe } from './concelhos'
import { calcularExigencias, lugarDe, zonaDe, type Exigencias } from './exigencias'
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
    const z = (local: string, l = {}) => zonaDe(lugarDe(local, l))
    for (const c of CLIMAS) expect(z(c.id), c.id).not.toBeNull()
    expect(z('lisboa')!.gd).toBeCloseTo(994.5, 1); expect(z('lisboa')!.zona).toBe(1); expect(z('guarda')!.gd).toBeCloseTo(2201, 0); expect(z('guarda')!.zona).toBe(3)
    expect(z('viseu')!.gd).toBeCloseTo(1648.8, 1); expect(z('viseu')!.zona).toBe(2); expect(z('outro')).toBeNull()
  })
  it('a zona vem da NUTS III do concelho e da altitude do edifício', () => {
    const z = (concelho: string, altitude?: number) => zonaDe(lugarDe('lisboa', { concelho, altitude }))
    // Sintra, Grande Lisboa: 1071 + 1700 × (z - 109) / 1000. Passa de 1300 acima de 243,7 m
    expect(z('Sintra', 200)!.gd).toBeCloseTo(1225.7, 6); expect(z('Sintra', 243)!.zona).toBe(1); expect(z('Sintra', 245)!.zona).toBe(2)
    // Seia, Serra da Estrela: 1851 + 1600 × (700 - 553) / 1000 = 2086,2. Montalegre, Alto Trás-os-Montes, a 966 m: 2415,4
    expect(z('Seia', 700)).toMatchObject({ zona: 3 }); expect(z('Seia', 700)!.gd).toBeCloseTo(2086.2, 6); expect(z('Montalegre', 966)!.gd).toBeCloseTo(2415.4, 6)
    expect(z('Sintra')).toBeNull(); expect(z('Lisboa')!.z).toBe(64); expect(zonaDe(lugarDe('outro', { concelho: 'Faro', altitude: 0 }))!.zona).toBe(1); expect(zonaDe(lugarDe('lisboa', { altitude: 300 }))!.zona).toBe(2)
  })
  it('308 concelhos em 30 regiões, sem repetir, com as cidades do clima', () => {
    expect(CONCELHOS).toHaveLength(308); expect(new Set(CONCELHOS).size).toBe(308); expect(Object.keys(NUTS)).toHaveLength(30); for (const c of CLIMAS) expect(CONCELHOS).toContain(c.nome)
    expect([nutsDe('Lagoa (Algarve)'), nutsDe('Lagoa (Açores)'), nutsDe('Calheta (Madeira)'), nutsDe('Figueira de Castelo Rodrigo'), nutsDe('Mafra')]).toEqual(['Algarve', 'RA dos Açores', 'RA da Madeira', 'Beira Interior Norte', 'Grande Lisboa'])
  })
  it('falta de altitude pede-a, e nos Açores vale a tabela 3', () => {
    const x = t.relatorios.exigencias, com = (l: object) => conta(doc(80), { legal: { edificio: 'habitacao', altura: 'baixa', ...l } }), av = (l: object) => relatorioExigencias(com(l), t).avisos
    expect(av({ concelho: 'Sintra' })).toContain(x.semAltitude); expect(us(com({ concelho: 'Sintra' }))).toEqual([]); expect(av({}).join()).toContain('cidade de Lisboa'); expect(av({ altitude: 80 }).join()).not.toContain('cidade de Lisboa')
    expect(us(com({ concelho: 'Horta', altitude: 40 }))[0][1]).toBe(1.75); expect(relatorioExigencias(com({ concelho: 'Sintra', altitude: 245 }), t).formula[0]).toContain('Sintra, NUTS III Grande Lisboa, 245 m')
  })
  it('concelho e altitude guardam-se; valores estranhos recusam-se', () => {
    const l = { edificio: 'habitacao' as const, altura: 'baixa' as const, concelho: 'Sintra', altitude: 245 }, s = escreverProjeto(projetoDe({ ...doc(80), linhas: [{ id: 'l', a: { x: -50, y: 100 }, b: { x: 900, y: 100 }, legal: l }] })), r = lerProjeto(s)
    expect('projeto' in r && r.projeto.detalhes[0].linhas![0].legal).toEqual(l); expect(lerProjeto(s.replace('"Sintra"', '"Atlântida"'))).toHaveProperty('erro'); expect(lerProjeto(s.replace('"altitude": 245', '"altitude": 9000'))).toHaveProperty('erro')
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
