import { describe, expect, it } from 'vitest'
import { t } from '../textos'
import { escreverBiblioteca, lerBiblioteca } from './biblioteca'
import { calcularCarbono } from './carbono'
import { documentoVazio } from './exemplo'
import { formularioDe, lerFormulario, lerMaterial, type CamposCarbono } from './fichaMaterial'
import { ligacaoDe } from './fontes'
import { material, materiais, type Material } from './materiais'
import { modelos } from './modelos'
import { parede } from './modelos/pecasModelo'
import { ligacaoRegisto, REGISTOS } from './registosCarbono'
import { relatorioCarbono } from './relatorioCarbono'
import type { LinhaCalculo } from './tipos'

const linha: LinhaCalculo = { id: 'l', a: { x: -5, y: 50 }, b: { x: 900, y: 50 } }
const de = (camadas: [string, number][], proprios: Material[] = []) => calcularCarbono({ ...documentoVazio('x'), objetos: [parede('P', 0, 0, 100, camadas)], materiais: proprios }, linha)!
const f = { fonte: 'Fictícia', revisao: '2026-01-01' }
const meu = (carbono?: object, massa?: number) => lerMaterial({ ...material('tijolo', []), id: 'meu-t', propriedades: { ...(carbono ? { carbono: { ...f, ...carbono } } : {}), ...(massa ? { massaVolumica: { valor: massa, ...f } } : {}) } }, 'm')
const doModelo = (id: string) => { const d = modelos.find((m) => m.id === id)!.criar({}, t); return calcularCarbono(d, d.linhas![0])! }

describe('carbono conferido à mão', () => {
  it('por m³: tijolo de 220 e reboco de 15 = 0,22 × 112,8 + 0,015 × 354,4 = 30,132', () => {
    const r = de([['tijolo', 220], ['reboco', 15]]); expect(r.fossil).toBeCloseTo(30.132, 6); expect(r.biogenico).toBeCloseTo(0.22 * 0.18 - 0.015 * 9.648, 6); expect(r.faltam).toEqual([])
  })
  it('por kg: betonilha de 60 = 0,06 × 2400 × 0,1844 = 26,5536', () => expect(de([['betonilha', 60]]).fossil).toBeCloseTo(26.5536, 6))
  it('por m²: a membrana de 4 mm conta uma vez, a de 5 mm não tem valor na fonte', () => {
    expect(de([['membrana-betuminosa', 4]]).fossil).toBe(3.301); expect(de([['membrana-betuminosa', 5]])).toMatchObject({ fossil: null, faltam: [{ falta: 'outraEspessura' }] })
    expect(de([['geotextil', 3]]).fossil).toBe(1.32)
  })
  it('cobertura completa: 0,577 + 1,32 + 10,16 + 3,301 + 26,554 + 44,36 + 5,316 = 91,588', () => { const r = doModelo('cobertura'); expect(r.faltam).toEqual([]); expect(r.fossil).toBeCloseTo(91.588, 2) })
  it('parede: falta só o reboco armado; a cortiça dá biogénico negativo, à parte', () => {
    const r = doModelo('parede'); expect(r.faltam.map((c) => c.material!.id)).toEqual(['reboco-armado']); expect(r.fossil).toBeCloseTo(0.08 * 40.98 + 0.22 * 112.8 + 0.015 * 354.4, 6); expect(r.biogenico).toBeLessThan(-10)
  })
})

describe('limites da conta', () => {
  it('por kg sem massa volúmica fica em falta; a do material serve; a da fonte ganha', () => {
    expect(de([['meu-t', 100]], [meu({ valor: 2 })])).toMatchObject({ fossil: null, faltam: [{ falta: 'semMassa' }] })
    expect(de([['meu-t', 100]], [meu({ valor: 2 }, 500)]).fossil).toBeCloseTo(100, 6); expect(de([['meu-t', 100]], [meu({ valor: 2, massaVolumica: 1000 }, 500)]).fossil).toBeCloseTo(200, 6)
  })
  it('vazios e terreno natural não contam nem ficam em falta', () => {
    const d = { ...documentoVazio('x'), objetos: [parede('A', 0, 0, 100, [['tijolo', 110]]), parede('B', 150, 0, 100, [['tijolo', 110], ['terreno', 300]])] }, r = calcularCarbono(d, linha)!
    expect(r.camadas).toHaveLength(4); expect(r.contaveis).toHaveLength(2); expect(r.faltam).toEqual([]); expect(r.fossil).toBeCloseTo(0.22 * 112.8, 6)
  })
  it('sem nenhum fator não mostra total', () => { const r = de([['zinco', 1]]); expect(r.fossil).toBeNull(); expect(relatorioCarbono(r, t, 2026)).toMatchObject({ resultado: 'Carbono por calcular', totais: ['', '', '', ''] }) })
})

describe('relatório de carbono', () => {
  it('mostra a conta, o que falta e o biogénico à parte', () => {
    const r = relatorioCarbono(doModelo('parede'), t, 2026)
    expect(r.resultado).toBe('33,4 kg CO₂e/m²'); expect(r.nota).toBe('Carbono fóssil, fabrico (A1 a A3). Parcial: 3 de 4 camadas'); expect(r.complemento).toContain('à parte: -10,2 kg CO₂e/m²')
    expect(r.avisos).toEqual(['Falta 1 valor: Reboco armado sobre isolamento (8 mm). O total real é maior.']); expect(r.formula[r.formula.length - 1]).toBe('Total fóssil = 3,28 + 24,82 + 5,32 = 33,41 kg CO₂e/m²')
    expect(r.linhas[2]).toMatchObject({ valores: ['220', '112,8 /m³', '24,8', '0,0'], ligacao: ligacaoRegisto(REGISTOS.tijolo) }); expect(r.linhas[2].fonte).toMatch(/válido até 2026$/)
  })
  it('avisa quando o fator passou de validade', () => { const r = de([['tijolo', 150], ['madeira', 20]]); expect(relatorioCarbono(r, t, 2026).avisos).toEqual([]); expect(relatorioCarbono(r, t, 2027).avisos).toEqual([expect.stringContaining('fora de validade: Tijolo cerâmico furado.')]) })
  it('diz quando falta o biogénico', () => { const r = relatorioCarbono(de([['meu-t', 100]], [meu({ valor: 9, por: 'm³' })]), t, 2026); expect(r.linhas[0].valores[3]).toBe('sem dado'); expect(r.complemento).toContain('Sem dado biogénico: Tijolo') })
})

describe('fatores na biblioteca', () => {
  it('cada registo pertence a um material e a sua fonte tem ligação', () => Object.entries(REGISTOS).forEach(([id, r]) => {
    const c = materiais.find((m) => m.id === id)!.propriedades.carbono!
    expect(c.valor).toBe(r.fossil); expect(ligacaoDe(c.fonte)).toContain(r.uuid); if (r.por !== 'm²') expect(r.massaVolumica).toBeGreaterThan(0)
  }))
  it('ficheiros antigos, sem unidade, continuam a ser por kg', () => { const m = meu({ valor: 2 }); expect(m.propriedades.carbono).toEqual({ valor: 2, ...f, por: 'kg' }); expect(lerBiblioteca(escreverBiblioteca([m]))).toEqual({ materiais: [m] }) })
  it('o formulário guarda tudo o que veio do genérico', () => {
    for (const id of ['cortica', 'membrana-betuminosa', 'betonilha', 'geotextil']) {
      const m = lerMaterial({ ...material(id, []), id: 'meu-c' }, 'm'); expect(lerFormulario(formularioDe(m), m, '2026-12-28')).toEqual({ material: m })
    }
  })
  it('recusa campos mal escritos', () => {
    const m = meu({ valor: 2, por: 'm³' }), com = (c: Partial<CamposCarbono>) => { const g = formularioDe(m); return lerFormulario({ ...g, propriedades: { ...g.propriedades, carbono: { ...g.propriedades.carbono, ...c } } }, m, '2026-12-28') }
    expect(com({ biogenico: '-3,5' })).toMatchObject({ material: { propriedades: { carbono: { biogenico: -3.5 } } } }); expect(com({ biogenico: 'x' })).toEqual({ erro: 'biogenico', campo: 'carbono.biogenico' })
    expect(com({ ate: '26' })).toEqual({ erro: 'ano', campo: 'carbono.ate' }); expect(com({ massaVolumica: '0' })).toEqual({ erro: 'valor', campo: 'carbono.massaVolumica' })
    expect(com({ valor: '', fonte: '', revisao: '', biogenico: '2' })).toEqual({ erro: 'valor', campo: 'carbono.valor' })
  })
})
