import { describe, expect, it } from 'vitest'
import { criarEstado } from '../estado/editor'
import { documentoExemplo } from './exemplo'
import { escreverProjeto, FORMATO, lerProjeto, nomeFicheiro } from './ficheiro'
import { comVariante, projetoDe } from './projeto'
import type { Projeto } from './tipos'

const doc = projetoDe(documentoExemplo())
const mudar = (f: (d: any) => void) => { const d = JSON.parse(escreverProjeto(doc)); f(d); return lerProjeto(JSON.stringify(d)) }

describe('ficheiro do projeto', () => {
  it('guardar e abrir devolve o mesmo documento, com todos os tipos de objeto', () => {
    const base = { layerId: 'construcao' }, p = { x: 1.5, y: -2 }, q = { x: 9, y: 8 }
    const d = doc.detalhes[0]
    const completo: Projeto = { ...doc, arteDeMaterial: { cortica: 'revestimentos' }, detalhes: [{ ...d, nota: 'Isolamento de 80 mm', objetos: [...d.objetos,
      { ...base, id: '1', tipo: 'linha', a: p, b: q }, { ...base, id: '2', tipo: 'polilinha', pontos: [p, q, { x: 0, y: 9 }], fechada: true, materialId: 'xps' },
      { ...base, id: '3', tipo: 'circulo', centro: p, raio: 4 }, { ...base, id: '4', tipo: 'cota', a: p, b: q, pos: q, direcao: 'vertical' }, { ...base, id: '5', tipo: 'rotura', a: p, b: q }] }] }
    const comDois = comVariante(completo, d.id)
    expect(lerProjeto(escreverProjeto(comDois))).toEqual({ projeto: comDois })
  })
  it('explica porque recusa', () => {
    expect(lerProjeto(escreverProjeto(doc).slice(0, 500))).toEqual({ erro: 'ilegivel' })
    for (const s of ['null', '[]', '3', '{"a":1}']) expect(lerProjeto(s)).toEqual({ erro: 'outroFormato' })
    expect(mudar((d) => { d.versao = 3 })).toEqual({ erro: 'versaoNova' })
    expect(mudar((d) => { d.detalhes[0].objetos[2].camadas[0].espessura = -5 })).toEqual({ erro: 'invalido', onde: 'detalhes[0].objetos[2].camadas[0].espessura' })
    expect(mudar((d) => { d.detalhes[0].objetos[0].layerId = 'nenhum' })).toMatchObject({ erro: 'invalido' })
    expect(mudar((d) => { d.detalhes[0].objetos[1].id = d.detalhes[0].objetos[0].id })).toMatchObject({ erro: 'invalido' })
    expect(mudar((d) => { d.detalhes[0].layers = [] })).toMatchObject({ erro: 'invalido' })
    expect(mudar((d) => { d.detalhes[0].layers[0].cor = 'url(http://x)' })).toMatchObject({ erro: 'invalido' })
  })
  it('recusa detalhes repetidos, sem código ou com origem que não existe', () => {
    for (const f of [(d: any) => { d.detalhes = [] }, (d: any) => { d.detalhes.push(d.detalhes[0]) }, (d: any) => { d.detalhes.push({ ...d.detalhes[0], id: 'x' }) }, (d: any) => { d.detalhes[0].codigo = ' ' }, (d: any) => { d.detalhes[0].varianteDe = 'nenhum' }])
      expect(mudar(f)).toMatchObject({ erro: 'invalido' })
  })
  it('abre ficheiros da versão 1 como projeto com um detalhe, com e sem materiais próprios', () => {
    const { codigo: _, ...antigo } = documentoExemplo(), { materiais: __, ...fase1 } = antigo
    for (const a of [antigo, fase1]) {
      const l = lerProjeto(JSON.stringify({ formato: FORMATO, versao: 1, ...a }))
      expect(l).toMatchObject({ projeto: { versao: 2, nome: 'Casa de exemplo', materiais: [], detalhes: [{ codigo: 'D01', nome: 'Parede exterior e laje', escala: 10, objetos: a.objetos, layers: a.layers }] } })
    }
    expect(lerProjeto(JSON.stringify({ formato: FORMATO, versao: 1, ...fase1, layers: [] }))).toEqual({ erro: 'invalido', onde: 'layers' })
  })
  it('faz nomes de ficheiro seguros', () => {
    expect(nomeFicheiro('D01: parede/laje?')).toBe('D01 parede laje'); expect(nomeFicheiro('../..')).toBe('detalhe'); expect(nomeFicheiro('Betão')).toBe('Betão')
  })
})
describe('estado do ficheiro', () => {
  const f = { nome: 'a.json', destino: null }
  it('alterações feitas durante a gravação continuam por guardar', () => {
    const e = criarEstado(); const escrito = e.getState().projeto
    e.getState().definirNome('Outro'); e.getState().marcarGuardado(escrito, f)
    expect(e.getState().projeto).not.toBe(e.getState().guardado); e.getState().anular(); expect(e.getState().projeto).toBe(e.getState().guardado)
  })
  it('um projeto novo larga o ficheiro e abrir não deixa anular para o desenho anterior', () => {
    const e = criarEstado(); e.getState().marcarGuardado(e.getState().projeto, f); e.getState().novoDetalhe(); expect(e.getState().ficheiro).toEqual(f)
    e.getState().novoProjeto(); expect(e.getState()).toMatchObject({ ficheiro: null, passado: [] }); expect(e.getState().guardado).toBe(e.getState().projeto)
    e.getState().carregar(doc, f); expect(e.getState().passado).toEqual([]); expect(e.getState().projeto).toBe(e.getState().guardado)
    e.getState().carregar(doc, null); expect(e.getState().guardado).toBeNull()
  })
})
