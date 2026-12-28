import { describe, expect, it } from 'vitest'
import { t } from '../textos'
import { balancoDoAno, calcularBalancoAnual, dividir, excesso, mesesDe, percorrerMeses, temperaturaDentro, type Fatia, type MesClima } from './balancoAnual'
import { espessuraBarreira, porBarreira } from './barreiraVapor'
import { criarSituacao, desenhosDe, ligacoes } from './catalogo'
import { CLIMAS } from './clima'
import { calcularCondensacao, saturacao } from './condensacao'
import { caixaFormas } from './desenho'
import { documentoVazio } from './exemplo'
import { parede } from './modelos/pecasModelo'
import { ALTURA_BALANCO, relatorioBalanco } from './relatorioBalanco'
import { calcularTermica } from './termica'
import type { Uso } from './tipos'


const clima = (fora: number[], hFora: number[], dentro: number[], hDentro: number[]): MesClima[] => fora.map((t, mes) => ({ mes, fora: t, pressaoFora: (hFora[mes] / 100) * saturacao(t), dentro: dentro[mes], pressaoDentro: (hDentro[mes] / 100) * saturacao(dentro[mes]) }))
const f = (...l: [number, number][]): Fatia[] => l.map(([R, sd]) => ({ R, sd }))
const DENTRO = [20, 20, 20, 20, 22, 24, 24.5, 24.5, 22.5, 20, 20, 20], ALTA = [49, 50, 54, 59, 64, 68, 69, 69, 65, 60, 55, 51]
const FORA = [-1, 0, 4, 9, 14, 18, 19, 19, 15, 10, 5, 1], HFORA = [85, 84, 78, 72, 68, 69, 73, 75, 79, 83, 88, 88]
const alta = clima(FORA, HFORA, DENTRO, ALTA), normal = clima(FORA, HFORA, DENTRO, ALTA.map((h) => h - 10))
// Dados e resultados dos exemplos do anexo C e do anexo D da norma, em kg/m²
const COBERTURA = f([0.05, 5000], [3, 15], [0, 1000], [0.075, 0.12]), PAREDE = f([0.136, 0.84], [0.18, 0.01], [0, 0.2], [0.092, 1.1], [3.5, 0.2], [0, 50], [0.06, 0.15])
describe('exemplos da EN ISO 13788', () => {
  it('C.2: com uso normal condensa em novembro e seca no verão; com uso intenso não chega a secar', () => {
    const n = balancoDoAno(COBERTURA, normal, 0.04, 0.1), a = balancoDoAno(COBERTURA, alta, 0.04, 0.1)
    expect(n).toMatchObject({ estado: 'seca', secaEm: 6 }); expect(n.meses[0].mes).toBe(10); expect(n.molhados).toHaveLength(1); expect(n.molhados[0]).toMatchObject({ camadas: [0, 1], mesMaximo: 2 }); expect(Math.abs(n.molhados[0].maximo - 0.00055)).toBeLessThan(0.00003)
    expect(a.estado).toBe('acumula'); expect(a.meses[0].mes).toBe(9); expect(a.molhados[0].mesMaximo).toBe(3); expect(Math.abs(a.molhados[0].maximo - 0.00127)).toBeLessThan(0.00003); expect(Math.abs(a.molhados[0].resto - 0.0009)).toBeLessThan(0.00004)
  })
  it('C.4 e C.5: a cobertura ventilada e a parede de madeira não condensam', () => { expect(balancoDoAno(COBERTURA.slice(1), alta, 0.1, 0.1).estado).toBe('livre'); expect(balancoDoAno(PAREDE, alta, 0.04, 0.13)).toMatchObject({ estado: 'livre', molhados: [], secaEm: null }) })
  it('C.5: num clima quente com ar condicionado condensa no verão, do lado da barreira, até 3% da norma', () => {
    const b = balancoDoAno(PAREDE, clima([8, 8, 11, 15.5, 19.5, 21.5, 26, 27, 25, 20, 15.5, 10.5], [63, 63.4, 64.4, 69.2, 76.9, 84.1, 85.4, 82.8, 80.2, 70.5, 68.8, 66.4], Array(12).fill(20), Array(12).fill(40)), 0.04, 0.13)
    expect(b).toMatchObject({ estado: 'seca', secaEm: 10 }); expect(b.molhados).toMatchObject([{ camadas: [4, 5], mesMaximo: 8 }]); expect(b.molhados[0].maximo / 0.2311).toBeCloseTo(1, 1); [0.0941, 0.21, 0.2311, 0.061].forEach((k, i) => expect(Math.abs(b.meses[i].acumulado / k - 1)).toBeLessThan(0.03))
  })
  it('C.6: a camada com muita resistência divide-se e a água fica dentro dela', () => {
    const l = f([0.015, 0.096], [2.5, 2.75], [0.5, 0.02], [0.023, 0.1]), b = balancoDoAno(l, clima([-10, -8, -5, 0, 13, 18, 19, 19, 14, 7, 1, -4], [95, 94, 80, 82, 68, 69, 73, 75, 79, 83, 88, 95], DENTRO, ALTA), 0.04, 0.13)
    expect(dividir(l).map((p) => p.camada).join('')).toBe('01111111111223'); expect(b.estado).toBe('seca'); expect(b.molhados).toHaveLength(1); expect(b.molhados[0]).toMatchObject({ camadas: [1, 1], mesMaximo: 1 }); expect(Math.abs(b.molhados[0].maximo / 2 - 0.0306)).toBeLessThan(0.001)
  })
  it('D: 1 kg/m² no meio do isolamento de uma cobertura leva 83 meses a secar', () => {
    const l = f([0.008, 12], [2.5, 0.1], [2.5, 0.1], [0, 75], [0.146, 0.19], [0.16, 0.01], [0.06, 0.15]), r = percorrerMeses(l, Array.from({ length: 96 }, (_, i) => alta[(8 + i) % 12]), 0.04, 0.1, [0, 0, 1, 0, 0, 0, 0, 0])
    expect(r.findIndex((m) => m.acumulado === 0) + 1).toBe(83); expect(r[0].porPonto[2]).toBe(0); expect(r[1].variacao).toBeCloseTo(-0.00845, 4); expect(r[8].variacao).toBeCloseTo(-0.02254, 4)
  })
})

describe('condições e elementos', () => {
  it('meses 2 °C mais frios, cobertura outros 2, e o interior da norma', () => {
    const p = mesesDe('braganca', 55, false)!, c = mesesDe('braganca', 55, true)!, media = CLIMAS.find((k) => k.id === 'braganca')!.temperaturas
    p.forEach((m, i) => { expect(m.fora).toBeCloseTo(media[i] - 2, 9); expect(c[i].fora).toBeCloseTo(media[i] - 4, 9); expect(c[i].pressaoDentro).toBe(m.pressaoDentro); expect(m.pressaoDentro).toBeLessThanOrEqual(saturacao(m.dentro)) })
    expect([5, 10, 15, 20, 30].map(temperaturaDentro)).toEqual([20, 20, 22.5, 25, 25]); expect([-5, 0, 10, 20, 30].map((x) => excesso(55, x))).toEqual([810, 810, 455, 100, 100]); expect(excesso(70, 25)).toBe(200); expect(mesesDe('outro', 55, false)).toBeNull()
  })
  it('a conta não perde nem cria água e nunca dá valores negativos, em todos os climas e em todos os desenhos do catálogo', () => {
    const molhados: string[] = [], contagem = { livre: 0, seca: 0, acumula: 0 }
    for (const l of ligacoes) for (const { escolha } of desenhosDe(l)) for (const local of ['braganca', 'lisboa', 'guarda']) {
      const d = criarSituacao(l, escolha, t), li = { ...d.linhas![0], vapor: { local, uso: 55 as const } }, q = calcularTermica(d, li)!, b = calcularBalancoAnual(q, li, calcularCondensacao(q, li))
      expect(b.motivo, `${l.id} ${JSON.stringify(escolha)}`).toBeNull(); let ha = 0
      for (const m of b.balanco!.meses) { ha += m.variacao; expect(ha).toBeCloseTo(m.acumulado, 9); expect(m.porPonto.every((a) => a >= 0 && Number.isFinite(a))).toBe(true) }
      if (local !== 'braganca') continue
      contagem[b.balanco!.estado]++
      // A barreira que a app propõe em janeiro também tem de chegar para o ano
      if (!b.conta.risco.length || b.conta.barreiraMinima === null) continue
      const m = porBarreira(d, li, espessuraBarreira(b.conta.barreiraMinima, [])!)
      if (!m || !('doc' in m)) continue
      const q2 = calcularTermica(m.doc, li)!, b2 = calcularBalancoAnual(q2, li, calcularCondensacao(q2, li)).balanco!
      if (b2.estado !== 'livre') molhados.push(`${l.id} ${b2.estado} ${b2.molhados.map((k) => (k.maximo * 1000).toFixed(1))}`)
    }
    expect(contagem).toEqual({ livre: 238, seca: 33, acumula: 0 }); expect(molhados).toEqual(['cunhal seca 4.4', 'divisoria seca 4.4', 'divisoria seca 4.4'])
  })
})

describe('texto do balanço', () => {
  const rel = (camadas: [string, number][], local = 'braganca', uso: Uso = 55) => { const l = { id: 'l', a: { x: -20, y: 100 }, b: { x: 900, y: 100 }, vapor: { local, uso } }, d = { ...documentoVazio('x'), objetos: [parede('P', 0, 0, 500, camadas)] }, c = calcularTermica(d, l)!, b = calcularBalancoAnual(c, l, calcularCondensacao(c, l)); return { b, r: relatorioBalanco(b, 182, t) } }
  it('sem água não há gráfico; com água diz onde, quanto e quando seca', () => {
    const { r: seco } = rel([['reboco-armado', 8], ['cortica', 60], ['tijolo', 150], ['reboco', 15]]); expect(seco.resultado).toBe('Não condensa em nenhum mês'); expect(seco.diagrama).toBeUndefined(); expect(seco.linhas).toHaveLength(12)
    const { b, r } = rel([['reboco', 15], ['tijolo', 150], ['cortica', 60], ['reboco', 15]]); expect(r.resultado).toMatch(/^Condensa, mas está seco no fim de /); expect(r.avisos[0]).toMatch(/^Entre .* \(2\) e .* \(3\): até [\d,]+ g\/m², em [a-zç]+\.$/); expect(r.linhas[0].nome).toBe(t.relatorios.balanco.meses[b.balanco!.meses[0].mes])
    const q = caixaFormas(r.diagrama!.formas)!; expect(q.x1).toBeGreaterThanOrEqual(0); expect(q.x2).toBeLessThanOrEqual(182); expect(q.y1).toBeGreaterThanOrEqual(-ALTURA_BALANCO); expect(q.y2).toBeLessThanOrEqual(0.5); expect(JSON.stringify(r)).not.toMatch(/NaN|undefined|Infinity/)
  })
  it('sem os 12 meses, sem valores ou com terreno diz porquê', () => { for (const [l, local, s] of [[[['cortica', 60]], 'outro', '12 meses'], [[['pedra', 300]], 'lisboa', 'Faltam valores'], [[['terreno', 300], ['betao-armado', 200]], 'lisboa', 'terreno']] as [[string, number][], string, string][]) { const { r } = rel(l, local); expect(r.resultado).toBe('Balanço por fazer'); expect(r.avisos).toHaveLength(1); expect(r.avisos[0]).toContain(s); expect(r.linhas).toEqual([]) } })
})
