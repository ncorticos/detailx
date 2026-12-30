import { describe, expect, it } from 'vitest'
import { t } from '../textos'
import { BOLOR } from '../editor/ContaPsi'
import { criarSituacao, ligacaoDe } from './catalogo'
import { mover } from './geometria'
import { modelos } from './modelos'
import { ambitoDe, psiDe, temPonte } from './ponteTermica'
import { calcularPsi } from './psi'
import type { Documento } from './tipos'

const criar = (id: string, v = {}) => modelos.find((m) => m.id === id)!.criar(v, t), conta = (d: Documento, passo?: number) => { const r = calcularPsi(d, ambitoDe(d, t)!, passo); if (!r.ok) throw new Error(`sem ψ: ${r.faltam}`); return r.valor }

describe('ψ de um detalhe', () => {
  it('todos os modelos com ponte térmica têm ψ, entre −0,1 e 2 W/(m·K), e uma malha com metade do passo dá quase o mesmo', () => {
    for (const m of modelos) {
      const d = m.criar({}, t)
      if (!temPonte(d)) { expect(psiDe(d, t), m.id).toBeNull(); continue }
      const a = conta(d, 16), b = conta(d); expect(b.psi, m.id).toBeGreaterThan(-0.1); expect(b.psi, m.id).toBeLessThan(2); expect(Math.abs(a.psi - b.psi), m.id).toBeLessThan(0.02 + 0.03 * b.psi)
      expect(b.fria.T, m.id).toBeGreaterThan(5); expect(b.fria.T).toBeLessThan(20); expect(b.isotermicas.length, m.id).toBeGreaterThan(5)
    }
  }, 60000)
  it('o U de cada elemento é o da conta camada a camada', () => {
    const { elementos } = conta(criar('parede')); expect(elementos).toHaveLength(2); for (const e of elementos) expect(e.U).toBeCloseTo(0.403, 3)
    expect(conta(criar('cobertura')).elementos.map((e) => Number(e.U.toFixed(3)))).toEqual([0.327, 0.403])
  })
  it('corrigir a ponte baixa o ψ e aquece a superfície', () => {
    for (const m of modelos.filter((x) => x.ponte)) { const { id, opcoes } = m.parametros[0], a = conta(m.criar({ [id]: 0 }, t)), b = conta(m.criar({ [id]: opcoes[opcoes.length - 1] }, t)); expect(b.psi, m.id).toBeLessThan(a.psi); expect(b.fria.T, m.id).toBeGreaterThan(a.fria.T) }
  }, 30000)
  it('arrastar o desenho não muda o ψ; mudar um material muda-o', () => {
    const d = criar('viga'), a = psiDe(d, t)!, b = psiDe({ ...d, objetos: d.objetos.map((o) => mover(o, 370, -120)) }, t)!, c = psiDe({ ...d, objetos: d.objetos.map((o) => ('materialId' in o && o.materialId === 'betao-armado' ? { ...o, materialId: 'tijolo-macico' } : o)) as Documento['objetos'] }, t)!
    if (!a.ok || !b.ok || !c.ok) throw new Error('sem ψ'); expect(b.valor.psi).toBeCloseTo(a.valor.psi, 3); expect(c.valor.psi).toBeLessThan(a.valor.psi)
  })
  it('sem λ num material diz qual, e nas camadas finas avisa que é aproximado', () => {
    const d = criar('viga'), r = psiDe({ ...d, objetos: d.objetos.map((o) => ('materialId' in o && o.materialId === 'betao-armado' ? { ...o, materialId: 'banda-resiliente' } : o)) as Documento['objetos'] }, t)!; expect(r).toEqual({ ok: false, faltam: ['Banda resiliente'] })
    expect(conta(criar('fundacao'))).toMatchObject({ aproximados: ['Cimento-cola'], notas: ['terreno'] })
  })
  it('se o desenho deixar de separar o interior do exterior, não inventa um valor', () => {
    const d = criar('parede'); expect(psiDe({ ...d, objetos: d.objetos.filter((o) => o.tipo !== 'elemento' || o.x > 100) }, t)).toMatchObject({ ok: false })
    expect(psiDe({ ...d, objetos: [] }, t)).toBeNull()
  })
  it('num pavimento por cima do exterior, o que passa por cima da parede de baixo não conta', () => {
    const l = ligacaoDe('recuado')!, [chao, parede] = conta(criarSituacao(l, { parede: 'exterior', pavimento: 'fora', isolamento: '80' }, t)).elementos; expect(chao.comprimento).toBeCloseTo(1.5, 1); expect(parede.comprimento).toBeGreaterThan(1.3)
  })
  it('a temperatura de bolor é a de 80% de humidade na superfície, com 20 °C e 50% no ar', () => {
    const psat = (T: number) => 610.5 * Math.exp((17.269 * T) / (237.3 + T)); expect((0.5 * psat(20)) / psat(BOLOR)).toBeCloseTo(0.8, 2)
  })
})
