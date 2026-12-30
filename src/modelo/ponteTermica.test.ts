import { describe, expect, it } from 'vitest'
import { criarEstado } from '../estado/editor'
import { t } from '../textos'
import { formasDesenho, type Forma } from './desenho'
import { A4 } from './folha'
import { comporComparacao, dizerZona, ladosDaPonte } from './folhaComparacao'
import { larguraHelvetica } from './letras'
import { modelos } from './modelos'
import { ePonte, formasPonte, lerMarca, lerPonte } from './ponteTermica'
import type { Documento, Ponto } from './tipos'
import { dentro } from './tramas'

const pontes = modelos.filter((m) => m.ponte), criar = (id: string, v = {}) => modelos.find((m) => m.id === id)!.criar(v, t)
const arrastar = (d: Documento, dx: number, dy: number): Documento => ({ ...d, objetos: d.objetos.map((o) => (o.tipo === 'elemento' || o.tipo === 'retangulo' ? { ...o, x: o.x + dx, y: o.y + dy } : o.tipo === 'polilinha' ? { ...o, pontos: o.pontos.map((p) => ({ x: p.x + dx, y: p.y + dy })) } : o)) })
type Caixa = [x1: number, y1: number, x2: number, y2: number]
const caixaTexto = (f: Extract<Forma, { t: 'texto' }>): Caixa => { const l = larguraHelvetica(f.texto, f.tamanho, f.negrito), x = f.ancora === 'meio' ? f.x - l / 2 : f.x; return [x, f.y - f.tamanho * 0.2, x + l, f.y + f.tamanho * 0.75] }
/** Pontos ao longo das setas e da zona, e as pontas. */
const passos = (f: Forma[]): Ponto[] => f.flatMap((q) => (q.t === 'area' ? q.poligono : q.t === 'tracos' ? q.segmentos.flatMap(([a, b, c, d]) => Array.from({ length: 60 }, (_, i) => ({ x: a + ((c - a) * i) / 59, y: b + ((d - b) * i) / 59 }))) : []))

describe('ponte térmica', () => {
  it('todos os modelos com o interior e o exterior no desenho têm marca, menos a parede corrente e os que ficam só de um lado', () => {
    const r = modelos.filter((m) => !lerMarca(m.criar({}, t), t)).map((m) => m.id)
    expect(r.filter((id) => !/^(escada|corrimao|guarda|banho)/.test(id))).toEqual(['paredeNaoUtil'])
    for (const m of modelos) { const p = lerMarca(m.criar({}, t), t); if (p) { expect(p.porque, m.id).toBeTruthy(); expect(p.corrige).toBeTruthy(); expect(p.corrente.U, m.id).toBeGreaterThan(0.1); expect(p.corrente.U, m.id).toBeLessThan(0.6) } }
  })
  it('há correção com medidas e ligação à ficha para os seis modelos, e só para eles', () => {
    for (const m of modelos) expect(!!lerPonte(m.criar({}, t), t), m.id).toBe(!!m.ponte)
    for (const m of pontes) { const p = lerPonte(m.criar({}, t), t)!; expect(t.ponte.lista[p.id].porque).toBeTruthy(); expect(p.catalogo).toMatch(/^https:\/\/www\.itecons\.uc\.pt\/.*id=\d+$/); expect(p.corrente.U).toBeCloseTo(0.42, 2) }
    expect(ePonte(undefined)).toBe(false)
  })
  it('U da zona do betão, igual às contas à mão', () => {
    for (const id of ['pilar', 'viga']) expect([0, 30, 80].map((v) => Number(lerPonte(criar(id, { isolamentoBetao: v }), t)!.local!.U!.toFixed(2)))).toEqual([3.32, 0.91, 0.49])
    for (const id of ['varanda', 'pavimento', 'platibanda']) expect(lerPonte(criar(id), t)!.local).toBeUndefined()
  })
  it('na caixa de estore conta o MDF, e sem o valor diz o que falta', () => {
    for (const v of [0, 30]) {
      const d = criar('estore', { isolamentoCaixa: v }), l = lerPonte(d, t)!.local!; expect(l.faltam).toEqual([]); expect(l.U).toBeCloseTo(1 / (0.17 + 0.015 / 0.18 + v / 1000 / 0.037), 6)
      // Com um material sem λ no lugar do MDF
      const e = { ...d, objetos: d.objetos.map((o) => ('materialId' in o && o.materialId === 'mdf' ? { ...o, materialId: 'banda-resiliente' } : o)) }
      expect(lerPonte(e, t)!.local).toMatchObject({ U: null, faltam: ['Banda resiliente'] }); expect(dizerZona(lerPonte(e, t)!, t)).toContain('por preencher (Banda resiliente)')
    }
  })
  it('a marca segue o desenho arrastado e o valor intermédio não conta como corrigido', () => {
    const d = criar('platibanda', { isolamentoPlatibanda: 50 }), a = lerPonte(d, t)!, b = lerPonte(arrastar(d, 300, -70), t)!
    expect(b.zona).toEqual(a.zona.map((p) => ({ x: p.x + 300, y: p.y - 70 }))); expect(b.corrente).toEqual(a.corrente); expect(a.corrigida).toBe(true)
    expect(lerPonte(criar('viga', { isolamentoBetao: 45 }), t)).toMatchObject({ corrigida: false, opcoes: [0, 30, 45, 80] })
  })
  it('as setas e a zona não tapam textos nem etiquetas, no ecrã e na folha', () => {
    const r: string[] = []
    for (const m of modelos) for (const { id, opcoes } of m.parametros) for (const v of opcoes) {
      const d = m.criar({ [id]: v }, t), p = lerMarca(d, t), marca = p ? passos(formasPonte(p, d.escala)) : []
      for (const f of formasDesenho(d)) {
        if (f.t === 'texto' && !f.negrito) { const [x1, y1, x2, y2] = caixaTexto(f); if (marca.some((p) => p.x > x1 && p.x < x2 && p.y > y1 && p.y < y2)) r.push(`${m.id} ${v} «${f.texto}»`) }
        if (f.t === 'circulo' && f.fundo === '#ffffff' && marca.some((p) => Math.hypot(p.x - f.centro.x, p.y - f.centro.y) < f.raio)) r.push(`${m.id} ${v} etiqueta ${f.centro.x},${f.centro.y}`)
      }
    }
    expect(r).toEqual([])
  })
  it('a folha da comparação cabe em A4, sem textos sobrepostos', () => {
    for (const m of pontes) {
      const l = ladosDaPonte(m.criar({}, t), t)!, f = comporComparacao(l, t, new Date(2026, 11, 28)); expect(f, m.id).toMatchObject({ cabe: true, semLetra: [] }); expect(l.map((q) => q.ponte.corrigida)).toEqual([false, true])
      const caixas = f.formas.flatMap((q) => (q.t === 'texto' ? [{ c: caixaTexto(q), n: q.texto }] : [])), r: string[] = []
      caixas.forEach(({ c, n }, i) => {
        if (c[0] < 10 || c[1] < 10 || c[2] > A4.largura - 10 || c[3] > A4.altura - 10) r.push(`fora: ${n}`)
        for (const o of caixas.slice(i + 1)) if (c[0] < o.c[2] && o.c[0] < c[2] && c[1] < o.c[3] && o.c[1] < c[3]) r.push(`${n} / ${o.n}`)
      })
      const marca = passos(f.formas.filter((q) => q.cor === '#b5371f' || q.cor === '#1f6e4a'))
      for (const { c, n } of caixas) { if (marca.some((p) => p.x > c[0] && p.x < c[2] && p.y > c[1] && p.y < c[3])) r.push(`marca / ${n}`); for (const q of f.formas) if (q.t === 'area' && q.material && dentro(q.poligono, { x: (c[0] + c[2]) / 2, y: (c[1] + c[3]) / 2 })) r.push(`${n} / ${q.material}`) }
      expect(r, m.id).toEqual([])
    }
  })
  it('corrigir no painel é um só passo, guarda o que foi mexido e respeita layers bloqueados', () => {
    const e = criarEstado(), s = () => e.getState(); s().novoDetalhe(criar('pavimento')); const n = s().passado.length
    s().corrigirPonte(80); expect(lerPonte(s().doc, t)).toMatchObject({ valor: 80, corrigida: true }); expect(s().passado).toHaveLength(n + 1); expect(s().aviso).toBeNull()
    s().anular(); expect(lerPonte(s().doc, t)!.valor).toBe(0); s().alterarLayer('cotas', { bloqueado: true }); s().corrigirPonte(80); expect(lerPonte(s().doc, t)!.valor).toBe(0); expect(s().aviso).toBe(t.selecao.modelo.bloqueado)
    s().novoDetalhe(criar('parede')); const d = s().doc; s().corrigirPonte(80); expect(s().doc).toBe(d)
  })
})
