import { beforeEach, describe, expect, it } from 'vitest'
import { criarObjeto } from '../modelo/criar'
import { criarEstado } from './editor'

let e: ReturnType<typeof criarEstado>
const s = () => e.getState()
const linha = (layer = 'construcao') => criarObjeto('linha', [{ x: 0, y: 0 }, { x: 100, y: 0 }], layer)!
beforeEach(() => { e = criarEstado(); s().novoDetalhe() })

describe('histórico', () => {
  it('anula um movimento num só passo e refaz', () => {
    const l = linha(); s().acrescentar(l); s().moverSelecao(30, 10)
    expect(s().doc.objetos[0]).toMatchObject({ a: { x: 30, y: 10 } })
    s().anular(); expect(s().doc.objetos[0]).toMatchObject({ a: { x: 0, y: 0 } })
    s().refazer(); expect(s().doc.objetos[0]).toMatchObject({ a: { x: 30, y: 10 } })
  })
  it('larga a seleção de objetos que deixam de existir', () => {
    s().acrescentar(linha()); s().anular()
    expect(s().doc.objetos).toHaveLength(0); expect(s().selecao).toEqual([])
  })
  it('movimento nulo não gasta um passo', () => {
    s().acrescentar(linha()); const n = s().passado.length
    s().moverSelecao(0, 0); expect(s().passado).toHaveLength(n)
  })
  it('novo detalhe pode ser anulado', () => {
    s().acrescentar(linha()); s().novoDetalhe(); expect(s().doc.objetos).toHaveLength(0); expect(s().projeto.detalhes).toHaveLength(3)
    s().anular(); expect(s().doc.objetos).toHaveLength(1); expect(s().projeto.detalhes).toHaveLength(2)
  })
})

describe('layers', () => {
  it('oculto ou bloqueado não recebe objetos e avisa', () => {
    for (const m of [{ visivel: false }, { visivel: true, bloqueado: true }]) {
      s().alterarLayer('construcao', m)
      expect(s().acrescentar(linha())).toBe(false)
      expect(s().doc.objetos).toHaveLength(0); expect(s().aviso).toBeTruthy()
    }
  })
  it('bloquear larga a seleção e impede mover, apagar e alterar', () => {
    const l = linha(); s().acrescentar(l)
    s().alterarLayer('construcao', { bloqueado: true })
    expect(s().selecao).toEqual([])
    s().selecionar([l.id]); s().moverSelecao(10, 0); s().apagarSelecao(); s().alterarObjeto(l.id, (o) => ({ ...o, layerId: 'cotas' }))
    expect(s().doc.objetos).toEqual([l])
  })
  it('só apaga layers vazios e acerta o ativo', () => {
    s().acrescentar(linha()); s().apagarLayer('construcao'); expect(s().doc.layers).toHaveLength(2)
    s().ativarLayer('cotas'); s().apagarLayer('cotas')
    expect(s().doc.layers).toHaveLength(1); expect(s().layerAtivo).toBe('construcao')
    s().apagarSelecao(); s().apagarLayer('construcao'); expect(s().doc.layers).toHaveLength(1)
  })
  it('anular a criação do layer ativo volta a um que existe', () => {
    s().novoLayer(); s().anular(); expect(s().doc.layers.some((l) => l.id === s().layerAtivo)).toBe(true)
  })
})
