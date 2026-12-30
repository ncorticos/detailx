import { describe, expect, it } from 'vitest'
import { t } from '../textos'
import { criarSituacao, ligacaoDe } from './catalogo'
import { modelos } from './modelos'
import { pecasDe } from './pecas'
import type { Documento } from './tipos'
import { alturaVerga, VAOS } from './verga'

const verga = (d: Documento) => Math.max(...d.objetos.flatMap(pecasDe).filter((p) => p.materialId === 'betao-armado').map((p) => Math.max(...p.poligono.map((q) => q.y)) - Math.min(...p.poligono.map((q) => q.y))))
describe('verga', () => {
  it('tem 10% do vão, em múltiplos de 50 mm', () => expect(VAOS.map(alturaVerga)).toEqual([150, 150, 200, 250, 300]))
  it('chega ao mínimo do Eurocódigo 2: altura útil de vão/14, com 40 mm até ao eixo das armaduras', () => { for (let v = 800; v <= 6000; v += 50) expect((alturaVerga(v) - 40) * 14, String(v)).toBeGreaterThanOrEqual(v) })
  it('os desenhos seguem o vão', () => {
    for (const vao of VAOS) {
      for (const id of ['ventiladaPadieira', 'estore']) expect(verga(modelos.find((m) => m.id === id)!.criar({ vao }, t)), `${id} ${vao}`).toBe(alturaVerga(vao))
      expect(verga(criarSituacao(ligacaoDe('caixaEstore')!, { parede: 'exterior', estore: 'volta', isolamento: '80', vao: String(vao) }, t))).toBe(Math.max(alturaVerga(vao), 205))
    }
  })
})
