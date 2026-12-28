import { describe, expect, it } from 'vitest'
import { espessuraTotal, retangulosCamadas } from './camadas'
import { direcaoCota, disporCadeia, larguraTexto } from './cotas'
import { camadasParede, criarObjeto } from './criar'
import { ajustar, ajustarDeslocacao, limites, mover, ortogonal } from './geometria'
import { formatarMm, lerMedida, lerNumero } from './numeros'
import type { Elemento } from './tipos'
import { ampliar, enquadrar, paraEcra, paraModelo, passoRegua } from './vista'

const parede: Elemento = { id: 'e', layerId: 'l', tipo: 'elemento', nome: 'P', x: 0, y: 0, comprimento: 430, direcao: 'vertical', camadas: camadasParede(), cotas: true }

describe('números', () => {
  it('aceita vírgula e ponto', () => { expect(lerNumero('12,5')).toBe(12.5); expect(lerNumero(' 8.0 ')).toBe(8) })
  it('recusa zero, negativos e texto como medida', () => { for (const t of ['0', '-3', 'abc', '', '1,2,3']) expect(lerMedida(t)).toBeNull() })
  it('escreve com vírgula', () => { expect(formatarMm(12.5)).toBe('12,5'); expect(formatarMm(220)).toBe('220'); expect(formatarMm(-0.01)).toBe('0') })
})

describe('camadas', () => {
  it('soma 323 e encosta as camadas', () => {
    expect(espessuraTotal(parede.camadas)).toBe(323)
    expect(retangulosCamadas(parede).map((r) => [r.x, r.largura])).toEqual([[0, 8], [8, 80], [88, 220], [308, 15]])
  })
  it('na horizontal empilha de cima para baixo', () => {
    const laje: Elemento = { ...parede, direcao: 'horizontal' }
    expect(retangulosCamadas(laje).map((r) => [r.y, r.altura])).toEqual([[315, 8], [235, 80], [15, 220], [0, 15]])
    expect(limites(laje)).toEqual({ x1: 0, y1: 0, x2: 430, y2: 323 })
  })
})

describe('cotas', () => {
  const ext = (t: string) => larguraTexto(t, 25)
  it('põe 8 e 15 fora, 80 e 220 ao centro', () => {
    const n = disporCadeia([8, 80, 220, 15], ext, 8)
    expect(n.map((c) => c.nivel)).toEqual([0, 0, 0, 0])
    expect(n[0].centro).toBeLessThan(0); expect(n[3].centro).toBeGreaterThan(323)
    expect(n[1].centro).toBe(48)
  })
  it('nunca sobrepõe números em camadas finas seguidas', () => {
    const n = disporCadeia([5, 3, 4, 2, 6, 3, 100, 2, 2], ext, 8)
    n.forEach((p, i) => n.slice(i + 1).forEach((q) => {
      if (p.nivel === q.nivel) expect(Math.abs(p.centro - q.centro)).toBeGreaterThanOrEqual((ext(p.texto) + ext(q.texto)) / 2)
    }))
  })
  it('a 1:20 mantém o 60 do pavimento junto ao seu troço, sem descer para a laje', () => {
    const n = disporCadeia([14, 60], () => 50, 16, true)
    expect(n[1]).toMatchObject({ centro: 44, nivel: 0 }); expect(n[0].centro).toBeLessThan(0)
  })
  it('escolhe a direção pelo lado para onde se puxa', () => {
    expect(direcaoCota({ x: 0, y: 0 }, { x: 100, y: 50 }, { x: 50, y: 200 })).toBe('horizontal')
    expect(direcaoCota({ x: 0, y: 0 }, { x: 100, y: 50 }, { x: 300, y: 20 })).toBe('vertical')
  })
})

describe('criar', () => {
  const p = { x: 10, y: 10 }
  it('não cria objetos sem dimensão', () => {
    for (const f of ['linha', 'retangulo', 'circulo', 'camadas', 'polilinha'] as const) expect(criarObjeto(f, [p, p], 'l')).toBeNull()
    expect(criarObjeto('cota', [p, p, { x: 10, y: 50 }], 'l')).toBeNull()
  })
  it('desenha o retângulo em qualquer sentido', () => {
    expect(criarObjeto('retangulo', [{ x: 50, y: 40 }, p], 'l')).toMatchObject({ x: 10, y: 10, largura: 40, altura: 30 })
  })
  it('faz parede na vertical e laje na horizontal, com a face superior no primeiro ponto', () => {
    expect(criarObjeto('camadas', [p, { x: 20, y: 500 }], 'l')).toMatchObject({ direcao: 'vertical', x: 10, comprimento: 490 })
    expect(criarObjeto('camadas', [p, { x: 510, y: 20 }], 'l')).toMatchObject({ direcao: 'horizontal', y: 10 - 289, comprimento: 500 })
  })
})

describe('geometria', () => {
  it('prefere pontos existentes à grelha', () => {
    expect(ajustar({ x: 9, y: 1 }, 10, [{ x: 8, y: 0 }], 3)).toEqual({ ponto: { x: 8, y: 0 }, aPonto: true })
    expect(ajustar({ x: 23, y: -2 }, 10, [{ x: 8, y: 0 }], 3)).toEqual({ ponto: { x: 20, y: 0 }, aPonto: false })
  })
  it('ao mover encosta a cantos vizinhos antes da grelha', () => {
    expect(ajustarDeslocacao({ x: 86, y: 1 }, [{ x: 0, y: 0 }], [{ x: 88, y: 0 }], 10, 5)).toEqual({ x: 88, y: 0 })
    expect(ajustarDeslocacao({ x: 42, y: 1 }, [{ x: 0, y: 0 }], [{ x: 88, y: 0 }], 10, 5)).toEqual({ x: 40, y: 0 })
  })
  it('move e prende à horizontal ou vertical', () => {
    expect(limites(mover(parede, 5, -5))).toEqual({ x1: 5, y1: -5, x2: 328, y2: 425 })
    expect(ortogonal({ x: 0, y: 0 }, { x: 10, y: 3 })).toEqual({ x: 10, y: 0 })
  })
})

describe('vista', () => {
  const v = { ox: 100, oy: 500, zoom: 0.7 }
  it('converte nos dois sentidos', () => {
    const r = paraModelo(v, paraEcra(v, { x: 123, y: 45 }))
    expect(r.x).toBeCloseTo(123); expect(r.y).toBeCloseTo(45)
  })
  it('mantém fixo o ponto sob o cursor, mesmo no limite', () => {
    for (const f of [1.3, 1e6, 1e-6]) {
      const c = { x: 333, y: 222 }
      const a = paraModelo(v, c), b = paraModelo(ampliar(v, f, c), c)
      expect(b.x).toBeCloseTo(a.x); expect(b.y).toBeCloseTo(a.y)
    }
  })
  it('enquadra ao centro e escolhe o passo da régua', () => {
    expect(paraEcra(enquadrar({ x1: 0, y1: 0, x2: 100, y2: 100 }, 400, 300, 50), { x: 50, y: 50 })).toEqual({ x: 200, y: 150 })
    expect(passoRegua(0.68, 50)).toBe(100); expect(passoRegua(20, 50)).toBe(5)
  })
})
