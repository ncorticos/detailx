import { beforeEach, describe, expect, it } from 'vitest'
import { useBiblioteca } from '../estado/biblioteca'
import { criarEstado } from '../estado/editor'
import { escreverBiblioteca, filtrar, juntar, lerBiblioteca, SEM_FILTROS, todosMateriais } from './biblioteca'
import { documentoExemplo } from './exemplo'
import { documentoDe, projetoDe } from './projeto'
import { formularioDe, lerEspessuras, lerFormulario, lerMaterial, type Formulario } from './fichaMaterial'
import { escreverProjeto, lerProjeto } from './ficheiro'
import { construirLegenda } from './legenda'
import { material, type Material } from './materiais'

// Valores fictícios, só para testar
const meu = (m: Partial<Material> = {}): Material => lerMaterial({ ...material('cortica', []), id: 'meu-1', nome: 'Placa de teste', fabricante: 'Fábrica Fictícia', espessuras: [80, 40, 40],
  propriedades: { condutibilidade: { valor: 0.5, fonte: 'Fonte fictícia', revisao: '2026-12-01' } }, ...m }, 'm')
const aspeto = meu()
const form = (f: Partial<Formulario> = {}, c: Partial<Formulario['propriedades']['condutibilidade']> = {}) => {
  const b = formularioDe(aspeto)
  return lerFormulario({ ...b, ...f, propriedades: { ...b.propriedades, condutibilidade: { ...b.propriedades.condutibilidade, ...c } } }, aspeto, '2026-12-27')
}

describe('ficha de material', () => {
  it('abrir e guardar o formulário sem mexer não muda a ficha', () => { expect(form()).toEqual({ material: aspeto }); expect(aspeto.espessuras).toEqual([40, 80]) })
  it('um valor só entra com fonte e data possível', () => {
    expect(form({ nome: ' ' })).toEqual({ erro: 'nome', campo: 'nome' })
    expect(form({}, { fonte: ' ' })).toEqual({ erro: 'fonte', campo: 'condutibilidade.fonte' })
    expect(form({}, { revisao: '' })).toMatchObject({ erro: 'data' }); expect(form({}, { revisao: '2026-02-30' })).toMatchObject({ erro: 'data' })
    expect(form({}, { revisao: '2026-12-28' })).toMatchObject({ erro: 'futura' })
    for (const valor of ['0', '-1', 'abc', '']) expect(form({}, { valor })).toMatchObject({ erro: 'valor' })
    expect(form({}, { valor: '0,037' })).toMatchObject({ material: { propriedades: { condutibilidade: { valor: 0.037 } } } })
    const vazio = form({}, { valor: '', fonte: '', revisao: '' }); expect(vazio).toMatchObject({ material: { propriedades: {} } })
  })
  it('resistência por espessura: precisa de espessura, fonte e data, e não se repete', () => {
    const r = (...l: Partial<Formulario['resistencias'][number]>[]) => form({ resistencias: l.map((x) => ({ espessura: '220', valor: '0,9', fonte: 'Fonte fictícia', revisao: '2026-12-01', ...x })) })
    expect(r({})).toMatchObject({ material: { resistencias: [{ espessura: 220, valor: 0.9 }] } }); expect(r({ espessura: '' })).toEqual({ erro: 'espessura', campo: 'resistencias.0.espessura' })
    expect(r({}, {})).toEqual({ erro: 'repetida', campo: 'resistencias.1.espessura' }); expect(r({ fonte: '' })).toEqual({ erro: 'fonte', campo: 'resistencias.0.fonte' })
    const branco = r({ valor: '', fonte: '', revisao: '' }); expect('material' in branco && branco.material.resistencias).toBeUndefined()
    const m = meu({ resistencias: [{ espessura: 220, valor: 0.9, fonte: 'F', revisao: '2026-12-01' }] }); expect(lerBiblioteca(escreverBiblioteca([m]))).toEqual({ materiais: [m] })
  })
  it('lê espessuras com vírgula decimal e recusa listas ambíguas', () => {
    expect(lerEspessuras('40 60 12,5')).toEqual([40, 60, 12.5]); expect(lerEspessuras('40, 60; 80')).toEqual([40, 60, 80]); expect(lerEspessuras(' ')).toEqual([]); expect(lerEspessuras('1,25')).toEqual([1.25])
    for (const s of ['40,60', '40,60,80', '40 x', '0']) expect(lerEspessuras(s)).toBeNull()
  })
})
describe('ficheiro da biblioteca', () => {
  it('ida e volta', () => expect(lerBiblioteca(escreverBiblioteca([aspeto]))).toEqual({ materiais: [aspeto] }))
  it('explica porque recusa', () => {
    const com = (m: object) => lerBiblioteca(JSON.stringify({ formato: 'detalhes-construtivos-biblioteca', versao: 1, materiais: [{ ...aspeto, ...m }] }))
    expect(com({ cor: 'red' })).toEqual({ erro: 'invalido', onde: 'materiais[0].cor' }); expect(com({ trama: 'toString' })).toMatchObject({ erro: 'invalido' }); expect(com({ id: 'cortica' })).toMatchObject({ erro: 'invalido' })
    expect(com({ propriedades: { carbono: { valor: 1, fonte: '', revisao: '2026-01-01' } } })).toEqual({ erro: 'invalido', onde: 'materiais[0].carbono.fonte' })
    expect(lerBiblioteca('{')).toEqual({ erro: 'ilegivel' }); expect(lerBiblioteca(escreverProjeto(projetoDe(documentoExemplo())))).toEqual({ erro: 'outroFormato' }); expect(lerBiblioteca('null')).toEqual({ erro: 'outroFormato' })
  })
  it('juntar não duplica nem perde versões', () => {
    const outra = meu({ nome: 'Placa revista' })
    expect(juntar([aspeto], [aspeto], '(x)').acrescentados).toBe(0)
    const r = juntar([aspeto], [outra], '(x)'); expect(r.materiais.map((m) => m.nome)).toEqual(['Placa de teste', 'Placa revista (x)']); expect(r.materiais[1].id).not.toBe('meu-1')
    expect(juntar(r.materiais, [outra], '(x)').acrescentados).toBe(0)
  })
  it('filtra por texto, origem, dados e condutibilidade', () => {
    const l = todosMateriais([aspeto], []), ids = new Set(['meu-1']), n = (f: object) => filtrar(l, { ...SEM_FILTROS, ...f }, ids).length
    expect(n({})).toBe(54); expect(n({ texto: 'ficticia placa' })).toBe(1); expect(n({ origem: 'meus' })).toBe(1); expect(n({ origem: 'genericos' })).toBe(53); expect(n({ dados: 'sem' })).toBe(21)
    expect(n({ condutibilidadeMax: 0.5 })).toBe(3); expect(n({ condutibilidadeMax: 0.04 })).toBe(1); expect(n({ arte: 'isolamentos', dados: 'com' })).toBe(7)
  })
})
describe('materiais próprios no projeto', () => {
  let e: ReturnType<typeof criarEstado>
  const s = () => e.getState(), usar = () => { s().selecionar([s().doc.objetos.find((o) => o.tipo === 'elemento')!.id]); s().aplicarMaterial('meu-1') }
  beforeEach(() => { useBiblioteca.setState({ materiais: [aspeto] }); e = criarEstado() })
  it('aplicar leva a cópia no mesmo passo, com a espessura comercial', () => {
    const n = s().passado.length; usar()
    expect(s().doc.materiais).toEqual([aspeto]); expect(s().passado).toHaveLength(n + 1)
    expect(s().doc.objetos.find((o) => o.tipo === 'elemento')).toMatchObject({ camadas: expect.arrayContaining([expect.objectContaining({ materialId: 'meu-1', espessura: 40 })]) })
    s().anular(); expect(s().doc.materiais).toEqual([]); s().refazer(); expect(s().doc.materiais).toEqual([aspeto])
  })
  it('o projeto não depende da biblioteca', () => {
    usar(); useBiblioteca.setState({ materiais: [] })
    const l = lerProjeto(escreverProjeto(s().projeto)); if (!('projeto' in l)) throw new Error('não abriu')
    expect(construirLegenda(documentoDe(l.projeto, l.projeto.detalhes[0].id)).flatMap((g) => g.itens.map((i) => i.material.nome))).toContain('Placa de teste')
  })
  it('atualizar só toca em projetos que usam o material', () => {
    const d = s().doc; s().atualizarMaterial(meu({ nome: 'Nova' })); expect(s().doc).toBe(d)
    usar(); s().atualizarMaterial(meu({ nome: 'Nova' })); expect(s().doc.materiais[0].nome).toBe('Nova'); s().anular(); expect(s().doc.materiais[0].nome).toBe('Placa de teste')
  })
})
