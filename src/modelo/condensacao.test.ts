import { describe, expect, it } from 'vitest'
import { t } from '../textos'
import { espessuraBarreira, porBarreira, tirarBarreira } from './barreiraVapor'
import { criarSituacao, desenhosDe, ligacoes } from './catalogo'
import { CLIMAS } from './clima'
import { BARREIRA, calcularCondensacao, saturacao } from './condensacao'
import { caixaFormas } from './desenho'
import { ALTURA_GLASER, formasGlaser } from './diagramaGlaser'
import { documentoVazio } from './exemplo'
import { formularioDe, lerFormulario, lerMaterial } from './fichaMaterial'
import { escreverProjeto, lerProjeto } from './ficheiro'
import { material } from './materiais'
import { laje, parede, ret } from './modelos/pecasModelo'
import { projetoDe } from './projeto'
import { relatorioCondensacao } from './relatorioCondensacao'
import { calcularTermica } from './termica'
import type { Documento, LinhaCalculo, Vapor } from './tipos'

type L = [string, number][]
const DENTRO: L = [['reboco', 15], ['tijolo', 150], ['cortica', 60], ['reboco', 15]], FORA: L = [['reboco-armado', 8], ['cortica', 60], ['tijolo', 150], ['reboco', 15]]
const linha: LinhaCalculo = { id: 'l', a: { x: -20, y: 100 }, b: { x: 900, y: 100 } }
const doc = (l: L): Documento => ({ ...documentoVazio('x'), objetos: [parede('P', 0, 0, 500, l)], linhas: [linha] })
const calc = (d: Documento, vapor: Vapor = { local: 'braganca', uso: 55 }, extra: Partial<LinhaCalculo> = {}) => { const l = { ...linha, ...extra, vapor }; return calcularCondensacao(calcularTermica(d, l)!, l) }
const rel = (d: Documento, vapor?: Vapor, extra?: Partial<LinhaCalculo>) => relatorioCondensacao(calc(d, vapor, extra), t)

describe('diagrama de Glaser conferido à mão', () => {
  it('saturação: 611 Pa a 0 °C e 2337 Pa a 20 °C, e a fórmula do gelo abaixo de zero', () => { expect(saturacao(0)).toBeCloseTo(610.5, 6); expect(saturacao(20)).toBeCloseTo(2337, 0); expect(saturacao(-5)).toBeCloseTo(401.2, 0) })
  it('isolamento por dentro em Bragança: temperaturas e pressões nas faces, e risco entre o tijolo e a cortiça', () => {
    const c = calc(doc(DENTRO)), faces = c.camadas.map((_, i) => c.pontos.filter((p) => p.camada === i).at(-1)!)
    const mao = [[5.306, 890.7, 783.2], [8.379, 1100.2, 1169.5], [18.885, 2180.4, 1246.7], [18.976, 2192.8, 1285.3]]
    faces.forEach((f, i) => { expect(f.temperatura).toBeCloseTo(mao[i][0], 2); expect(Math.abs(f.saturacao - mao[i][1])).toBeLessThan(0.1); expect(Math.abs(f.pressao - mao[i][2])).toBeLessThan(0.1) })
    expect(c.sd).toBeCloseTo(2.1, 9); expect(c.risco).toEqual([1, 2]); expect(c.fator).toBeCloseTo(0.8695, 3); expect(c.fatorMinimo).toBeCloseTo(0.6083, 3)
  })
  it('em Lisboa a mesma parede não condensa; por fora e na caixa de ar também não', () => {
    expect(calc(doc(DENTRO), { local: 'lisboa', uso: 55 }).risco).toEqual([]); expect(calc(doc(FORA)).risco).toEqual([])
    const dupla = { ...documentoVazio('x'), objetos: [parede('A', 0, 0, 500, [['reboco', 15], ['tijolo', 150]]), parede('B', 195, 0, 500, [['xps', 40], ['tijolo', 110], ['reboco', 15]])] }, c = calc(dupla)
    expect(c.camadas[2]).toMatchObject({ material: null, mu: 1, sd: 0.03, R: 0.18 }); expect(c.estado).toBe('feito'); expect(c.risco).toEqual([])
  })
  it('a barreira mínima chega e um pouco menos já não chega', () => {
    for (const uso of [55, 62, 70] as const) {
      const c = calc(doc(DENTRO), { local: 'braganca', uso }), sd = c.barreiraMinima!
      // Papel de μ = 1000 com a espessura que dá esse Sd
      const papel = (s: number) => { const m = { ...material('barreira-vapor', []), id: 'meu-papel', propriedades: { condutibilidade: { valor: 1000, fonte: 'x', revisao: '2026-01-01' }, difusao: { valor: 1000, fonte: 'x', revisao: '2026-01-01' } } }; return calc({ ...doc([...DENTRO.slice(0, 3), ['meu-papel', s], DENTRO[3]]), materiais: [m] }, { local: 'braganca', uso }) }
      expect(papel(sd + 0.02).risco).toEqual([]); expect(papel(sd - 0.05).risco.length).toBeGreaterThan(0)
    }
  })
  it('um intervalo de μ usa o valor mais baixo e avisa se com o mais alto houver risco', () => {
    const com = (ate?: number) => { const m = { ...material('reboco', []), id: 'meu-r', propriedades: { condutibilidade: { valor: 1.3, fonte: 'x', revisao: '2026-01-01' }, difusao: { valor: 10, fonte: 'x', revisao: '2026-01-01', ...(ate ? { ate } : {}) } } }; return { ...doc([['meu-r', 15], ...FORA.slice(1)]), materiais: [m] } }
    expect(calc(com()).riscoNoMaximo).toBe(false); const c = calc(com(1000)); expect(c.risco).toEqual([]); expect(c.riscoNoMaximo).toBe(true); expect(rel(com(1000)).resultado).toBe('Pode condensar em janeiro')
  })
  it('chapa impermeável por fora condensa e nenhuma barreira chega; duas não se calculam', () => {
    const metal = (l: L) => ({ ...doc(l), materiais: [{ ...material('zinco', []), id: 'meu-z', propriedades: { condutibilidade: { valor: 110, fonte: 'x', revisao: '2026-01-01' }, difusao: { valor: Infinity, fonte: 'x', revisao: '2026-01-01' } } }] })
    const c = calc(metal([['meu-z', 1], ['cortica', 60], ['reboco', 15]])); expect(c.risco.length).toBeGreaterThan(0); expect(c.barreiraMinima).toBeNull(); expect(c.pontos.every((p) => Number.isFinite(p.pressao))).toBe(true)
    expect(rel(metal([['meu-z', 1], ['cortica', 60], ['reboco', 15]])).avisos.join()).toContain('não chega')
    expect(calc(metal([['meu-z', 1], ['cortica', 60], ['meu-z', 1]])).estado).toBe('impermeaveis')
  })
})

describe('quando não há diagrama', () => {
  it.each([
    ['terreno', doc([['terreno', 300], ['betao-armado', 200]]), undefined, undefined], ['entreEspacos', doc(FORA), undefined, { entreEspacos: true }], ['faltam', doc([['pedra', 300], ['reboco', 15]]), undefined, undefined],
    ['semClima', doc(FORA), { local: 'outro', uso: 55 }, undefined], ['semClima', doc(FORA), { local: 'outro', uso: 55, outro: { temperatura: 20, humidade: 50, fonte: 'x' } }, undefined], ['semClima', doc(FORA), { local: 'outro', uso: 55, outro: { temperatura: 5, humidade: 50 } }, undefined],
  ] as [string, Documento, Vapor | undefined, Partial<LinhaCalculo> | undefined][])('%s', (estado, d, v, extra) => {
    const c = calc(d, v, extra), r = rel(d, v, extra); expect(c.estado).toBe(estado); expect(c.pontos).toEqual([]); expect(r.diagrama).toBeUndefined(); expect(r.resultado).toBe('Diagrama por fazer'); expect(r.avisos).toHaveLength(1); expect(JSON.stringify(r)).not.toMatch(/NaN|undefined|Infinity/)
  })
  it('o clima próprio serve, com fonte', () => expect(calc(doc(DENTRO), { local: 'outro', uso: 55, outro: { temperatura: -5, humidade: 90, fonte: 'Estação' } })).toMatchObject({ estado: 'feito', risco: [0, 1, 2] }))
})

describe('barreira no desenho', () => {
  it('põe a folha do lado de dentro do isolamento, sem mudar as outras camadas nem o U, e tira-a', () => {
    const d = doc(DENTRO), m = porBarreira(d, linha); if (!m || !('doc' in m)) throw new Error('sem barreira')
    const c = calc(m.doc), antes = calcularTermica(d, linha)!
    expect(c.camadas.map((k) => [k.material!.id, k.espessura])).toEqual([['reboco', 15], ['tijolo', 150], ['cortica', 60], [BARREIRA, 0.2], ['reboco', 15]])
    expect(c.camadas[3].sd).toBeCloseTo(20, 9); expect(c.risco).toEqual([]); expect(calcularTermica(m.doc, linha)!.U).toBeCloseTo(antes.U!, 3); expect(tirarBarreira(m.doc, linha)).toEqual({ doc: d }); expect(tirarBarreira(d, linha)).toBeNull()
  })
  it('na cobertura fica por baixo do isolamento, e ao contrário numa linha marcada da direita para a esquerda', () => {
    const l = { ...linha, a: { x: 100, y: 200 }, b: { x: 100, y: -600 } }, d = { ...documentoVazio('x'), objetos: [laje('L', 0, 500, 0, [['cortica', 60], ['betao-armado', 200]])] }, m = porBarreira(d, l) as { doc: Documento }
    expect(calcularTermica(m.doc, l)!.camadas.map((k) => [k.material!.id, k.espessura])).toEqual([['cortica', 60], [BARREIRA, 0.2], ['betao-armado', 200]])
    const v = { a: linha.b, b: linha.a }, e = porBarreira(doc([...DENTRO].reverse()), v) as { doc: Documento }
    expect(calcularTermica(e.doc, { id: 'l', ...v })!.camadas.map((k) => k.material!.id)).toEqual(['reboco', 'tijolo', 'cortica', BARREIRA, 'reboco'])
  })
  it('interrompe-se onde outra peça corta o isolamento; layer bloqueado não muda; sem isolamento não há barreira', () => {
    const d = { ...doc(DENTRO), objetos: [...doc(DENTRO).objetos, ret('betao-armado', 100, 200, 600, 300)] }, m = porBarreira(d, linha) as { doc: Documento }
    expect(m.doc.objetos.filter((o) => 'materialId' in o && o.materialId === BARREIRA)).toMatchObject([{ y: 0, altura: 200 }, { y: 300, altura: 200 }])
    expect(porBarreira({ ...d, layers: d.layers.map((l) => ({ ...l, bloqueado: true })) }, linha)).toEqual({ erro: 'bloqueado' }); expect(porBarreira(doc([['tijolo', 150]]), linha)).toBeNull()
  })
  it('em Bragança, todos os desenhos do catálogo têm diagrama, e a barreira resolve os que condensam', () => {
    const semDiagrama: string[] = [], risco: string[] = []; let tortas = 0
    for (const l of ligacoes) for (const { escolha } of desenhosDe(l)) {
      const d = criarSituacao(l, escolha, t), li = { ...d.linhas![0], vapor: { local: 'braganca', uso: 55 as const } }, q = calcularTermica(d, li)!, c = calcularCondensacao(q, li)
      if (c.estado !== 'feito') semDiagrama.push(...c.camadas.filter((k) => k.R === null).map((k) => k.material!.id))
      if (!c.risco.length) continue
      risco.push(l.id); const m = porBarreira(d, li, espessuraBarreira(c.barreiraMinima!, [])!)
      // Nas três coberturas com parede de madeira ou de aço leve, a linha passa onde o isolamento não tem face direita
      if (!m) { tortas++; continue }
      expect('doc' in m && 'doc' in m && calcularCondensacao(calcularTermica(m.doc, li)!, li), `${l.id} ${JSON.stringify(escolha)}`).toMatchObject({ risco: [], riscoNoMaximo: false })
    }
    expect(semDiagrama).toEqual([]); expect(risco).toHaveLength(26); expect(tortas).toBe(3)
    expect([1, 20, 24.65, 50, 51].map((x) => espessuraBarreira(x, []))).toEqual([0.2, 0.2, 0.3, 0.5, null])
  })
  it('serve em todos os desenhos do catálogo com isolamento na linha', () => {
    let n = 0
    for (const l of ligacoes) for (const { escolha } of desenhosDe(l)) {
      const d = criarSituacao(l, escolha, t), li = d.linhas![0], antes = calcularTermica(d, li)!, m = porBarreira(d, li)
      if (!m || !('doc' in m)) continue
      n++
      const depois = calcularTermica(m.doc, li)!.camadas, i = depois.findIndex((k) => k.material?.id === BARREIRA)
      expect(depois[i - 1].material!.arte).toBe('isolamentos'); expect(depois.filter((_, j) => j !== i).map((k) => k.material?.id)).toEqual(antes.camadas.map((k) => k.material?.id))
      expect(tirarBarreira(m.doc, li)).toEqual({ doc: d })
    }
    expect(n).toBeGreaterThan(150)
  })
})

it('o diagrama cabe no quadro nos dois eixos, também com muitas camadas finas e abaixo de zero', () => {
  const muitas = doc([...Array.from({ length: 12 }, () => ['reboco', 3] as [string, number]), ['cortica', 400], ['reboco', 5]]), frio: Vapor = { local: 'outro', uso: 70, outro: { temperatura: -12, humidade: 90, fonte: 'x' } }
  for (const c of [calc(doc(DENTRO)), calc(muitas, frio)]) for (const altura of [ALTURA_GLASER, 62]) for (const eixo of ['real', 'sd'] as const) { const f = formasGlaser(c, 182, eixo, t, altura), q = caixaFormas(f)!; expect(q.x1).toBeGreaterThanOrEqual(0); expect(q.x2).toBeLessThanOrEqual(182); expect(q.y2).toBeLessThanOrEqual(0.5); expect(q.y1).toBeGreaterThanOrEqual(-altura); expect(JSON.stringify(f).replace(/"layer":null/g, '')).not.toContain('null') }
})

describe('guardar', () => {
  const com = (vapor: unknown) => { const p = projetoDe({ ...doc(FORA), linhas: [{ ...linha, vapor: vapor as Vapor }] }); return { p, lido: lerProjeto(escreverProjeto(p)) } }
  it('o clima vai no ficheiro e o que não é válido é recusado', () => {
    for (const v of [{ local: 'porto', uso: 62 }, { local: 'outro', uso: 55, outro: { temperatura: -2, humidade: 90, fonte: 'Estação' } }, { local: 'outro', uso: 55, outro: {} }]) { const { p, lido } = com(v); expect(lido).toEqual({ projeto: p }) }
    for (const v of [{ local: 'marte', uso: 55 }, { local: 'porto', uso: 99 }, { local: 'outro', uso: 55, outro: { humidade: 140 } }]) expect(com(v).lido).toMatchObject({ erro: 'invalido' })
  })
  it('μ infinito guarda-se como null e lê-se do formulário', () => {
    const base = { ...material('zinco', []), id: 'meu-1' }, m = lerMaterial(base, 'm'); expect(m.propriedades.difusao!.valor).toBe(Infinity); expect(lerMaterial(JSON.parse(JSON.stringify(m)), 'm')).toEqual(m)
    const f = formularioDe(m); expect(f.propriedades.difusao.valor).toBe('∞'); expect(lerFormulario(f, m, '2027-01-01')).toEqual({ material: m })
    const x = lerMaterial({ ...material('xps', []), id: 'meu-2' }, 'm'); expect(x.propriedades.difusao).toMatchObject({ valor: 100, ate: 220 })
  })
})
it('20 climas com 12 meses plausíveis', () => { expect(CLIMAS).toHaveLength(20); for (const c of CLIMAS) { expect(c.temperaturas).toHaveLength(12); expect(c.humidades).toHaveLength(12); expect(c.temperaturas[0]).toBeLessThan(c.temperaturas[6]); expect(c.humidades.every((h) => h > 40 && h < 95)).toBe(true) } })
