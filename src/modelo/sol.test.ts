import { describe, expect, it } from 'vitest'
import { t } from '../textos'
import { compararSolucoes } from './comparaU'
import { NUTS } from './concelhos'
import { caixaFormas } from './desenho'
import { formasSombra, PAREDE_EXEMPLO } from './desenhoJanela'
import { documentoVazio } from './exemplo'
import { escreverProjeto, lerProjeto } from './ficheiro'
import { comporRelatorios } from './folhaRelatorios'
import { calcularJanela, JANELA_INICIAL, opcoesProtecao } from './janela'
import { projetoDe } from './projeto'
import { relatorioJanela } from './relatorioJanela'
import { avisosSol, parcelasSol, relatorioSol } from './relatorioSol'
import type { EscolhaJanela, Legal, Projeto } from './tipos'

const lisboa: Legal = { edificio: 'habitacao', altura: 'baixa', concelho: 'Lisboa', altitude: 64 }, em = (concelho: string, altitude: number): Legal => ({ ...lisboa, concelho, altitude })
const BASE: EscolhaJanela = { ...JANELA_INICIAL, vidro: 'duplo', caixilho: 'pvc3', virada: 'S', recuo: 100, base: 16, vaos: 1.7 }
const conta = (m: Partial<EscolhaJanela> = {}, legal = lisboa) => calcularJanela({ ...BASE, ...m }, { legal }), sol = (m: Partial<EscolhaJanela> = {}, legal = lisboa) => conta(m, legal).sol
const cortina = { dentro: { tipo: 'cortinaTransparente' } } as const, persiana = { fora: { tipo: 'persianaPlastica' } } as const

describe('zona de verão', () => {
  it.each([['Lisboa', 64, 3, 22.15], ['Braga', 193, 2, 20.634], ['Bragança', 676, 2, 21.528], ['Ponta Delgada', 21, 2, 21.234], ['Porto', 94, 2, 20.9], ['Évora', 309, 3, 24.3], ['Guarda', 1056, 1, 20.005]] as const)('%s a %d m', (c, z, zona, temp) => { const v = sol({}, em(c, z)).verao!; expect(v.t).toBeCloseTo(temp, 3); expect(v.zona).toBe(c === 'Guarda' ? 2 : zona) })
  it('todas as regiões têm valores do verão', () => { for (const n of Object.values(NUTS)) { expect(n.verao[0]).toBeGreaterThan(20); expect(n.verao[0]).toBeLessThan(26); expect(n.verao[1]).toBeLessThanOrEqual(0) } })
})
// Resultados conferidos com uma conta independente, em Python
describe('sol no verão em Lisboa', () => {
  it('sem proteção, o vidro duplo a sul passa o máximo', () => { const s = sol(); expect(s.valor).toBeCloseTo(0.6625, 3); expect([s.max, s.estado, s.isenta]).toEqual([0.5, 'naoCumpre', null]) })
  it('a cortina por dentro chega; a persiana por fora tapa quase tudo', () => {
    const a = conta({ protecoes: cortina }); expect(a.sol.gtot).toBeCloseTo(0.4056, 4); expect(a.sol.valor).toBeCloseTo(0.3445, 3); expect(a.U).toBeCloseTo(2.502, 3); expect(a.sol.estado).toBe('cumpre')
    const b = conta({ protecoes: persiana }); expect(b.sol.gtot).toBeCloseTo(0.04, 9); expect(b.sol.valor).toBeCloseTo(0.034, 3); expect(b.U).toBeCloseTo(2.33, 3); expect(b.sol.gv).toBeCloseTo(0.258, 3)
  })
  it('conta de fora para dentro até à primeira opaca', () => {
    expect(sol({ protecoes: { fora: { tipo: 'lonaMuito', cor: 'media' }, dentro: { tipo: 'cortinaOpaca' } } }).gtot).toBeCloseTo((0.78 * 0.18 * 0.37) / 0.75 ** 2, 9)
    expect(sol({ protecoes: { ...persiana, ...cortina } }).gtot).toBeCloseTo(0.04, 9)
  })
  it('as fixas contam sempre, no inverno também', () => {
    const c = conta({ virada: 'SO', protecoes: { fora: { tipo: 'venezianoMetal', fixa: true }, ...cortina } }), s = c.sol
    expect(s.gtot).toBeCloseTo(0.0487, 4); expect(s.gi).toBeCloseTo(0.0936, 4); expect(s.gv).toBeCloseTo(0.0622, 4); expect(c.noite!.tipo).toBe('cortinaTransparente'); expect(sol({ protecoes: { fora: { tipo: 'portadaFixa' } } }).protecoes[0].fixa).toBe(true)
  })
  it('palas: pelos ângulos, com valores entre os da tabela', () => {
    const c = sol({ virada: 'E', pala: 1200, acima: 200, esquerda: 600 }), s = c.sombra!; expect(s.cima).toBeCloseTo(55.3, 1); expect(s.total.verao).toBeCloseTo(0.5446, 3); expect(c.inverno).toBeCloseTo(0.4519, 3)
    const a = sol({ virada: 'SE', esquerda: 700 }).sombra!, b = sol({ virada: 'SO', direita: 700 }).sombra!; expect(a.total.verao).toBeCloseTo(b.total.verao, 9)
  })
  it('vidro recuado sem palas não passa de 0,90; à face não há sombra', () => { expect(sol({ virada: 'E', recuo: 10 }).sombra!.total.verao).toBe(0.9); expect(sol({ recuo: undefined }).sombra!.total.verao).toBe(1) })
  it('a Madeira tem a sua tabela', () => { const p = { pala: 5000, recuo: 0 }; expect(sol(p, em('Funchal', 58)).sombra!.fo.verao).toBe(0.6); expect(sol(p).sombra!.fo.verao).toBe(0.52) })
  it('muito vidro baixa o máximo, e inércia fraca também', () => { const s = sol({ vaos: 6 }); expect(s.max).toBeCloseTo(0.2, 9); expect(sol({ fraca: true }).max).toBe(0.1); expect(sol({ base: 40, vaos: 2 }).isenta).toBe('pouco') })
  it('o quadrante norte está isento, e em serviços conta a fachada', () => {
    expect(sol({ virada: 'NO' })).toMatchObject({ isenta: 'norte', estado: 'cumpre' })
    const s = sol({ base: 20, vaos: 12, fraca: true }, { ...lisboa, edificio: 'servicos' }); expect(s.max).toBeCloseTo(0.25, 9); expect(sol({ base: 100, vaos: 2 }, { ...lisboa, edificio: 'servicos' }).isenta).toBeNull()
  })
  it('na cobertura não há palas nem isenção a norte', () => { const s = sol({ horizontal: true, virada: 'N', protecoes: cortina }); expect(s.sombra).toBeNull(); expect(s.valor).toBeCloseTo(0.4056, 4); expect(s.gv).toBeCloseTo(0.9 * 0.4056 + 0.1 * 0.9 * 0.78, 4); expect(s.isenta).toBeNull() })
})
describe('dados em falta e fichas', () => {
  it('sem orientação não conclui nada', () => { const s = sol({ virada: undefined }); expect([s.valor, s.gv, s.inverno, s.estado]).toEqual([null, null, null, 'porConfirmar']); expect(s.faltam).toEqual(['virada']) })
  it('sem as áreas, o que passa fica por confirmar e o que não passa já não cumpre', () => { const a = { base: undefined, vaos: undefined }; expect(sol({ ...a, protecoes: cortina }).estado).toBe('porConfirmar'); expect(sol(a).estado).toBe('naoCumpre'); expect(sol({ ...a, virada: 'N' }).faltam).toEqual([]) })
  it('o g da ficha só conta com fonte e ganha ao do Manual', () => { expect(sol({ vidro: 'ficha', g: { valor: 0.5 } }).faltam).toEqual(['g']); expect(sol({ g: { valor: 0.5, fonte: 'Ficha' } }).g).toBe(0.5); expect(sol({ g: { valor: 0.5 } }).valor).toBeNull() })
  it('o gtot do fabricante substitui a tabela', () => {
    const m = { protecoes: { fora: { tipo: 'venezianoMetal' } } } as const, s = sol({ ...m, gtot: { valor: 0.12, fonte: 'Ficha' } }); expect([s.gtot, s.daFicha]).toEqual([0.12, true]); expect(sol({ ...m, gtot: { valor: 0.12 } })).toMatchObject({ valor: null, faltam: ['gtot'] })
    expect(sol({ gtot: { valor: 0.12, fonte: 'Ficha' } }).gtot).toBeCloseTo(0.78, 9)
  })
  it('num vidro simples a proteção entre vidros não conta', () => { expect(sol({ vidro: 'simples', protecoes: { entre: { tipo: 'veneziano' } } }).protecoes).toEqual([]); expect(sol({ vidro: 'simples', virada: 'O', protecoes: { fora: { tipo: 'persianaMadeira' } } }).gv).toBeCloseTo(0.3468, 4) })
})
const obra = (janela: unknown): Projeto => { const p = projetoDe(documentoVazio('x')); return { ...p, detalhes: p.detalhes.map((d) => ({ ...d, janela: janela as EscolhaJanela })) } }
describe('ficheiros, lista e relatório', () => {
  it.each([['plastico', persiana], ['cortina', cortina], ['portada', { fora: { tipo: 'portadaOpaca' } }], ['veneziano', { fora: { tipo: 'venezianoMetal' } }]])('abre um ficheiro antigo com a proteção «%s»', (protecao, protecoes) => {
    const r = lerProjeto(escreverProjeto(obra({ ...BASE, protecao }))), j = 'projeto' in r ? r.projeto.detalhes[0].janela! : null; expect(j!.protecoes).toEqual(protecoes); expect(j).not.toHaveProperty('protecao')
  })
  it('a lista das soluções traz o sol', () => { const [s] = compararSolucoes(obra({ ...BASE, legal: lisboa })); expect(s.janela!.sol.estado).toBe('naoCumpre') })
  it('marca a proteção escolhida nas opções', () => { const o = opcoesProtecao(conta({ protecoes: cortina }), { legal: lisboa }); expect(o.findIndex((q) => q.atual)).toBe(1); expect(o.map((q) => q.conta.sol.estado)).toEqual(['naoCumpre', 'cumpre', 'cumpre', 'cumpre', 'cumpre', 'cumpre', 'cumpre']) })
  const casos: Partial<EscolhaJanela>[] = [{}, { protecoes: { fora: { tipo: 'lonaMuito' }, entre: { tipo: 'veneziano' }, dentro: { tipo: 'cortinaOpaca', cor: 'escura' } }, pala: 1200, acima: 200, esquerda: 600, direita: 900, vaos: 6 }, { virada: 'SO', protecoes: { fora: { tipo: 'venezianoMetal' }, dentro: { tipo: 'cortinaTransparente', cor: 'escura', fixa: true } }, pala: 1200, acima: 200, esquerda: 600, legal: em('Bragança', 676) }, { virada: 'N' }, { horizontal: true }, { modo: 'ficha', Uw: { valor: 1.4, fonte: 'Ficha' }, base: undefined }]
  it('os dois relatórios cabem numa folha cada, com fontes e sem letras em falta', () => {
    for (const m of casos) { const c = conta(m), rs = [relatorioJanela(c, t), relatorioSol(c, null, t)!]; for (const rel of rs) { const f = comporRelatorios(documentoVazio('x'), null, [rel], t, new Date(2026, 11, 30)); expect([rel.titulo, f.paginas.length, f.semLetra]).toEqual([rel.titulo, 1, []]) }; expect(rs[1].linhas.every((l) => l.ligacao)).toBe(true) }
    expect(relatorioSol(conta({ virada: undefined }), null, t)).toBeNull(); expect(avisosSol(conta({ virada: undefined }), t)[0]).toMatch(/falta dizer para onde/); expect(parcelasSol(conta({ protecoes: cortina }), t).map((p) => p.valor)).toEqual(['0,78', '0,406', '0,85', '0,345', '0,50'])
  })
  it.each([[false, 100, 150], [true, 182, 72]])('o desenho cabe no quadro (ao lado: %s)', (aoLado, l, a) => {
    for (const m of [...casos, { largura: 6000, altura: 600, pala: 4000 }, { largura: 300, altura: 4000, vidros: 1, direita: 4000 }, { recuo: 600 }]) { const d = formasSombra({ ...BASE, ...m }, PAREDE_EXEMPLO, l, a, aoLado, t), q = caixaFormas(d.formas)!; expect(d.altura).toBeLessThanOrEqual(a + 2); expect([q.x1 >= -0.5, q.x2 <= l + 0.5, q.y1 >= -d.altura - 0.5, q.y2 <= 0.5]).toEqual([true, true, true, true]) }
  })
})
