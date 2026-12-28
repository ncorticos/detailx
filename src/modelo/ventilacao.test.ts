import { describe, expect, it } from 'vitest'
import { t } from '../textos'
import { calcularBalancoAnual } from './balancoAnual'
import { calcularCondensacao } from './condensacao'
import { documentoVazio } from './exemplo'
import { escreverProjeto, lerProjeto } from './ficheiro'
import { modelos } from './modelos'
import { parede } from './modelos/pecasModelo'
import { projetoDe } from './projeto'
import { relatorioCondensacao } from './relatorioCondensacao'
import { relatorioTermico } from './relatorioTermico'
import { calcularSom } from './som'
import { calcularTermica } from './termica'
import type { Documento, LinhaCalculo, Ventilacao } from './tipos'

const doc = (fora: [string, number][], caixa: number): Documento => { const e = fora.reduce((s, c) => s + c[1], 0); return { ...documentoVazio('x'), objetos: [parede('Fora', -e - caixa, 0, 500, fora), parede('Dentro', 0, 0, 500, [['la-mineral', 80], ['tijolo', 220], ['reboco', 15]])] } }
const linha = (ventilacao?: Ventilacao, extra: Partial<LinhaCalculo> = {}): LinhaCalculo => ({ id: 'l', a: { x: -500, y: 100 }, b: { x: 400, y: 100 }, ...(ventilacao ? { ventilacao } : {}), ...extra })
const dentro = 0.08 / 0.045 + 0.52 + 0.015 / 1.3, pedra: [string, number][] = [['pedra-natural', 30]]

describe('caixa de ar ventilada, pelo Manual SCE, p. 48 a 52', () => {
  it('muito ventilada: só conta o que está para dentro, com Rsi nas duas faces', () => {
    const r = calcularTermica(doc(pedra, 40), linha('forte'))!
    expect(r.total).toBeCloseTo(0.13 + dentro + 0.13, 6); expect([r.primeira, r.rse]).toEqual([2, 0.13]); expect(r.faltam).toEqual([]); expect(r.camadas.map((c) => !!c.fora)).toEqual([true, true, false, false, false])
  })
  it('pouco ventilada: metade da tabela 24, ou 0,15 se o que está para fora resistir mais do que isso', () => {
    expect(calcularTermica(doc(pedra, 50), linha('fraca'))!.total).toBeCloseTo(0.04 + 0.03 / 3.5 + 0.09 + dentro + 0.13, 6)
    expect(calcularTermica(doc([['tijolo', 110]], 50), linha('fraca'))!.total).toBeCloseTo(0.04 + 0.27 + 0.15 + dentro + 0.13, 6)
  })
  it('sem escolha conta como não ventilada', () => { const r = calcularTermica(doc(pedra, 50), linha())!; expect(r.total).toBeCloseTo(0.04 + 0.03 / 3.5 + 0.18 + dentro + 0.13, 6); expect(r.caixa).toEqual({ ventilacao: null }) })
  it('não se aplica entre espaços interiores nem sem caixa de ar', () => {
    expect(calcularTermica(doc(pedra, 50), linha('forte', { entreEspacos: true }))!).toMatchObject({ caixa: null, primeira: 0 })
    expect(calcularTermica(doc(pedra, 50), linha('forte', { a: { x: -1, y: 100 } }))!).toMatchObject({ caixa: null, primeira: 0, rse: 0.04 })
  })
  it('um material por preencher fora da caixa muito ventilada não falta à conta', () => { const d = doc([['geotextil', 30], ['cimento-cola', 5]], 50); expect(calcularTermica(d, linha('forte'))!.faltam).toEqual([]); expect(calcularTermica(d, linha())!.faltam).toHaveLength(1) })
  it('o relatório mostra o que não conta, com os mesmos números do desenho', () => {
    const r = relatorioTermico(calcularTermica(doc(pedra, 40), linha('forte'))!, t)
    expect(r.resultado).toBe('U = 0,39 W/(m²·K)'); expect(r.linhas.filter((l) => l.fonte === t.relatorios.foraDaCaixa)).toHaveLength(2); expect(JSON.stringify(r)).not.toContain(t.materiais.porPreencher)
  })
  it('Glaser e balanço anual começam depois da caixa de ar', () => {
    const l = linha('forte', { vapor: { local: 'braganca', uso: 55 } }), q = calcularTermica(doc(pedra, 40), l)!, c = calcularCondensacao(q, l)
    expect([c.estado, c.primeira, c.camadas.length]).toEqual(['feito', 2, 3]); expect(JSON.stringify(relatorioCondensacao(c, t))).toContain(t.relatorios.condensacao.caixaForte)
    expect(() => calcularBalancoAnual(q, l, c)).not.toThrow()
  })
  it('no som a pedra e a caixa de ar continuam à vista', () => expect(calcularSom(doc(pedra, 40), linha('forte'))!.camadas).toHaveLength(5))
  it('guarda-se no ficheiro e recusa valores estranhos', () => {
    const d = modelos.find((m) => m.id === 'ventilada')!.criar({}, t); expect(d.linhas![0].ventilacao).toBe('forte')
    const s = escreverProjeto(projetoDe(d)); expect(s).toMatch(/"ventilacao": ?"forte"/); expect(JSON.stringify(lerProjeto(s))).toContain('"ventilacao":"forte"')
    const mau = s.replace(/"ventilacao": ?"forte"/, '"ventilacao":"muita"'); let r: unknown; try { r = lerProjeto(mau) } catch (e) { r = null }
    expect(JSON.stringify(r)).not.toContain('"muita"')
  })
})
