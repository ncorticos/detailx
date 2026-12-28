import { beforeEach, describe, expect, it } from 'vitest'
import { criarEstado } from '../estado/editor'
import { documentoExemplo } from './exemplo'
import { construirLegenda, numerosDaLegenda, objetosVisiveis } from './legenda'
import { contornos, pecaEm, pecasDe } from './pecas'
import type { Etiqueta, Objeto, Retangulo } from './tipos'

let e: ReturnType<typeof criarEstado>
const s = () => e.getState()
beforeEach(() => { e = criarEstado() })
const ret = (id: string, x: number, y: number, l: number, a: number, materialId?: string): Retangulo => ({ id, layerId: 'construcao', tipo: 'retangulo', x, y, largura: l, altura: a, materialId })

describe('legenda', () => {
  it('agrupa por arte, sem repetir, com números seguidos', () => {
    const g = construirLegenda(documentoExemplo())
    expect(g.map((x) => x.nome)).toEqual(['Estruturas', 'Alvenarias', 'Isolamentos', 'Revestimentos', 'Carpintaria'])
    expect(g.flatMap((x) => x.itens.map((i) => i.numero))).toEqual([1, 2, 3, 4, 5, 6, 7])
  })
  it('ignora layers ocultos', () => { s().alterarLayer('construcao', { visivel: false }); expect(construirLegenda(s().doc)).toEqual([]) })
  it('apagar uma arte passa os materiais para o grupo sem arte', () => {
    s().apagarArte('isolamentos')
    const g = construirLegenda(s().doc)
    expect(g[g.length - 1]).toMatchObject({ arteId: null, itens: [{ numero: 7, material: { id: 'cortica' } }] })
    s().mudarArte('cortica', 'revestimentos'); expect(construirLegenda(s().doc).some((x) => x.arteId === null)).toBe(false)
  })
  it('mudar a ordem das artes muda os números', () => {
    s().moverArte('alvenarias', -1)
    expect(numerosDaLegenda(construirLegenda(s().doc)).get('tijolo')).toBe(1)
    const n = s().passado.length; s().moverArte('terreno', -1); expect(s().passado).toHaveLength(n)
  })
})

describe('etiquetas', () => {
  const etiquetas = () => s().doc.objetos.filter((o): o is Etiqueta => o.tipo === 'etiqueta')
  it('no exemplo, cada etiqueta aponta para um material diferente do seu objeto', () => {
    const ps = etiquetas().map((x) => { const p = pecaEm(objetosVisiveis(s().doc), x.a); expect(p?.objetoId).toBe(x.objetoId); return p!.materialId })
    expect(new Set(ps).size).toBe(7)
  })
  it('seguem e desaparecem com o objeto num só passo', () => {
    const laje = s().doc.objetos.find((o) => o.tipo === 'elemento' && o.nome === 'Laje')!
    const antes = s().projeto; const minha = etiquetas().find((x) => x.objetoId === laje.id)!
    s().selecionar([laje.id]); s().moverSelecao(0, -10)
    expect(etiquetas().find((x) => x.id === minha.id)!.a.y).toBe(minha.a.y - 10)
    s().anular(); expect(s().projeto).toBe(antes)
    s().selecionar([laje.id]); s().apagarSelecao(); expect(etiquetas()).toHaveLength(6)
    s().anular(); expect(s().projeto).toBe(antes)
  })
})

describe('peças', () => {
  it('a da frente ganha e as formas sem material não contam', () => {
    const os: Objeto[] = [ret('a', 0, 0, 100, 100, 'tijolo'), ret('b', 50, 0, 100, 100, 'xps'), ret('c', 0, 0, 200, 200)]
    expect(pecaEm(os, { x: 75, y: 50 })?.materialId).toBe('xps'); expect(pecaEm(os, { x: 20, y: 50 })?.materialId).toBe('tijolo'); expect(pecaEm(os, { x: 190, y: 190 })).toBeNull()
  })
  it('tira só a parte da aresta encostada ao mesmo material', () => {
    const c = contornos([ret('a', 0, 0, 100, 100, 'xps'), ret('b', 0, 100, 60, 50, 'xps'), ret('t', 100, 0, 50, 100, 'tijolo')].flatMap(pecasDe))
    expect(c.get('a')).toContainEqual([60, 100, 100, 100]); expect(c.get('a')).not.toContainEqual([0, 100, 100, 100])
    expect(c.get('b')!.some(([, y1, , y2]) => y1 === 100 && y2 === 100)).toBe(false)
    expect(c.get('t')).toHaveLength(4)
  })
  it('aplicar material preenche formas e acrescenta camada, com a face de cima da laje fixa', () => {
    s().novoDetalhe(); s().acrescentar(ret('r', 0, 0, 10, 10)); s().aplicarMaterial('xps')
    expect(s().doc.objetos[0]).toMatchObject({ materialId: 'xps' })
    s().acrescentar({ id: 'l', layerId: 'construcao', tipo: 'elemento', nome: 'L', x: 0, y: 0, comprimento: 100, direcao: 'horizontal', cotas: false, camadas: [{ id: 'c', materialId: 'betonilha', espessura: 60 }] })
    s().aplicarMaterial('xps'); expect(s().doc.objetos[1]).toMatchObject({ y: -15, camadas: [{}, { materialId: 'xps' }] })
    s().selecionar([]); s().aplicarMaterial('eps'); expect(s().aviso).toBeTruthy()
  })
})
