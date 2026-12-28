import { describe, expect, it } from 'vitest'
import { documentoExemplo, documentoVazio } from '../modelo/exemplo'
import { comporFolha, A4 } from '../modelo/folha'
import type { Documento, Objeto } from '../modelo/tipos'
import { t } from '../textos'
import { escreverDxf } from './dxf'
import { escreverPdf } from './pdf'
import { escreverSvg } from './svg'

const hoje = new Date(2026, 11, 27)
const com = (...objetos: Objeto[]): Documento => ({ ...documentoVazio('Teste'), objetos })
const linha: Objeto = { id: 'l', layerId: 'construcao', tipo: 'linha', a: { x: 0, y: 0 }, b: { x: 812, y: 0 } }
const texto = (conteudo: string): Objeto => ({ id: 't' + conteudo, layerId: 'cotas', tipo: 'texto', pos: { x: 0, y: 0 }, conteudo, altura: 2.5 })
const pdf = (d: Documento) => new TextDecoder('latin1').decode(escreverPdf([comporFolha(d, t, hoje).formas], A4.largura, A4.altura, d.nome))
const svg = (d: Documento) => escreverSvg(comporFolha(d, t, hoje).formas, A4.largura, A4.altura, d.nome)
const dxf = (d: Documento) => new TextDecoder('windows-1252').decode(escreverDxf(d, t))
const emHex = (s: string) => [...s].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('')

describe('medidas', () => {
  it('812 mm a 1:10 dão 81,2 mm no papel, em PDF e SVG', () => {
    const [, x1, x2] = pdf(com(linha)).match(/([\d.]+) [\d.]+ m ([\d.]+) [\d.]+ l S/)!
    expect(((Number(x2) - Number(x1)) * 25.4) / 72).toBeCloseTo(81.2, 2)
    const [, a, b] = svg(com(linha)).match(/<path d="M([\d.]+) [\d.]+L([\d.]+) /)!
    expect(Number(b) - Number(a)).toBeCloseTo(81.2, 2)
    expect(svg(com(linha))).toContain('width="297mm" height="210mm" viewBox="0 0 297 210"')
  })
  it('o DXF fica em milímetros reais em qualquer escala', () => {
    for (const escala of [5, 10, 20] as const) expect(dxf({ ...com(linha), escala })).toMatch(/LINE\r\n8\r\nCONSTRUCAO\r\n10\r\n0.0000\r\n20\r\n0.0000\r\n30\r\n0.0\r\n11\r\n812.0000/)
  })
  it('não muda a escala quando o desenho não cabe: avisa', () => {
    const grande = com({ ...linha, b: { x: 1800, y: 0 } } as Objeto)
    expect(comporFolha(grande, t, hoje).desenhoCabe).toBe(false)
    expect(comporFolha({ ...grande, escala: 20 }, t, hoje).desenhoCabe).toBe(true)
    expect(comporFolha(documentoExemplo(), t, hoje)).toMatchObject({ desenhoCabe: true, legendaCabe: true, semLetra: [] })
  })
})
describe('texto', () => {
  it('escreve acentos e sinais técnicos no PDF', () => {
    const s = pdf(com(texto('Laje ≥ 20 cm, λ')))
    expect(s).toContain(`<${emHex('Laje ')}> Tj /F3`); expect(s).toContain('<b3> Tj'); expect(s).toContain('<6c> Tj')
    expect(pdf(com(texto('Betão')))).toContain('<426574e36f>')
  })
  it('avisa de caracteres sem letra e escreve-os na mesma no DXF', () => {
    expect(comporFolha(com(texto('Łódź')), t, hoje).semLetra).toEqual(['Ł', 'ź'])
    expect(dxf(com(texto('Betão Ł')))).toContain('Betão \\U+0141')
  })
  it('não deixa entrar código no SVG', () => {
    const s = svg(com(texto('<script>alert("x")</script>'))); expect(s).not.toContain('<script'); expect(s).toContain('&#60;script&#62;')
  })
})
describe('layers', () => {
  it('os ocultos não saem em nenhum formato', () => {
    const d = com(texto('Segredo')); const oculto = { ...d, layers: d.layers.map((l) => ({ ...l, visivel: false })) }
    expect(dxf(d)).toContain('Segredo'); expect(dxf(oculto)).not.toContain('Segredo'); expect(svg(oculto)).not.toContain('Segredo'); expect(pdf(oculto)).not.toContain(emHex('Segredo'))
  })
  it('nomes parecidos continuam separados no DXF', () => {
    const d = com(linha, { ...linha, id: 'm', layerId: 'cotas' }); d.layers[0].nome = 'Betão 1'; d.layers[1].nome = 'BETAO-1'; d.layers.push({ ...d.layers[0], id: 'x', nome: 'betao 1' })
    const s = dxf(d); for (const n of ['BETAO_1', 'BETAO-1', 'BETAO_1_2']) expect(s).toContain(`LAYER\r\n2\r\n${n}\r\n`)
  })
})
describe('estrutura do PDF', () => {
  it('a tabela de posições aponta para cada objeto', () => {
    const s = pdf(documentoExemplo())
    const linhas = s.slice(s.lastIndexOf('xref\n0')).split('\n').slice(3, 11)
    linhas.forEach((l, i) => expect(s.slice(Number(l.slice(0, 10)))).toMatch(new RegExp(`^${i + 1} 0 obj`)))
  })
})
