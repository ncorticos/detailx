import { describe, expect, it } from 'vitest'
import { escreverDxf } from '../exportar/dxf'
import { criarEstado } from '../estado/editor'
import { t } from '../textos'
import { escreverProjeto, lerProjeto } from './ficheiro'
import { comporFolha } from './folha'
import { mover } from './geometria'
import { modelos } from './modelos'
import { remodelar } from './modelos/remodelar'
import { comDocumento, comVariante, documentoDe, projetoDe } from './projeto'
import type { Documento, Elemento, Objeto } from './tipos'
import { comVersao, documentoDaVersao, mesmoDesenho, mudancas, novoComentario, reporVersao } from './versoes'

const hoje = new Date('2026-12-28T10:42:00Z'), base = modelos[0].criar({}, t), p0 = projetoDe(base), id = p0.detalhes[0].id, doc = documentoDe(p0, id)
const elemento = doc.objetos.find((o): o is Elemento => o.tipo === 'elemento' && o.camadas.some((c) => c.materialId === 'tijolo'))!
const com = (f: (o: Objeto) => Objeto): Documento => ({ ...doc, objetos: doc.objetos.map(f) })
const naElemento = (f: (e: Elemento) => Elemento) => com((o) => (o.id === elemento.id ? f(elemento) : o))

describe('versões', () => {
  it('numera, guarda a nota e sobrevive ao ficheiro', () => {
    const p = comVersao(comVersao(p0, id, ' Primeira ', hoje), id, '', hoje)
    expect(p.detalhes[0].versoes!.map((v) => [v.numero, v.nota, v.data])).toEqual([[1, 'Primeira', '2026-12-28T10:42:00.000Z'], [2, '', '2026-12-28T10:42:00.000Z']])
    const r = lerProjeto(escreverProjeto(p)); expect(r).toEqual({ projeto: p })
    if ('projeto' in r) expect(mesmoDesenho(r.projeto.detalhes[0], p.detalhes[0])).toBe(true)
  })
  it('repor volta ao desenho exato e guarda o atual antes, uma só vez', () => {
    const v1 = comVersao(p0, id, 'a', hoje), novo = remodelar(doc, { alvenaria: 150 }, {}, t)!.doc
    const mudado = comDocumento(v1, id, { ...documentoDe(v1, id), objetos: novo.objetos, modelo: novo.modelo, escala: 20 })
    const r = reporVersao(mudado, id, 1, 'Antes', hoje), d = r.detalhes[0]
    expect(d.objetos).toEqual(p0.detalhes[0].objetos); expect(d.escala).toBe(p0.detalhes[0].escala); expect(d.modelo).toEqual(p0.detalhes[0].modelo)
    expect(d.versoes!.map((v) => v.nota)).toEqual(['a', 'Antes']); expect(d.versoes![1].escala).toBe(20)
    const outra = reporVersao(r, id, 2, 'Antes', hoje); expect(outra.detalhes[0].versoes).toHaveLength(2); expect(outra.detalhes[0].escala).toBe(20)
    expect(reporVersao(p0, id, 7, '', hoje)).toBe(p0); expect(reporVersao(v1, id, 1, '', hoje)).toBe(v1)
  })
  it('uma variante começa sem comentários nem versões', () => {
    const c = novoComentario([], { x: 0, y: 0 }, 'x', hoje), p = comVersao(comDocumento(p0, id, { ...doc, comentarios: [c] }), id, '', hoje), v = comVariante(p, id).detalhes[1]
    expect(p.detalhes[0].comentarios).toEqual([c]); expect(v).not.toHaveProperty('comentarios'); expect(v).not.toHaveProperty('versoes')
  })
  it('ficheiros estragados são recusados', () => {
    const p = comVersao(comDocumento(p0, id, { ...doc, comentarios: [novoComentario([], { x: 0, y: 0 }, 'x', hoje)] }), id, '', hoje), s = escreverProjeto(p)
    for (const [de, para] of [['"letra": "A"', '"letra": "<b>"'], ['"numero": 1', '"numero": 0'], ['2026-12-28T10:42:00.000Z', 'ontem']]) { expect(s).toContain(de); expect(lerProjeto(s.replace(de, para))).toMatchObject({ erro: 'invalido' }) }
  })
})
describe('o que mudou', () => {
  it('nada, quando é igual', () => { expect(mudancas(doc, doc, t)).toEqual([]) })
  it('espessura, material, camada nova e camada retirada', () => {
    const i = elemento.camadas.findIndex((c) => c.materialId === 'tijolo')
    const muda = (f: (c: Elemento['camadas'][number]) => Elemento['camadas'][number]) => mudancas(doc, naElemento((e) => ({ ...e, camadas: e.camadas.map((c, k) => (k === i ? f(c) : c)) })), t)
    expect(muda((c) => ({ ...c, espessura: 150 }))).toEqual([{ oque: `${elemento.nome}, tijolo cerâmico furado`, antes: '220 mm', depois: '150 mm' }])
    expect(muda((c) => ({ ...c, materialId: 'xps' }))[0]).toMatchObject({ oque: `${elemento.nome}, material`, antes: 'Tijolo cerâmico furado, 220 mm' })
    expect(mudancas(doc, naElemento((e) => ({ ...e, camadas: [...e.camadas, { id: 'n', materialId: 'xps', espessura: 40 }] })), t)).toMatchObject([{ antes: 'não tem', depois: '40 mm' }])
    expect(mudancas(doc, naElemento((e) => ({ ...e, camadas: e.camadas.filter((_, k) => k !== i) })), t)).toMatchObject([{ antes: '220 mm', depois: 'não tem' }])
    expect(mudancas(doc, naElemento((e) => ({ ...e, camadas: [...e.camadas].reverse() })), t)).toMatchObject([{ oque: `${elemento.nome}, ordem das camadas` }])
  })
  it('deslocar tudo dá uma linha só', () => {
    const d = com((o) => mover(o, 10, 0)); expect(mudancas(doc, d, t).map((m) => m.oque)).toEqual([t.revisao.mexidos])
  })
  it('qualquer desenho diferente dá pelo menos uma linha', () => {
    for (const m of modelos) for (const n of modelos) if (m !== n) expect(mudancas(m.criar({}, t), n.criar({}, t), t).length).toBeGreaterThan(0)
    expect(mudancas(doc, { ...doc, objetos: [...doc.objetos].reverse() }, t)).toHaveLength(1); expect(mudancas(doc, { ...doc, layers: doc.layers.map((l) => ({ ...l, visivel: false })) }, t)).toHaveLength(1)
  })
})
describe('comentários', () => {
  it('letras seguidas, passando de Z para AA', () => {
    const l: string[] = []; let c: ReturnType<typeof novoComentario>[] = []
    for (let i = 0; i < 28; i++) { const n = novoComentario(c, { x: 0, y: 0 }, 'x', hoje); c = [...c, n]; l.push(n.letra) }
    expect([l[0], l[1], l[25], l[26], l[27]]).toEqual(['A', 'B', 'Z', 'AA', 'AB']); expect(novoComentario([c[0], c[2]], { x: 0, y: 0 }, 'x', hoje).letra).toBe('D')
  })
  it('no editor: comentar, resolver, mover com o desenho todo, apagar e anular', () => {
    const e = criarEstado(), s = () => e.getState(), c = () => s().projeto.detalhes[0].comentarios
    e.setState({ pontoComentario: { x: 5, y: 6 } }); s().comentar('  '); expect(c()).toBeUndefined(); s().comentar('Confirmar'); expect(c()).toMatchObject([{ letra: 'A', texto: 'Confirmar', resolvido: false }]); expect(s().pontoComentario).toBeNull()
    s().resolverComentario(c()![0].id); expect(c()![0].resolvido).toBe(true)
    s().selecionar(s().doc.objetos.map((o) => o.id)); s().moverSelecao(10, 0); expect(c()![0].ponto).toEqual({ x: 15, y: 6 })
    s().apagarComentario(c()![0].id); expect(c()).toBeUndefined(); s().anular(); expect(c()).toHaveLength(1)
  })
  it('não saem na folha nem no DXF', () => {
    const p = comVersao(comDocumento(p0, id, { ...doc, comentarios: [novoComentario([], { x: 0, y: 0 }, 'Segredo', hoje)] }), id, 'Segredo', hoje), d = documentoDe(p, id)
    expect(comporFolha(d, t, hoje)).toEqual(comporFolha(doc, t, hoje)); expect(escreverDxf(d, t, 'arte')).toEqual(escreverDxf(doc, t, 'arte'))
    expect(documentoDaVersao(p, id, p.detalhes[0].versoes![0])).not.toHaveProperty('comentarios')
  })
})
