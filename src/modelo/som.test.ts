import { describe, expect, it } from 'vitest'
import { t } from '../textos'
import { documentoVazio } from './exemplo'
import { lerMaterial } from './fichaMaterial'
import { ligacaoDe } from './fontes'
import { material, type Material } from './materiais'
import { modelos } from './modelos'
import { parede } from './modelos/pecasModelo'
import { relatorioSom } from './relatorioSom'
import { calcularSom, leiDaMassa } from './som'

const linha = { id: 'l', a: { x: -5, y: 50 }, b: { x: 900, y: 50 } }
const de = (camadas: [string, number][], proprios: Material[] = []) => calcularSom({ ...documentoVazio('x'), objetos: [parede('P', 0, 0, 100, camadas)], materiais: proprios }, linha)!
const doModelo = (id: string, medidas = {}) => { const d = modelos.find((m) => m.id === id)!.criar(medidas, t); return calcularSom(d, d.linhas![0])! }
const fora = (r: ReturnType<typeof de>) => r.camadas.map((c) => c.fora ?? (c.falta ? 'falta' : 'conta'))

describe('som conferido à mão', () => {
  it('lei da massa: 100 kg/m² dá 38,2 e 1000 dá 71; aos 150 vale a primeira expressão', () => { expect(leiDaMassa(100)).toBeCloseTo(38.2, 9); expect(leiDaMassa(1000)).toBeCloseTo(71, 9); expect(leiDaMassa(150)).toBeCloseTo(41.12, 2); expect(leiDaMassa(150.001)).toBeCloseTo(40.93, 2) })
  it('tijolo de 150: 0,15 × 575 + 0,015 × 1800 = 113,25 kg/m², 39,1 dBA', () => { const r = doModelo('parede', { alvenaria: 150 }); expect(r.massa).toBeCloseTo(113.25, 6); expect(r.RA).toBeCloseTo(39.1, 1); expect(fora(r)).toEqual(['outraFolha', 'isolamento', 'conta', 'conta']) })
  it('tijolo de 220: 126,5 + 27 = 153,5 kg/m², 41,3 dBA', () => { const r = doModelo('parede'); expect(r.massa).toBeCloseTo(153.5, 6); expect(r.RA).toBeCloseTo(41.29, 2) })
  it('cobertura: a brita e o XPS ficam de fora, a membrana não separa; 144 + 460 + 27 = 631', () => { const r = doModelo('cobertura'); expect(r.massa).toBeCloseTo(631, 6); expect(r.RA).toBeCloseTo(63.7, 1); expect(fora(r).slice(-4)).not.toContain('outraFolha') })
})

describe('que folha conta', () => {
  it('parede dupla: só o pano mais pesado', () => {
    expect(fora(de([['tijolo', 110], ['la-mineral', 40], ['tijolo', 150]]))).toEqual(['outraFolha', 'isolamento', 'conta'])
    const d = { ...documentoVazio('x'), objetos: [parede('A', 0, 0, 100, [['tijolo', 150]]), parede('B', 200, 0, 100, [['tijolo', 110]])] }; expect(fora(calcularSom(d, linha)!)).toEqual(['conta', 'vazio', 'outraFolha'])
  })
  it('um pano mais grosso sem massa não se troca pelo mais fino', () => { const r = de([['tijolo', 110], ['la-mineral', 40], ['tijolo-macico', 220]]); expect(fora(r)).toEqual(['outraFolha', 'isolamento', 'falta']); expect(r.RA).toBeNull() })
  it('falta uma camada da folha: não há estimativa, mesmo com as outras conhecidas', () => {
    const r = de([['tijolo', 150], ['gesso-cartonado', 13]]); expect(r).toMatchObject({ massa: null, RA: null })
    expect(relatorioSom(r, t)).toMatchObject({ resultado: 'RA por calcular', totais: ['', '', ''], avisos: [expect.stringContaining('Falta 1 valor: Gesso cartonado (13 mm).')] })
  })
  it('só isolamento ou contra o terreno: explica e não calcula', () => {
    expect(relatorioSom(de([['xps', 100]]), t).avisos).toEqual([t.relatorios.som.semFolha])
    const r = relatorioSom(de([['terreno', 300], ['betao-armado', 200]]), t); expect(r.resultado).toBe('RA por calcular'); expect(r.avisos).toEqual([t.relatorios.som.terreno])
  })
  it('a massa volúmica do material ganha à do registo de carbono', () => {
    const c = { valor: 1, por: 'm³', massaVolumica: 500, fonte: 'F', revisao: '2026-01-01' }, meu = (p: object) => lerMaterial({ ...material('tijolo', []), id: 'meu-t', propriedades: { carbono: c, ...p } }, 'm')
    expect(de([['meu-t', 100]], [meu({})]).massa).toBeCloseTo(50, 9); expect(de([['meu-t', 100]], [meu({ massaVolumica: { valor: 1000, fonte: 'G', revisao: '2026-01-01' } })]).massa).toBeCloseTo(100, 9)
  })
})

it('relatório: número arredondado, conta à vista, fonte ligada e nunca como ensaio', () => {
  const r = relatorioSom(doModelo('parede'), t)
  expect(r.resultado).toBe('RA ≈ 41 dBA'); expect(r.nota).toContain('Não é um ensaio'); expect(r.formula).toEqual(['m = Σ (espessura × massa volúmica) = 126,5 + 27,0 = 153,5 kg/m²', 'm > 150 kg/m²: RA = 36,5 × log m - 38,5 = 41,3 dBA'])
  expect(r.fonteFormula!.ligacao).toMatch(/DBHR\.pdf$/); expect(r.linhas[2].ligacao).toBe(ligacaoDe(material('tijolo', []).propriedades.massaVolumica!.fonte)); expect(r.exclusoes).toContain(t.relatorios.som.alema)
})
