import { expect, it, describe } from 'vitest'
import { formasDesenho } from '../modelo/desenho'
import { construirLegenda } from '../modelo/legenda'
import { modelos } from '../modelo/modelos'
import { lerDxf, type DxfLido } from '../modelo/lerDxf'
import { t } from '../textos'
import { escreverDxf } from './dxf'
import { layersDxf, MODOS_DXF } from './layersDxf'

describe.each(modelos.map((m) => [m.id, m.criar({}, t)] as const))('layers do DXF: %s', (_, doc) => {
  it('cada forma cai num layer declarado, com nome válido e único', () => {
    for (const modo of MODOS_DXF) {
      const { layers, de } = layersDxf(doc, t, modo), nomes = layers.map((l) => l.nome)
      expect(new Set(nomes).size).toBe(nomes.length)
      for (const n of nomes) expect(`${n}_TRAMAS`).toMatch(/^[A-Z0-9$_-]{1,31}$/)
      for (const f of formasDesenho(doc)) expect(nomes).toContain(de(f))
    }
  })
  it('por arte segue os grupos da legenda; por material, as linhas', () => {
    const g = construirLegenda(doc), conta = (m: 'arte' | 'material') => layersDxf(doc, t, m).layers.filter((l) => l.leva !== t.dxf.levaNotas && !l.leva.startsWith(t.dxf.levaSoltos)).length
    expect(conta('arte')).toBe(g.length); expect(conta('material')).toBe(g.reduce((s, x) => s + x.itens.length, 0))
  })
  it('o ficheiro tem o mesmo desenho nos três modos', () => {
    const [a, b, c] = MODOS_DXF.map((m) => (lerDxf(escreverDxf(doc, t, m)) as DxfLido).tracos.map((x) => x.p))
    expect(a).toEqual(b); expect(b).toEqual(c)
  })
})
