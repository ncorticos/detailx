import { describe, expect, it } from 'vitest'
import { t } from '../textos'
import { documentoVazio } from './exemplo'
import { parede, ret } from './modelos/pecasModelo'
import { dizerPonto, dizerSelecao, passoDaSeta, seguinte, trazer } from './teclado'
import type { Documento, Objeto } from './tipos'

const a = ret('xps', 0, 0, 50, 100), b = ret('tijolo', 100, 20, 200, 100), p = parede('Parede nova', 300, 0, 500, [['cortica', 80], ['tijolo', 150]])
const doc = (...objetos: Objeto[]): Documento => ({ ...documentoVazio('x'), objetos })
const d = doc(a, b, p)

describe('desenhar com o teclado', () => {
  it('a seta anda um passo, e dez com Shift', () => {
    expect(passoDaSeta('ArrowLeft', false, 5)).toEqual({ x: -5, y: 0 }); expect(passoDaSeta('ArrowUp', true, 5)).toEqual({ x: 0, y: 50 }); expect(passoDaSeta('a', false, 5)).toBeNull()
  })
  it('passa por todos os objetos, às voltas e nos dois sentidos', () => {
    expect(seguinte(d, [], 1)).toBe(a); expect(seguinte(d, [], -1)).toBe(p); expect(seguinte(d, [a.id], 1)).toBe(b); expect(seguinte(d, [p.id], 1)).toBe(a); expect(seguinte(d, [a.id], -1)).toBe(p); expect(seguinte(doc(), [], 1)).toBeNull()
  })
  it('salta o que está num layer oculto ou bloqueado', () => {
    for (const m of [{ visivel: false }, { bloqueado: true }]) {
      const x = { ...d, layers: [...d.layers, { id: 'fechado', nome: 'F', cor: '#000000', visivel: true, bloqueado: false, ...m }], objetos: [a, { ...b, layerId: 'fechado' }, p] }
      expect(seguinte(x, [a.id], 1)).toBe(p); expect(dizerSelecao(x, [p.id], t)).toContain('2 de 2')
    }
  })
  it('diz o que está escolhido e onde', () => {
    expect(dizerSelecao(d, [b.id], t)).toBe('Retângulo, Tijolo cerâmico furado. 2 de 3. x 100, y 20 mm'); expect(dizerSelecao(d, [p.id], t)).toMatch(/^Parede nova\. 3 de 3/)
    expect(dizerSelecao(d, [a.id, b.id], t)).toBe('2 objetos selecionados'); expect(dizerSelecao(d, [], t)).toBe('')
  })
  it('diz o material por baixo do ponto', () => { expect(dizerPonto(d, { x: 25, y: 50 }, t)).toBe('x 25, y 50 mm. XPS (poliestireno extrudido)'); expect(dizerPonto(d, { x: 75, y: 50 }, t)).toBe('x 75, y 50 mm. Sem material') })
  it('só mexe na vista quando o ponto sai dela', () => {
    const v = { ox: 100, oy: 400, zoom: 1 }
    expect(trazer(v, { x: 100, y: 100 }, 800, 600, 40)).toBe(v); expect(trazer(v, { x: 1000, y: 100 }, 800, 600, 40)).toEqual({ ox: -240, oy: 400, zoom: 1 }); expect(trazer(v, { x: 100, y: -500 }, 800, 600, 40).oy).toBe(60)
  })
})
