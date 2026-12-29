import { describe, expect, it } from 'vitest'
import { t } from '../textos'
import { documentoVazio } from './exemplo'
import { calcularExigencias } from './exigencias'
import { escreverProjeto, lerProjeto } from './ficheiro'
import { comporRelatorios } from './folhaRelatorios'
import { ligacaoDe } from './fontes'
import { material } from './materiais'
import { modelos } from './modelos'
import { laje } from './modelos/pecasModelo'
import { calcularPassos, ELASTICAS, estadoPassos, usarElastica } from './passos'
import { projetoDe } from './projeto'
import { relatorioExigencias } from './relatorioExigencias'
import { parcelasPassos, relatorioPassos } from './relatorioPassos'
import { calcularTermica } from './termica'
import type { Documento, LinhaCalculo, Passos } from './tipos'

type Camadas = [string, number][]
const BASE: Camadas = [['betao-armado', 180], ['reboco', 15]], PISO: Camadas = [['madeira', 14], ['betonilha', 50]]
const L0: LinhaCalculo = { id: 'l', a: { x: 100, y: 50 }, b: { x: 100, y: -900 }, entreEspacos: true }
const doc = (camadas: Camadas): Documento => ({ ...documentoVazio('x'), linhas: [L0], objetos: [laje('Laje', 0, 500, 0, camadas)] })
const de = (camadas: Camadas, passos: Passos = {}, extra: Partial<LinhaCalculo> = {}) => calcularPassos(doc(camadas), { ...L0, passos, ...extra })!
const com = (id: string, e: number, passos: Passos = {}) => de([...PISO, [id, e], ...BASE], passos).conta
const nova = (id: string, e: number) => ELASTICAS.find((o) => o.materialId === id && o.espessura === e)!

describe('som dos passos conferido à mão', () => {
  // m = 0,05×2400 + 0,18×2300 + 0,015×1800 = 561; 169 − 35 log 561 = 72,79; K 5; + 0,18 do volume
  it('betonilha ligada à laje: 561 kg/m², 78 dB', () => { const { conta: c } = de([...PISO, ...BASE]); expect(c.massa).toBeCloseTo(561, 6); expect(c.K).toBe(5); expect(c.L).toBeCloseTo(77.96, 1); expect(c.elastica).toBeNull(); expect(estadoPassos(c.L!, c.limite)).toBe('acima') })
  // Só a laje por baixo da camada: 441; 169 − 35 log 441 = 76,45; K 4; − 19; + 0,18
  it('polietileno de 5 mm: 441 kg/m², 62 dB', () => { const c = com('polietileno-reticulado', 5); expect(c.massa).toBeCloseTo(441, 6); expect(c.K).toBe(4); expect(c.L).toBeCloseTo(61.6, 1) })
  it('lã mineral de 20 mm 51 dB, cortiça de 20 mm 61 dB', () => { expect(com('la-mineral', 20).L).toBeCloseTo(50.6, 1); expect(com('cortica', 20).L).toBeCloseTo(60.6, 1) })
  it('paredes pesadas em baixo tiram o K; um quarto maior baixa o valor', () => { expect(com('la-mineral', 20, { paredes: 'betao200' }).K).toBe(1); expect(com('la-mineral', 20).L! - com('la-mineral', 20, { volume: 60 }).L!).toBeCloseTo(3.01, 2) })
  it('limites: comércio 50, escritórios 60; 3 dB de folga e a comparação com o número escrito', () => {
    expect(com('la-mineral', 20, { cima: 'comercio' }).limite).toBe(50); expect(de(BASE, { cima: 'comercio' }, { legal: { edificio: 'servicos', altura: 'baixa' } }).conta.limite).toBe(60)
    expect([57.4, 57.5, 60.4, 60.5].map((v) => estadoPassos(v, 60))).toEqual(['cumpre', 'junto', 'junto', 'acima'])
  })
})

describe('o que conta e o que se recusa', () => {
  it('a espessura entre dois ensaios conta como a de baixo; mais fina do que todos não tem valor', () => { expect(com('la-mineral', 25).delta).toBe(30); expect(com('la-mineral', 60).delta).toBe(33); expect(com('la-mineral', 10)).toMatchObject({ estado: 'semDelta', L: null }) })
  it('EPS, betonilha fina e duas camadas moles pedem o valor do fabricante, com fonte e só para essa camada', () => {
    expect(com('eps', 20).estado).toBe('semDelta'); expect(de([['betonilha', 40], ['la-mineral', 20], ...BASE]).conta.estado).toBe('semDelta'); expect(de([['betonilha', 40], ['cortica', 20], ...BASE]).conta.delta).toBe(20)
    expect(de([...PISO, ['polietileno-reticulado', 5], ['eps', 30], ...BASE]).conta).toMatchObject({ composta: true, estado: 'semDelta' })
    const d = { materialId: 'eps', espessura: 20, valor: 25 }; expect(com('eps', 20, { delta: d }).L).toBeNull(); expect(com('eps', 20, { delta: { ...d, fonte: 'Ficha' } }).L).toBeCloseTo(55.6, 1); expect(com('eps', 30, { delta: { ...d, fonte: 'Ficha' } }).L).toBeNull(); expect(com('la-mineral', 20, { delta: { ...d, fonte: 'Ficha' } }).delta).toBe(30)
  })
  it('uma membrana no meio não estorva; o teto suspenso não conta', () => { expect(de([...PISO, ['barreira-vapor', 1], ['la-mineral', 20], ...BASE]).conta.L).toBeCloseTo(50.6, 1); expect(de([...PISO, ['la-mineral', 20], ...BASE, ['la-mineral', 40], ['gesso-cartonado', 13]]).conta.massa).toBeCloseTo(441, 6) })
  it('laje de madeira: só com ensaio e fonte, corrigido para o volume', () => {
    const c: Camadas = [['betonilha', 50], ['la-mineral', 20], ['clt', 160]]; expect(de(c)).toMatchObject({ conta: { estado: 'outra', L: null }, opcoes: [] }); expect(de(c, { ensaio: { valor: 55 } }).conta.L).toBeNull()
    expect(de(c, { ensaio: { valor: 55, fonte: 'Ensaio' } }).conta.L).toBeCloseTo(55.18, 2)
  })
  it('laje pesada conta como 600, leve não se calcula', () => { expect(de([['betao-armado', 350]]).conta).toMatchObject({ linhaK: 600, estado: 'feito' }); expect(de([['betao-armado', 40]]).conta.estado).toBe('leve') })
  it('laje com menos do dobro do piso flutuante avisa', () => expect(relatorioPassos(de([['betonilha', 80], ['la-mineral', 20], ['betao-armado', 150]]).conta, t).avisos).toContain(t.relatorios.passos.poucaLaje))
  it('só entre dois espaços, na vertical; a direção da linha não importa', () => {
    expect(calcularPassos(doc(BASE), { ...L0, entreEspacos: undefined })).toBeNull(); expect(calcularPassos(doc(BASE), { ...L0, a: { x: -9, y: -50 }, b: { x: 900, y: -50 } })).toBeNull(); expect(calcularPassos(doc([...BASE, ['terreno', 300]]), L0)).toBeNull()
    expect(de([...PISO, ['la-mineral', 20], ...BASE], {}, { a: L0.b, b: L0.a }).conta.L).toBeCloseTo(50.6, 1)
  })
})

describe('escolher a camada', () => {
  it('a lista dá o mesmo que desenhar cada uma', () => {
    const { opcoes } = de([...PISO, ...BASE]); expect(opcoes).toHaveLength(8)
    for (const o of opcoes) { const r = usarElastica(doc([...PISO, ...BASE]), L0, o.elastica); if (!r || !('doc' in r)) throw new Error('não mudou'); const d = calcularPassos(r.doc, L0)!; expect(d.conta.L).toBeCloseTo(o.L!, 9); expect(d.opcoes.filter((x) => x.atual).map((x) => x.elastica)).toEqual([o.elastica]) }
  })
  it('troca a que existe, fica por baixo da betonilha e não mexe na laje', () => {
    const d = doc([...PISO, ['eps', 20], ...BASE]), r = usarElastica(d, L0, nova('la-mineral', 30)) as { doc: Documento }, e = r.doc.objetos[0], antes = d.objetos[0]
    if (e.tipo !== 'elemento' || antes.tipo !== 'elemento') throw new Error(); expect(e.camadas.map((c) => c.materialId)).toEqual(['madeira', 'betonilha', 'la-mineral', 'betao-armado', 'reboco']); expect(e.y).toBe(antes.y)
  })
  it('layer bloqueado, sem betonilha ou em elementos separados: não mexe', () => {
    const d = doc([...PISO, ...BASE]); expect(usarElastica({ ...d, layers: d.layers.map((l) => ({ ...l, bloqueado: true })) }, L0, nova('cortica', 10))).toEqual({ erro: 'bloqueado' })
    expect(de(BASE).opcoes).toEqual([]); expect(usarElastica(doc(BASE), L0, nova('cortica', 10))).toBeNull()
    const s: Documento = { ...d, objetos: [laje('A', 0, 500, 0, [['betonilha', 50]]), laje('B', 0, 500, -50, BASE)] }; expect(calcularPassos(s, L0)!.opcoes).toHaveLength(8); expect(usarElastica(s, L0, nova('cortica', 10))).toBeNull()
  })
  it('com betonilha de 40 mm só a cortiça tem valor', () => expect(de([['betonilha', 40], ...BASE]).opcoes.filter((o) => o.L !== null).map((o) => o.elastica.materialId)).toEqual(['cortica', 'cortica']))
  it('todos os materiais da lista existem', () => ELASTICAS.forEach((e) => expect(material(e.materialId, []).arte).toBe('isolamentos')))
})

describe('relatórios e ficheiro', () => {
  it('as parcelas somam o total e as fontes da fórmula têm ligação', () => {
    const c = com('polietileno-reticulado', 5), n = (s: string) => Number(s.replace(',', '.').replace(' ', '')), ps = parcelasPassos(c, t)
    expect(ps.reduce((s, p) => s + n(p.dB), 0)).toBeCloseTo(c.L!, 0); expect(ps.slice(0, 3).every((p) => ligacaoDe(p.fonte))).toBe(true); expect(relatorioPassos(c, t)).toMatchObject({ resultado: 'L’nT,w ≈ 62 dB', nota: 'Acima do limite: 60 dB' })
  })
  it('as exigências mostram a estimativa nas duas linhas dos passos', () => {
    const d = doc([...PISO, ['la-mineral', 20], ...BASE]), l = L0, r = relatorioExigencias(calcularExigencias(calcularTermica(d, l)!, l, calcularPassos(d, l)!.conta.L), t)
    expect(r.linhas.filter((x) => x.nome.startsWith('Passos')).map((x) => x.valores)).toEqual([['L’nT,w ≤ 60 dB', '≈ 51 dB', 'cumpre, pela estimativa'], ['L’nT,w ≤ 50 dB', '≈ 51 dB', 'acima do limite']])
  })
  it('cabe numa folha A4 e tem todas as letras, em todos os casos', () => {
    const casos: Camadas[] = [[...PISO, ...BASE], [...PISO, ['la-mineral', 25], ...BASE], [...PISO, ['eps', 20], ...BASE], [['clt', 160]], BASE, [['betao-armado', 40]]]
    for (const c of casos) { const d = doc(c), f = comporRelatorios(d, calcularTermica(d, L0)!, [relatorioPassos(de(c).conta, t)], t, new Date(0)); expect(f.semLetra).toEqual([]); expect(f.paginas).toHaveLength(1) }
  })
  it('nenhum modelo rebenta, com a linha de pé', () => { for (const m of modelos) { const d = m.criar({}, t); for (const l of d.linhas ?? []) { const r = calcularPassos(d, { ...l, entreEspacos: true }); if (r) relatorioPassos(r.conta, t) } } })
  it('guarda-se no ficheiro e recusa valores estranhos', () => {
    const passos: Passos = { cima: 'comercio', paredes: 'betao200', volume: 45, delta: { valor: 25, fonte: 'Ficha', materialId: 'eps', espessura: 20 }, ensaio: { valor: 55 } }, d = { ...doc(BASE), linhas: [{ ...L0, passos }] }, s = escreverProjeto(projetoDe(d)), r = lerProjeto(s)
    expect('projeto' in r && r.projeto.detalhes[0].linhas![0].passos).toEqual(passos); expect(lerProjeto(s.replace('"volume": 45', '"volume": 9999'))).toHaveProperty('erro'); expect(lerProjeto(s.replace('"betao200"', '"palha"'))).toHaveProperty('erro')
  })
})
