import { beforeEach, describe, expect, it } from 'vitest'
import { criarEstado } from '../estado/editor'
import { exportarProjeto } from '../exportar/pdfProjeto'
import { t } from '../textos'
import { criarObjeto } from './criar'
import { documentoVazio } from './exemplo'
import { modelos } from './modelos'
import { comVariante, documentoDe, projetoVazio } from './projeto'

let e: ReturnType<typeof criarEstado>
const s = () => e.getState(), codigos = () => s().projeto.detalhes.map((d) => d.codigo)
const linha = (x = 100) => criarObjeto('linha', [{ x: 0, y: 0 }, { x, y: 0 }], 'construcao')!
const id = (c: string) => s().projeto.detalhes.find((d) => d.codigo === c)!.id
beforeEach(() => { e = criarEstado() })

describe('detalhes do projeto', () => {
  it('numera em sequência e põe as variantes a seguir às da mesma família', () => {
    s().novoDetalhe(); s().criarVariante(id('D01')); s().criarVariante(id('D01-B')); s().criarVariante(id('D02'))
    expect(codigos()).toEqual(['D01', 'D01-B', 'D01-C', 'D02', 'D02-B'])
    expect(s().projeto.detalhes[2].varianteDe).toBe(id('D01-B'))
    s().apagarDetalhe(id('D01-B')); expect(s().projeto.detalhes[1]).not.toHaveProperty('varianteDe')
    s().criarVariante(id('D01')); expect(codigos()).toEqual(['D01', 'D01-C', 'D01-B', 'D02', 'D02-B'])
    s().novoDetalhe(); expect(codigos().at(-1)).toBe('D03')
  })
  it('passa de Z para AA', () => {
    let p = projetoVazio('x'); for (let i = 0; i < 27; i++) p = comVariante(p, p.detalhes[0].id)
    expect(p.detalhes.slice(-3).map((d) => d.codigo)).toEqual(['D01-Z', 'D01-AA', 'D01-AB'])
  })
  it('mudar uma variante não mexe no original', () => {
    const original = s().projeto.detalhes[0]; s().criarVariante(original.id); s().abrirDetalhe(id('D01-B'))
    s().acrescentar(linha()); s().definirEscala(20); s().definirNome('Outro')
    expect(s().projeto.detalhes[0]).toBe(original); expect(s().projeto.detalhes[1]).toMatchObject({ nome: 'Outro', escala: 20 })
  })
  it('o primeiro modelo ocupa o detalhe vazio de um projeto novo', () => {
    s().novoProjeto(); s().novoDetalhe(modelos[0].criar({}, t)); expect(codigos()).toEqual(['D01']); expect(s().doc.nome).toBe('Parede exterior e laje')
    s().novoDetalhe(); expect(codigos()).toEqual(['D01', 'D02'])
  })
  it('nunca fica sem detalhes, e apagar o aberto abre o vizinho', () => {
    s().apagarDetalhe(s().ativo); expect(codigos()).toEqual(['D01'])
    s().novoDetalhe(); s().apagarDetalhe(s().ativo); expect(codigos()).toEqual(['D01']); expect(s().ativo).toBe(id('D01')); expect(s().doc.codigo).toBe('D01')
    s().anular(); expect(s().doc.codigo).toBe('D02')
  })
  it('o nome, as artes e os materiais são comuns a todos', () => {
    s().novoDetalhe(); s().definirProjeto('Obra'); s().mudarArte('xps', 'revestimentos'); s().abrirDetalhe(id('D01'))
    expect(s().doc).toMatchObject({ projeto: 'Obra', arteDeMaterial: { xps: 'revestimentos' } })
  })
})
describe('histórico entre detalhes', () => {
  it('anular e refazer voltam ao detalhe da alteração; trocar de detalhe não conta', () => {
    s().novoDetalhe(); s().abrirDetalhe(id('D01')); const n = s().doc.objetos.length; s().acrescentar(linha())
    const passos = s().passado.length; s().abrirDetalhe(id('D02')); expect(s().passado).toHaveLength(passos)
    s().anular(); expect(s().doc.codigo).toBe('D01'); expect(s().doc.objetos).toHaveLength(n)
    s().abrirDetalhe(id('D02')); s().refazer(); expect(s().doc.codigo).toBe('D01'); expect(s().doc.objetos).toHaveLength(n + 1)
  })
  it('a vista coincide sempre com o projeto', () => {
    const certo = () => expect(s().doc).toEqual(documentoDe(s().projeto, s().ativo))
    const passos = [() => s().acrescentar(linha()), () => s().criarVariante(s().ativo), () => s().definirNota(s().ativo, ' a '), () => s().novoDetalhe(), () => s().novoLayer(), () => s().apagarDetalhe(id('D01')), () => s().definirNome('B')]
    for (const f of passos) { f(); certo() }
    while (s().passado.length) { s().anular(); certo() }
    while (s().futuro.length) { s().refazer(); certo() }
    expect(codigos()).toEqual(['D01-B', 'D02']); expect(s().projeto.detalhes[0].nota).toBe(''); expect(s().doc.nome).toBe('B')
  })
  it('descrição igual não gasta um passo', () => { const n = s().passado.length; s().definirNota(s().ativo, '  '); expect(s().passado).toHaveLength(n) })
})
describe('PDF com todas as folhas', () => {
  it('uma página por detalhe, numeradas, com posições certas', () => {
    for (const m of modelos) s().novoDetalhe(m.criar({}, t))
    const n = modelos.length + 1, r = exportarProjeto(s().projeto, t, new Date()); if (!('pdf' in r)) throw new Error(r.problemas.join())
    const x = new TextDecoder('latin1').decode(r.pdf), hex = (v: string) => [...v].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('')
    expect(x.match(/\/Type \/Page /g)).toHaveLength(n); expect(x).toContain(`/Count ${n}`)
    for (let i = 1; i <= n; i++) expect(x).toContain(hex(`${i} de ${n}`))
    expect(x).toContain(hex('D03 Cobertura')); expect(r.avisos).toEqual([])
    const tabela = x.slice(x.lastIndexOf('xref\n0')).split('\n').slice(3, 21)
    tabela.forEach((l, i) => expect(x.slice(Number(l.slice(0, 10)))).toMatch(new RegExp(`^${i + 1} 0 obj`)))
  })
  it('não exporta em silêncio sem uma folha: diz quais estão mal', () => {
    s().novoDetalhe(); s().novoDetalhe({ ...documentoVazio('Grande'), objetos: [linha(9000)] })
    const r = exportarProjeto(s().projeto, t, new Date()); if (!('problemas' in r)) throw new Error('exportou')
    expect(r.problemas).toHaveLength(2); expect(r.problemas[0]).toMatch(/^D02 /); expect(r.problemas[1]).toMatch(/^D03 Grande.*1:10/)
  })
})
