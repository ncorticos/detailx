import { describe, expect, it } from 'vitest'
import { escreverDxf } from '../exportar/dxf'
import { t } from '../textos'
import { documentoExemplo, documentoVazio } from './exemplo'
import { escreverProjeto, lerProjeto } from './ficheiro'
import { comporFolha } from './folha'
import { criarFundo, limitesFundo, MAX_FUNDO, pontosFundo, unidadeProvavel, type Fundo } from './fundo'
import { lerDxf, type DxfLido } from './lerDxf'
import { construirLegenda } from './legenda'
import { comDocumento, projetoDe } from './projeto'

const bytes = (s: string) => new TextEncoder().encode(s)
const par = (...v: (string | number)[]) => v.join('\n')
const ficheiro = (ents: string, { ins = 4, blocos = '', tabelas = '' } = {}) => par(0, 'SECTION', 2, 'HEADER', 9, '$INSUNITS', 70, ins, 0, 'ENDSEC', ...(tabelas ? [0, 'SECTION', 2, 'TABLES', tabelas, 0, 'ENDSEC'] : []), ...(blocos ? [0, 'SECTION', 2, 'BLOCKS', blocos, 0, 'ENDSEC'] : []), 0, 'SECTION', 2, 'ENTITIES', ...(ents ? [ents] : []), 0, 'ENDSEC', 0, 'EOF')
const ler = (s: string) => { const r = lerDxf(bytes(s)); if ('erro' in r) throw new Error(r.erro); return r }
const linha = (x1: number, y1: number, x2: number, y2: number, layer = 'A') => par(0, 'LINE', 8, layer, 10, x1, 20, y1, 11, x2, 21, y2)
const perto = (p: number[], q: number[]) => { expect(p).toHaveLength(q.length); p.forEach((v, i) => expect(v).toBeCloseTo(q[i], 6)) }

describe('ler DXF', () => {
  it('lê o que a própria app exporta, com as medidas reais', () => {
    const doc = documentoExemplo(), r = lerDxf(escreverDxf(doc, t, 'arte')) as DxfLido
    // O R12 não tem onde dizer as unidades
    expect(r.unidade).toBeNull(); expect(unidadeProvavel(r)).toBe(1); expect(r.layers.some((l) => l.nome === 'LEGENDA')).toBe(true); expect(r.textos.length).toBeGreaterThan(5); expect(r.fora).toEqual({})
  })
  it('unidades do ficheiro; sem elas, deduz pelo tamanho', () => {
    expect(ler(ficheiro(linha(0, 0, 1, 0), { ins: 6 })).unidade).toBe(1000)
    const sem = ler(ficheiro(linha(0, 0, 2.5, 0), { ins: 0 })); expect(sem.unidade).toBeNull(); expect(unidadeProvavel(sem)).toBe(1000)
    expect(unidadeProvavel(ler(ficheiro(linha(0, 0, 2500, 0), { ins: 0 })))).toBe(1)
  })
  it('uma curvatura de 1 numa polilinha é meia volta, pela direita', () => {
    const { p } = ler(ficheiro(par(0, 'LWPOLYLINE', 8, 'A', 90, 2, 70, 0, 10, 0, 20, 0, 42, 1, 10, 10, 20, 0))).tracos[0]
    const ys = p.filter((_, i) => i % 2); expect(Math.min(...ys)).toBeCloseTo(-5, 6); expect(Math.max(...ys)).toBeCloseTo(0, 6); perto(p.slice(-2), [10, 0])
  })
  it('arco que passa pelos zero graus', () => {
    const { p } = ler(ficheiro(par(0, 'ARC', 8, 'A', 10, 0, 20, 0, 40, 10, 50, 270, 51, 90))).tracos[0]
    perto(p.slice(0, 2), [0, -10]); perto(p.slice(-2), [0, 10]); expect(Math.max(...p.filter((_, i) => !(i % 2)))).toBeCloseTo(10, 1)
  })
  it('bloco com base, escala, rotação e layer 0 herdado', () => {
    const blocos = par(0, 'BLOCK', 8, '0', 2, 'B', 70, 0, 10, 1, 20, 0, linha(1, 0, 3, 0, '0'), 0, 'ENDBLK')
    const r = ler(ficheiro(par(0, 'INSERT', 8, 'PORTAS', 2, 'B', 10, 100, 20, 50, 41, 2, 42, 2, 50, 90), { blocos }))
    expect(r.tracos[0].layer).toBe('PORTAS'); perto(r.tracos[0].p, [100, 50, 100, 54])
  })
  it('um bloco que se inclui a si próprio não bloqueia a app', () => {
    const blocos = par(0, 'BLOCK', 2, 'B', 10, 0, 20, 0, 0, 'INSERT', 8, '0', 2, 'B', 10, 1, 20, 0, 0, 'ENDBLK')
    expect(lerDxf(bytes(ficheiro(par(0, 'INSERT', 8, 'A', 2, 'B', 10, 0, 20, 0), { blocos })))).toEqual({ erro: 'grande' })
  })
  it('tramas e cotas ficam de fora e contam-se; layers desligados vêm por marcar', () => {
    const tabelas = par(0, 'TABLE', 2, 'LAYER', 0, 'LAYER', 2, 'Eixos', 70, 0, 62, -7, 0, 'ENDTAB')
    const r = ler(ficheiro([linha(0, 0, 9, 0, 'EIXOS'), par(0, 'HATCH', 8, 'A'), par(0, 'DIMENSION', 8, 'A'), par(0, 'HATCH', 8, 'A')].join('\n'), { tabelas }))
    expect(r.fora).toEqual({ HATCH: 2, DIMENSION: 1 }); expect(r.layers).toEqual([{ nome: 'Eixos', visivel: false, objetos: 1 }])
  })
  it('textos: acentos, símbolos e formatação', () => {
    const r = ler(ficheiro([par(0, 'TEXT', 8, 'A', 10, 0, 20, 0, 40, 5, 1, '%%c20 Betão \\U+00E0'), par(0, 'MTEXT', 8, 'A', 10, 0, 20, 100, 40, 5, 71, 1, 1, '{\\fArial|b0;Laje\\Pmaciça}')].join('\n')))
    expect(r.textos.map((x) => x.texto)).toEqual(['Ø20 Betão à', 'Laje', 'maciça']); expect(r.textos[1].y).toBeCloseTo(95); expect(r.textos[2].y).toBeLessThan(r.textos[1].y)
  })
  it('layout do Archicad: sem nada no modelo, lê a folha e passa à escala dada', () => {
    const papel = par(0, 'LINE', 67, 1, 8, 'A', 10, 0, 20, 0, 11, 30, 21, 0), r = ler(ficheiro([par(0, 'VIEWPORT', 67, 1, 8, '0'), papel].join('\n')))
    expect(r.folha).toBe(true); expect((criarFundo(r, 'f', 1, new Set(['A']), documentoVazio('x'), 20) as Fundo).tracos[0].p).toEqual([0, 0, 600, 0])
    const misto = ler(ficheiro([papel, linha(0, 0, 9, 0)].join('\n'))); expect(misto.folha).toBe(false); expect(misto.tracos).toHaveLength(1)
  })
  it('diz o que se passa com ficheiros que não servem', () => {
    const erro = (s: string) => lerDxf(bytes(s))
    expect(erro('AC1032\0\0')).toEqual({ erro: 'dwg' }); expect(erro('AutoCAD Binary DXF\r\n\x1a\0')).toEqual({ erro: 'binario' })
    expect(erro('olá')).toEqual({ erro: 'naoDxf' }); expect(erro('')).toEqual({ erro: 'naoDxf' }); expect(erro(ficheiro(''))).toEqual({ erro: 'vazio' })
  })
})

const doc = documentoExemplo(), dxf = ler(ficheiro([linha(1000, 2000, 1002, 2001), linha(1000, 2000, 1000, 2003, 'B')].join('\n'), { ins: 6 }))
const fundo = (layers = ['A', 'B']) => criarFundo(dxf, 'casa.dxf', 1000, new Set(layers), doc) as Fundo
describe('desenho de fundo', () => {
  it('converte para mm, e centra no desenho o que está longe', () => {
    const f = fundo(), c = limitesFundo(f)!
    expect([c.x2 - c.x1, c.y2 - c.y1]).toEqual([2000, 3000]); expect(f.tracos[0].p).toEqual([0, 0, 2000, 1000]); expect(Math.abs(c.x1)).toBeLessThan(5000)
    expect(fundo(['A']).layers).toEqual([{ nome: 'A', visivel: true, objetos: 1 }]); expect(criarFundo(dxf, 'x', 1, new Set(), doc)).toBe('vazio')
  })
  it('só agarra os layers à vista', () => {
    const f = fundo(); expect(pontosFundo(f)).toHaveLength(4)
    expect(pontosFundo({ ...f, layers: f.layers.map((l) => ({ ...l, visivel: l.nome === 'A' })) })).toHaveLength(2)
  })
  it('recusa um fundo grande demais', () => {
    const p = Array.from({ length: MAX_FUNDO + 2 }, (_, i) => i)
    expect(criarFundo({ ...dxf, tracos: [{ layer: 'A', p, fechada: false, curva: false }] }, 'x', 1, new Set(['A']), doc)).toBe('grande')
  })
  it('guarda-se no projeto, volta igual e pode retirar-se', () => {
    const p0 = projetoDe(doc), id = p0.detalhes[0].id, p = comDocumento(p0, id, { ...doc, fundo: fundo() }), r = lerProjeto(escreverProjeto(p))
    expect(r).toEqual({ projeto: p }); expect(comDocumento(p, id, doc).detalhes[0]).not.toHaveProperty('fundo')
    for (const [de, para] of [['"p": "0 0 2000 1000"', '"p": "0 0 x 1"'], ['"p": "0 0 2000 1000"', '"p": "0 0 1"'], ['"layer": 1', '"layer": 7'], ['"intensidade": 60', '"intensidade": 0']]) {
      const s = escreverProjeto(p); expect(s).toContain(de); expect(lerProjeto(s.replace(de, para))).toMatchObject({ erro: 'invalido' })
    }
  })
  it('não entra na legenda, na folha nem no DXF', () => {
    const com = { ...doc, fundo: fundo() }, hoje = new Date(2026, 11, 28)
    expect(construirLegenda(com)).toEqual(construirLegenda(doc)); expect(comporFolha(com, t, hoje)).toEqual(comporFolha(doc, t, hoje)); expect(escreverDxf(com, t, 'arte')).toEqual(escreverDxf(doc, t, 'arte'))
    expect(documentoVazio('x')).not.toHaveProperty('fundo')
  })
})
