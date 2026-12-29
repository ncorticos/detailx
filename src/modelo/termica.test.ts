import { describe, expect, it } from 'vitest'
import { t } from '../textos'
import { documentoVazio } from './exemplo'
import { escreverProjeto, lerProjeto } from './ficheiro'
import { ligacaoDe } from './fontes'
import { lerMaterial } from './fichaMaterial'
import { material, materiais, type Material } from './materiais'
import { modelos } from './modelos'
import { laje, parede, ret } from './modelos/pecasModelo'
import { remodelar } from './modelos/remodelar'
import { projetoDe } from './projeto'
import { atravessar, calcularTermica, fluxoDe, resistenciaCaixa } from './termica'
import type { Documento, LinhaCalculo, Objeto } from './tipos'

const doc = (...objetos: Objeto[]): Documento => ({ ...documentoVazio('x'), objetos })
const linha = (x1: number, y1: number, x2: number, y2: number, extra: Partial<LinhaCalculo> = {}): LinhaCalculo => ({ id: 'l', a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, ...extra })
const doModelo = (id: string, medidas = {}, materiais_ = {}) => { const d = modelos.find((m) => m.id === id)!.criar(medidas, t, materiais_); return calcularTermica(d, d.linhas![0])! }
const nomes = (c: { material: Material | null; espessura: number }[]) => c.map((x) => [x.material?.id ?? null, x.espessura])

describe('U-value conferido à mão', () => {
  it('parede com tijolo de 150: 0,13 + 0,008/1,8 + 0,08/0,045 + 0,39 + 0,015/1,3 + 0,04 = 2,3538', () => {
    const r = doModelo('parede', { alvenaria: 150 })
    expect(nomes(r.camadas)).toEqual([['reboco-armado', 8], ['cortica', 80], ['tijolo', 150], ['reboco', 15]])
    expect(r.total).toBeCloseTo(2.35376, 4); expect(r.U).toBeCloseTo(0.42485, 4); expect(r.faltam).toEqual([])
  })
  it('exemplo do Guia SCE, p. 16 e 17: ΣR = 2,72', () => {
    const r = calcularTermica(doc(parede('P', 0, 0, 500, [['reboco-armado', 10], ['cortica', 100], ['bloco-leve', 200], ['ceramico', 9]])), linha(-20, 100, 400, 100))!
    expect(r.soma).toBeCloseTo(2.7247, 4); expect(Math.round(r.soma * 100) / 100).toBe(2.72)
  })
  it('exemplo do Guia SCE, p. 25: Rf = 1,22', () => {
    const r = calcularTermica(doc(laje('L', 0, 500, 0, [['ceramico', 13], ['betonilha', 40], ['xps', 40], ['betao-armado', 200]])), linha(100, -400, 100, 50))!
    expect(r.soma).toBeCloseTo(1.2219, 4); expect(r.fluxo).toBe('descendente'); expect(r.rsi).toBe(0.17)
  })
  it('cobertura: 0,10 + 0,05/2 + 0,003/0,22 + 0,1/0,037 + 0,004/0,23 + 0,06/1,3 + 0,2/2 + 0,015/1,3 + 0,04 = 3,0564', () => {
    const r = doModelo('cobertura')
    expect(nomes(r.camadas)).toEqual([['brita', 50], ['geotextil', 3], ['xps', 100], ['membrana-betuminosa', 4], ['betonilha', 60], ['betao-armado', 200], ['reboco', 15]])
    expect(r.fluxo).toBe('ascendente'); expect(r.total).toBeCloseTo(3.0564, 3); expect(r.faltam).toEqual([])
  })
})

describe('camadas atravessadas', () => {
  const p = parede('P', 0, 0, 500, [['reboco-armado', 10], ['cortica', 80], ['tijolo', 150]])
  it('a linha vai até às duas faces, e o sentido manda na ordem', () => {
    const r = atravessar(doc(p), linha(100, 50, 120, 50))!
    expect(r.trocos.map((x) => x.espessura)).toEqual([10, 80, 150]); expect([r.de, r.ate]).toEqual([{ x: 0, y: 50 }, { x: 240, y: 50 }])
    expect(atravessar(doc(p), linha(120, 50, 100, 50))!.trocos.map((x) => x.materialId)).toEqual(['tijolo', 'cortica', 'reboco-armado'])
  })
  it('conta o que está à vista e não o que fica tapado', () => expect(atravessar(doc(p, ret('xps', 30, 0, 50, 500)), linha(-5, 50, 300, 50))!.trocos).toEqual([
    { materialId: 'reboco-armado', espessura: 10 }, { materialId: 'cortica', espessura: 20 }, { materialId: 'xps', espessura: 20 }, { materialId: 'cortica', espessura: 40 }, { materialId: 'tijolo', espessura: 150 }]))
  it('aresta tapada não divide a camada', () => expect(atravessar(doc(ret('xps', 5, 0, 20, 90), p), linha(-5, 50, 300, 50))!.trocos).toHaveLength(3))
  it('uma caixa de ar a meio conta como não ventilada; um vazio ao lado fica de fora', () => {
    const d = doc(p, ret('tijolo', 270, 0, 380, 500))
    const r = calcularTermica(d, linha(-5, 50, 400, 50))!
    expect(r.camadas[3]).toMatchObject({ material: null, espessura: 30, R: 0.18 }); expect(r.camadas[4].R).toBe(0.27)
    expect(atravessar(d, linha(-5, 50, 200, 50))!.trocos).toHaveLength(3)
  })
  it('caixa de ar: valores da tabela 24 do Manual SCE, interpolados entre linhas', () => {
    expect([4, 5, 10, 15, 25, 50, 300].map((e) => resistenciaCaixa(e, 'horizontal'))).toEqual([0, 0.11, 0.15, 0.17, 0.18, 0.18, 0.18])
    expect([5, 15, 25, 100].map((e) => resistenciaCaixa(e, 'ascendente'))).toEqual([0.11, 0.16, 0.16, 0.16]); expect([15, 25, 50, 100, 300].map((e) => resistenciaCaixa(e, 'descendente'))).toEqual([0.17, 0.19, 0.21, 0.22, 0.23])
    expect(resistenciaCaixa(20, 'horizontal')).toBeCloseTo(0.175, 6); expect(resistenciaCaixa(301, 'horizontal')).toBeNull()
  })
  it('em cima da junta entre duas peças não perde camadas', () => expect(atravessar(doc(ret('xps', 0, 0, 50, 100), ret('xps', 0, 100, 50, 200)), linha(-5, 100, 60, 100))!.trocos).toEqual([{ materialId: 'xps', espessura: 50 }]))
  it('sem material não há conta; layer oculto não conta', () => {
    expect(atravessar(doc(p), linha(-5, 900, 300, 900))).toBeNull(); expect(calcularTermica(doc(), linha(0, 0, 9, 0))).toBeNull()
    const d = doc(p); expect(atravessar({ ...d, layers: d.layers.map((l) => ({ ...l, visivel: false })) }, linha(-5, 50, 300, 50))).toBeNull()
  })
})

describe('limites da conta', () => {
  it('tijolo de 220 tem valor no ITE 50; o de 180 não existe em nenhuma fonte', () => {
    const r = doModelo('parede'), d = modelos[0].criar({ alvenaria: 180 }, t), q = calcularTermica(d, d.linhas![0])!
    expect(r.faltam).toEqual([]); expect(r.U).toBeCloseTo(1 / (0.17 + 0.008 / 1.8 + 0.08 / 0.045 + 0.52 + 0.015 / 1.3), 6); expect(q.faltam).toMatchObject([{ espessura: 180, falta: 'outraEspessura' }]); expect(q.U).not.toBeNull()
  })
  it('produtos portugueses: vale o que o fabricante declara, e só nas espessuras dele', () => {
    const c = (id: string, e: number) => calcularTermica(doc(ret(id, 0, 0, e, 100)), linha(-5, 50, e + 5, 50))!.camadas[0], R = (id: string, e: number) => c(id, e).R
    expect(R('bloco-termoacustico', 315)).toBe(1.79); expect(R('bloco-termoacustico', 250)).toBeNull(); expect([150, 200, 250, 300].map((e) => R('bloco-termico', e))).toEqual([0.61, 0.84, 0.91, 0.95])
    expect(R('tijolo-termico', 240)).toBe(1.07); expect(R('bloco-canhamo', 250)).toBeCloseTo(3.62, 2); expect(c('bloco-termoacustico', 315).fonte!.fonte).toContain('U de 0,51')
    expect(['clt-leve', 'clt', 'clt-denso', 'clt-criptomeria', 'brita', 'areia', 'fibrocimento'].map((id) => material(id, []).propriedades.condutibilidade!.valor)).toEqual([0.13, 0.15, 0.18, 0.12, 2, 2, 0.46])
  })
  it('sem nenhum valor não mostra U', () => expect(calcularTermica(doc(ret('banda-resiliente', 0, 0, 6, 100)), linha(-5, 50, 9, 50))!.U).toBeNull())
  it('em contacto com o terreno não mostra U', () => {
    const d = modelos.find((m) => m.id === 'fundacao')!.criar({}, t), r = calcularTermica(d, linha(500, -300, 500, 50))!
    expect(r.terreno).toBe(true); expect(r.U).toBeNull(); expect(r.soma).toBeGreaterThan(2)
  })
  it('entre dois espaços interiores usa Rsi dos dois lados', () => {
    const r = calcularTermica(doc(ret('tijolo', 0, 0, 110, 100)), linha(-5, 50, 200, 50, { entreEspacos: true }))!
    expect(r.total).toBeCloseTo(0.13 + 0.27 + 0.13, 6)
  })
  it('fluxo pelo lado de fora', () => { expect(fluxoDe(linha(0, 9, 0, 0))).toBe('ascendente'); expect(fluxoDe(linha(0, 0, 0, 9))).toBe('descendente'); expect(fluxoDe(linha(9, 0, 0, 0))).toBe('horizontal') })
  it('valor para a espessura inteira ganha à condutibilidade', () => {
    const f = { fonte: 'Fictícia', revisao: '2026-01-01' }
    const m = lerMaterial({ ...material('tijolo', []), id: 'meu-t', propriedades: { condutibilidade: { valor: 1, ...f } }, resistencias: [{ espessura: 220, valor: 0.9, ...f }] }, 'm')
    const de = (l: number) => calcularTermica({ ...doc(ret('meu-t', 0, 0, l, 100)), materiais: [m] }, linha(-5, 50, 300, 50))!.camadas[0]
    expect(de(220)).toMatchObject({ R: 0.9 }); expect(de(220).condutibilidade).toBeUndefined(); expect(de(100)).toMatchObject({ R: 0.1, condutibilidade: 1 })
  })
})

describe('linhas no projeto', () => {
  it('cada modelo com linha dá a parede ou cobertura completa', () => {
    expect(doModelo('caixilho').camadas).toHaveLength(4); expect(doModelo('fundacao').camadas).toHaveLength(4)
    expect(modelos.find((m) => m.id === 'banho')!.criar({}, t).linhas).toBeUndefined()
  })
  it('acompanha as medidas mudadas por frase', () => {
    const d = modelos[0].criar({}, t), r = remodelar(d, { isolamento: 160, alvenaria: 150 }, { isolamento: 'xps' }, t)!.doc
    expect(nomes(calcularTermica(r, r.linhas![0])!.camadas)).toEqual([['reboco-armado', 8], ['xps', 160], ['tijolo', 150], ['reboco', 15]])
  })
  it('guarda e abre; recusa linhas tortas', () => {
    const p = projetoDe(modelos[0].criar({}, t)); expect(lerProjeto(escreverProjeto(p))).toEqual({ projeto: p })
    const com = (b: object) => { const q = structuredClone(p); Object.assign(q.detalhes[0].linhas![0], { b }); return lerProjeto(escreverProjeto(q)) }
    expect(com({ x: 100, y: 251 })).toEqual({ erro: 'invalido', onde: 'detalhes[0].linhas[0].b' }); expect(com({ x: 10, y: 250 })).toMatchObject({ erro: 'invalido' })
  })
  it('o ITE 50 preenche o que o Guia não traz, e o catálogo espanhol só o que falta aos dois', () => {
    const l = (id: string) => material(id, []).propriedades.condutibilidade!
    expect(Object.fromEntries(['osb', 'la-mineral', 'eps', 'pir', 'madeira', 'madeira-lamelada', 'bloco-betao', 'bloco-leve', 'betao-leve'].map((id) => [id, l(id).valor]))).toEqual({ osb: 0.13, 'la-mineral': 0.045, eps: 0.042, pir: 0.04, madeira: 0.15, 'madeira-lamelada': 0.15, 'bloco-betao': 1.18, 'bloco-leve': 0.45, 'betao-leve': 1.05 })
    expect(l('la-mineral').fonte).toMatch(/^ITE 50 do LNEC .*quadro I\.1, p\. I\.3 \(.*de 0,040 a 0,045: conta o mais alto\)$/)
    expect(materiais.filter((m) => m.propriedades.condutibilidade?.fonte.includes('CTE')).map((m) => m.id)).toEqual(['terra-vegetal', 'bloco-betao', 'bloco-leve', 'polietileno-reticulado', 'membrana-drenante', 'telha']); expect(l('contraplacado').valor).toBe(0.17); expect(l('mdf').valor).toBe(0.18); expect(l('membrana-pvc').valor).toBe(0.14)
    const R = (id: string, e: number) => calcularTermica(doc(ret(id, 0, 0, e, 100)), linha(-5, 50, e + 5, 50))!.camadas[0].R
    expect(R('bloco-leve', 200)).toBe(0.49); expect(R('bloco-leve', 90)).toBeCloseTo(0.2, 6); expect(R('tijolo-macico', 240)).toBe(0.17); expect(R('tijolo-macico', 220)).toBeNull()
  })
  it('todos os valores genéricos têm fonte com ligação', () => {
    const v = materiais.flatMap((m) => [...Object.values(m.propriedades), ...(m.resistencias ?? [])]); expect(v).toHaveLength(203)
    v.forEach((p) => { expect(ligacaoDe(p.fonte)).toMatch(/^https?:/); expect(p.valor).toBeGreaterThan(0) }); expect(ligacaoDe('Ficha técnica')).toBeNull()
  })
})
