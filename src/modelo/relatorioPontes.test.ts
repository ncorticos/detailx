import { describe, expect, it } from 'vitest'
import { criarEstado } from '../estado/editor'
import { t } from '../textos'
import { escreverProjeto, lerProjeto } from './ficheiro'
import { comporRelatorios } from './folhaRelatorios'
import { modelos } from './modelos'
import { acrescentar, comVariante, documentoDe, projetoDe } from './projeto'
import { ligacoesDe, relatorioPontes } from './relatorioPontes'
import type { Projeto, Psi } from './tipos'

const criar = (id: string) => modelos.find((m) => m.id === id)!.criar({}, t)
const projeto = (...ids: string[]) => ids.slice(1).reduce((p, id) => acrescentar(p, criar(id)).projeto, projetoDe(criar(ids[0])))
const com = (p: Projeto, i: number, psi: Psi): Projeto => ({ ...p, detalhes: p.detalhes.map((d, k) => (k === i ? { ...d, psi } : d)) })
const ficha = { comprimento: 12, valor: 0.22, referencia: 'ficha de teste' }

describe('relatório das pontes térmicas', () => {
  it('conta os modelos de ponte térmica e deixa de fora os outros e as variantes', () => {
    const p = projeto('viga', 'paredeNaoUtil', 'varanda'); expect(ligacoesDe(p, t).map((l) => l.detalhe.codigo)).toEqual(['D01', 'D03'])
    const v = comVariante(com(p, 0, ficha), p.detalhes[0].id); expect(v.detalhes[1]).toMatchObject({ codigo: 'D01-B' }); expect(v.detalhes[1].psi).toBeUndefined(); expect(ligacoesDe(v, t).map((l) => l.detalhe.codigo)).toEqual(['D01', 'D03'])
    expect(ligacoesDe(com(com(p, 1, {}), 0, { fora: true }), t).map((l) => l.detalhe.codigo)).toEqual(['D02', 'D03'])
  })
  it('perda = ψ × comprimento, e soma só o que está completo', () => {
    let p = com(projeto('viga', 'varanda', 'pilar'), 0, ficha); let r = relatorioPontes(ligacoesDe(p, t), t)
    expect(r.resultado).toBe('2,64 W/K'); expect(r.nota).toBe('1 de 3 ligações com valor'); expect(r.formula).toContain('D01: 0,22 × 12 = 2,64 W/K'); expect(r.linhas.map((l) => l.falta)).toEqual([false, true, true])
    p = com(com(p, 1, { comprimento: 4, valor: 0.5, referencia: 'x' }), 2, { comprimento: 6, valor: -0.05, referencia: 'x' }); r = relatorioPontes(ligacoesDe(p, t), t)
    expect(r.resultado).toBe('4,34 W/K'); expect(r.nota).toBe(''); expect(r.total).toBe('Total')
  })
  it('sem referência o valor não conta, e nada escrito não é zero', () => {
    const p = projeto('viga'); expect(relatorioPontes(ligacoesDe(p, t), t).resultado).toBe(t.relatorios.pontesTermicas.semTotal)
    const [l] = ligacoesDe(com(p, 0, { comprimento: 12, valor: 0.22 }), t); expect(l).toMatchObject({ perda: null, faltam: ['referencia'] })
    expect(ligacoesDe(com(p, 0, { ...ficha, valor: 0 }), t)[0].perda).toBe(0)
  })
  it('sem ψ escrito usa o calculado, e só falta o comprimento', () => {
    const p = projeto('viga'), [l] = ligacoesDe(p, t); expect(l.faltam).toEqual(['comprimento']); expect(l.calculado).toBeGreaterThan(1)
    const [c] = ligacoesDe(com(p, 0, { comprimento: 10 }), t); expect(c.perda).toBeCloseTo(10 * l.calculado!, 6); expect(relatorioPontes([c], t).linhas[0].fonte).toContain('Calculado pela app')
    expect(ligacoesDe(com(p, 0, ficha), t)[0]).toMatchObject({ perda: 2.64 }); expect(ligacoesDe(com(p, 0, ficha), t)[0].calculado).toBeUndefined()
  })
  it('avisa quando a ficha tem outro isolamento', () => {
    const p = projeto('viga'), a = (isolamento: number) => relatorioPontes(ligacoesDe(com(p, 0, { ...ficha, isolamento }), t), t).avisos
    expect(a(40)[0]).toContain('40 mm de isolamento e o desenho tem 80 mm'); expect(a(80)).toEqual([])
  })
  it('o ficheiro guarda e valida; um passo por alteração', () => {
    const p = com(com(projeto('viga', 'varanda'), 0, { ...ficha, isolamento: 80 }), 1, { fora: true }), l = lerProjeto(escreverProjeto(p)); expect(l).toEqual({ projeto: p })
    for (const psi of [{ comprimento: -1 }, { comprimento: 0 }, { valor: '0,2' }, { referencia: 3 }, { isolamento: 0 }, 5]) expect(lerProjeto(escreverProjeto(com(p, 0, psi as Psi))), JSON.stringify(psi)).toMatchObject({ erro: 'invalido' })
    const e = criarEstado(), s = () => e.getState(); s().novoDetalhe(criar('viga')); const n = s().passado.length, id = s().ativo
    s().definirPsi(id, { ...ficha, isolamento: undefined }); expect(s().projeto.detalhes.at(-1)!.psi).toEqual(ficha); expect(s().passado).toHaveLength(n + 1); s().moverSelecao(1, 0); s().definirNome('Outro'); expect(s().projeto.detalhes.at(-1)!.psi).toEqual(ficha)
  })
  it('sai em A4 vertical, sem letras em falta e em mais folhas quando são muitas', () => {
    const p = projeto(...Array.from({ length: 30 }, (_, i) => ['viga', 'varanda', 'platibanda'][i % 3])), q = { ...p, detalhes: p.detalhes.map((d) => ({ ...d, psi: { ...ficha, isolamento: 40 } })) }
    const f = (x: Projeto) => comporRelatorios({ ...documentoDe(x, ''), codigo: '', nome: '' }, null, [relatorioPontes(ligacoesDe(x, t), t)], t, new Date(2026, 11, 28))
    expect(f(com(projeto('viga'), 0, ficha))).toMatchObject({ semLetra: [], paginas: [expect.anything()] }); const g = f(q); expect(g.paginas.length).toBeGreaterThan(1); expect(g.semLetra).toEqual([])
    for (const x of g.paginas.flat()) if (x.t === 'texto') { expect(x.y).toBeGreaterThan(10); expect(x.x).toBeGreaterThanOrEqual(13.9) }
  })
})
