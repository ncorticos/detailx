import { describe, expect, it } from 'vitest'
import { t } from '../../textos'
import { lerProjeto, escreverProjeto } from '../ficheiro'
import { pecaEm } from '../pecas'
import { projetoDe } from '../projeto'
import { calcularTermica } from '../termica'
import type { Documento, Objeto, Polilinha } from '../tipos'
import { modelos, type Medidas } from '.'
import { lerAtual, remodelar } from './remodelar'

const criar = (id: string, v: Medidas = {}) => modelos.find((m) => m.id === id)!.criar(v, t)
const em = (d: Documento, x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId
const U = (d: Documento, i: number) => calcularTermica(d, d.linhas![i])!.U!

describe('pontes térmicas', () => {
  it('são seis, e abrem sem correção', () => {
    const l = modelos.filter((m) => m.ponte); expect(l.map((m) => m.id)).toEqual(['pilar', 'viga', 'varanda', 'pavimento', 'platibanda', 'estore'])
    for (const m of l) expect(m.parametros.map((p) => p.inicial)).toEqual(m.id === 'estore' ? [0, 2500] : [0])
  })
  it('U da parede e da zona do betão, com contas à mão', () => {
    for (const id of ['pilar', 'viga']) for (const [g, u] of [[0, 3.32], [30, 0.91], [80, 0.49]]) { const d = criar(id, { isolamentoBetao: g }); expect(U(d, 0)).toBeCloseTo(0.42, 2); expect(U(d, 1), `${id} ${g}`).toBeCloseTo(u, 2) }
    for (const id of ['varanda', 'pavimento', 'platibanda', 'estore']) expect(U(criar(id), 0), id).toBeCloseTo(0.42, 2)
  })
  it('sem correção o betão chega onde devia estar o isolamento; com correção não', () => {
    for (const y of [-450, -100]) { expect(em(criar('viga'), -40, y)).toBe('betao-armado'); expect(em(criar('viga', { isolamentoBetao: 80 }), -40, y)).toBe('cortica'); expect(em(criar('viga', { isolamentoBetao: 30 }), -65, y)).toBe('xps') }
    const p = criar('pilar', { isolamentoBetao: 80 }); for (let y = -75; y < 890; y += 10) expect(em(p, -40, y)).toBe('cortica'); for (let x = -75; x < 890; x += 10) expect(em(p, x, -40)).toBe('cortica')
    expect(em(criar('varanda'), -40, -100)).toBe('betao-armado'); for (let y = -550; y < 370; y += 10) expect(em(criar('varanda', { corteTermico: 80 }), -40, y + 0.5)).toBe('cortica')
    const g = criar('pavimento', { isolamentoViga: 80 }); for (let y = -570; y < -205; y += 10) expect(em(g, 190, y)).toBe('cortica'); expect(em(criar('pavimento'), 190, -400)).toBeUndefined()
    const c = criar('platibanda', { isolamentoPlatibanda: 50 }); for (let y = 5; y < 545; y += 10) expect(em(c, 175, y)).toBe('xps'); for (let x = 5; x < 195; x += 10) expect(em(c, x, 525)).toBe('xps'); expect(em(c, -40, 525)).toBe('cortica')
    const e = criar('estore', { isolamentoCaixa: 30 }); expect(em(e, 135, -150)).toBe('xps'); expect(em(e, 60, -15)).toBe('xps'); expect(em(criar('estore'), 135, -150)).toBeUndefined()
  })
  it('pingadeira do capeamento a 20 mm das duas extremidades', () => {
    for (const g of [0, 50]) {
      const pedra = criar('platibanda', { isolamentoPlatibanda: g }).objetos.find((o): o is Polilinha => o.tipo === 'polilinha' && o.materialId === 'pedra-natural')!, xs = pedra.pontos.map((p) => p.x), y = pedra.pontos[0].y + 5
      for (const [x, s] of [[Math.min(...xs), 1], [Math.max(...xs), -1]]) expect([19, 21, 29, 31].map((k) => !!pecaEm([pedra], { x: x + s * k, y }))).toEqual([true, false, false, true])
    }
  })
  it('acrescentar e tirar a correção segue o desenho arrastado, o que foi apagado e as etiquetas', () => {
    const d = criar('viga'), longe = { ...d, objetos: d.objetos.flatMap((o): Objeto[] => (o.tipo === 'elemento' ? (o.nome === 'Teto' ? [] : [{ ...o, x: o.x + 500 }]) : o.tipo === 'retangulo' ? [{ ...o, x: o.x + 500 }] : [o])) }
    const r = remodelar(longe, { isolamentoBetao: 30 }, {}, t)!; expect(r).toMatchObject({ mexidas: 0, bloqueado: false }); expect(em(r.doc, 435, -400)).toBe('xps'); expect(r.doc.objetos.some((o) => o.tipo === 'elemento' && o.nome === 'Teto')).toBe(false)
    const xps = r.doc.objetos.find((o) => 'materialId' in o && o.materialId === 'xps')!; expect(r.doc.objetos.some((o) => o.tipo === 'etiqueta' && o.objetoId === xps.id)).toBe(true)
    expect(remodelar(r.doc, { isolamentoBetao: 0 }, {}, t)!.doc.objetos).toHaveLength(longe.objetos.length)
    const mexida = { ...r.doc, objetos: r.doc.objetos.map((o) => (o === xps ? { ...o, largura: 50 } as typeof o : o)) }, s = remodelar(mexida, { isolamentoBetao: 0 }, {}, t)!; expect(s.mexidas).toBe(1); expect(s.doc.objetos.some((o) => o.id === xps.id)).toBe(true)
    const preso = { ...d, layers: d.layers.map((l) => ({ ...l, bloqueado: true })) }; expect(remodelar(preso, { isolamentoBetao: 30 }, {}, t)!.bloqueado).toBe(true)
  })
  it('depois de guardar e abrir ainda se pode corrigir', () => {
    for (const m of modelos.filter((x) => x.ponte)) {
      const p = lerProjeto(escreverProjeto(projetoDe(m.criar({}, t)))); if (!('projeto' in p)) throw new Error(m.id)
      const { id } = m.parametros[0], max = m.parametros[0].opcoes.at(-1)!, d = { ...m.criar({}, t), ...p.projeto.detalhes[0] } as Documento
      expect(lerAtual(d, t)!.medidas).toMatchObject({ [id]: 0 }); expect(remodelar(d, { [id]: max }, {}, t)!.doc.objetos.length).toBeGreaterThan(d.objetos.length)
    }
  })
})
