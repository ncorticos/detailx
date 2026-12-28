import { describe, expect, it } from 'vitest'
import { exportarProjeto } from '../exportar/pdfProjeto'
import { formasDesenho } from '../modelo/desenho'
import { documentoExemplo } from '../modelo/exemplo'
import { escreverProjeto, lerProjeto } from '../modelo/ficheiro'
import { comporFolha } from '../modelo/folha'
import { construirLegenda } from '../modelo/legenda'
import { modelos } from '../modelo/modelos'
import { comVariante, documentoDe, projetoDe } from '../modelo/projeto'
import type { Documento } from '../modelo/tipos'
import { comVersao } from '../modelo/versoes'
import { corpoObra, paginaObra } from '../obra/pagina'
import { t } from '../textos'
import { compactar, descompactar, escreverFragmento, lerFragmento, ligacao, versaoAtual } from './ligacao'
import { imprimivel, qrDe, qrDaFolha, qrsDoProjeto } from './qr'

const v = { numero: 3, data: '2026-12-28T10:42:00.000Z' }, todos = [documentoExemplo(), ...modelos.map((m) => m.criar({}, t))].map((d) => ({ ...d, codigo: 'D01' }))
const semIds = (d: Documento) => { const cor = formasDesenho(d).map(({ layer: _, ...f }) => f); return JSON.parse(JSON.stringify(cor, (_, x) => (typeof x === 'number' ? Math.round(x * 10) / 10 : x))) }
const ler = async (s: string) => { const l = await lerFragmento(s); if ('erro' in l) throw new Error(l.erro); return l }
const proprio = { id: 'meu-1', nome: 'Betão de cânhamo', arte: 'isolamentos', cor: '#aabbcc', trama: 'cruzada' as const, contorno: 0.2, propriedades: { condutibilidade: { valor: 0.07, fonte: 'Fonte secreta', revisao: '2026-01-01' } } }

describe('ligação', () => {
  it('ida e volta: o mesmo desenho e a mesma legenda em todos os modelos', async () => {
    for (const d of todos) {
      const l = await ler('#' + (await escreverFragmento(d, v)))
      expect(l.versao).toEqual(v); expect([l.doc.nome, l.doc.projeto, l.doc.codigo, l.doc.escala]).toEqual([d.nome, d.projeto, d.codigo, d.escala])
      expect(semIds(l.doc)).toEqual(semIds(d)); expect(construirLegenda(l.doc).map((g) => [g.nome, g.itens.map((i) => i.material.nome)])).toEqual(construirLegenda(d).map((g) => [g.nome, g.itens.map((i) => i.material.nome)]))
    }
  })
  it('todos os modelos cabem num QR legível em papel', async () => {
    for (const d of todos) { const u = ligacao(await escreverFragmento(d, v)), q = qrDe(u)!; expect(imprimivel(q)).toBe(true) }
  })
  it('não leva o que está oculto, nomes de layers, comentários, versões nem fontes', async () => {
    const e = todos[0], d: Documento = { ...e, materiais: [proprio, { ...proprio, id: 'meu-2', nome: 'Não usado' }], layers: [...e.layers.map((l) => ({ ...l, nome: 'Layer privado' })), { id: 'x', nome: 'Oculto', cor: '#123456', visivel: false, bloqueado: false }],
      objetos: [...e.objetos, { id: 'r', layerId: 'construcao', tipo: 'retangulo', x: 0, y: 900, largura: 9, altura: 9, materialId: 'meu-1' }, { id: 's', layerId: 'x', tipo: 'texto', pos: { x: 0, y: 0 }, conteudo: 'Segredo', altura: 2 }], comentarios: [{ id: 'c', letra: 'A', ponto: { x: 0, y: 0 }, texto: 'Comentário privado', data: v.data, resolvido: false }] }
    const s = JSON.stringify(compactar(d, v))
    for (const p of ['privado', 'Oculto', '#123456', 'Segredo', 'Fonte secreta', 'Não usado', 'Parede inferior']) expect(s).not.toContain(p)
    expect(construirLegenda((await ler(await escreverFragmento(d, v))).doc).flatMap((g) => g.itens.map((i) => i.material.nome))).toContain('Betão de cânhamo')
  })
  it('ligações cortadas, estragadas, vazias ou de uma app mais nova', async () => {
    const s = await escreverFragmento(todos[0], v)
    expect(await lerFragmento('')).toEqual({ erro: 'vazia' }); expect(await lerFragmento('#')).toEqual({ erro: 'vazia' })
    for (const m of [s.slice(0, -20), s.slice(5), '%%%', 'abc']) expect(await lerFragmento(m)).toEqual({ erro: 'estragada' })
    expect(descompactar([2])).toEqual({ erro: 'nova' })
    for (const m of [null, {}, [1], [1, 'D', 'n', 'p', 1, 1, 10, ['red'], 0, 0, 0, []], [1, 'D', 'n', 'p', 1, 1, 10, ['#000000'], 0, 0, 0, [[0, 'z']]], [1, 'D', 'n', 'p', 1, 1e300, 10, ['#000000'], 0, 0, 0, []]]) expect(descompactar(m)).toEqual({ erro: 'estragada' })
  })
  it('um conteúdo que incha ao abrir é recusado', async () => {
    const b = new Uint8Array(await new Response(new Blob([JSON.stringify('a'.repeat(5_000_000))]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())
    expect(await lerFragmento(btoa(String.fromCharCode(...b)))).toEqual({ erro: 'estragada' })
  })
})
describe('página da obra', () => {
  it('escreve os textos sem deixar entrar código', () => {
    const d = { ...todos[0], nome: '<img src=x onerror=alert(1)>', projeto: '"><script>', materiais: [{ ...proprio, nome: '<b>x' }], objetos: [...todos[0].objetos, { id: 'r', layerId: 'construcao', tipo: 'retangulo' as const, x: 0, y: 900, largura: 9, altura: 9, materialId: 'meu-1' }] }
    const h = corpoObra(d, v, t); for (const m of ['<img', '<script', '<b>x']) expect(h).not.toContain(m)
  })
  it('traz as espessuras e abre sem rede', () => {
    const h = paginaObra(todos[0], v, t); expect(h).toContain('80 mm'); expect(h).toContain('Versão 3, 28/12/2026'); expect(h).not.toMatch(/(src|href)=|url\(|@import/)
  })
})
describe('QR na folha', () => {
  const p0 = projetoDe(todos[0]), id = p0.detalhes[0].id, com = (p: typeof p0) => ({ ...p, detalhes: p.detalhes.map((d) => ({ ...d, qr: true })) }), p1 = com(comVersao(p0, id, '', new Date(v.data)))
  it('só sai se for pedido e se o desenho for igual a uma versão', async () => {
    expect(await qrDaFolha(p0, id)).toBeUndefined(); expect(await qrDaFolha(com(p0), id)).toEqual({ falta: 'versao' }); expect(versaoAtual(p1, id)?.numero).toBe(1)
    const q = await qrDaFolha(p1, id); if (!q || 'falta' in q) throw new Error('sem QR')
    const f = comporFolha(documentoDe(p1, id), t, new Date(), { numero: 1, total: 1, qr: q }); expect(f).toMatchObject({ qrCabe: true, legendaCabe: true }); expect(f.formas.some((x) => x.t === 'texto' && x.texto === 'Versão 1')).toBe(true)
    const r = exportarProjeto(com(p0), t, new Date(), await qrsDoProjeto(com(p0))); expect(r).toMatchObject({ avisos: [expect.stringContaining('o desenho mudou')] })
  })
  it('fica no ficheiro e não passa para a variante', () => {
    expect(lerProjeto(escreverProjeto(p1))).toEqual({ projeto: p1 }); expect(comVariante(p1, id).detalhes[1]).not.toHaveProperty('qr')
  })
})
