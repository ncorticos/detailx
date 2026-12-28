import { beforeEach, describe, expect, it } from 'vitest'
import { calcularTermica } from '../modelo/termica'
import { criarExemplo, EXEMPLOS, exemploPedido } from '../modelo/exemplos'
import { t } from '../textos'
import { useEditor } from './editor'
import { abrirExemplo } from './exemplo'

beforeEach(() => useEditor.getState().novoProjeto())
describe('exemplos da página de entrada', () => {
  it('lê o pedido do endereço e recusa o resto', () => { expect(exemploPedido('#exemplo=cobertura')).toBe('cobertura'); expect(exemploPedido('#exemplo=banho')).toBeNull(); expect(exemploPedido('')).toBeNull() })
  it('todos têm linha de cálculo e U', () => EXEMPLOS.forEach((e) => { const d = criarExemplo(e, t); expect(calcularTermica(d, d.linhas![0])!.U).toBeGreaterThan(0) }))
  it('sem trabalho por guardar, abre sozinho e não pede para guardar', () => {
    abrirExemplo('cobertura'); const s = useEditor.getState()
    expect(s.projeto.detalhes).toHaveLength(1); expect(s.doc.nome).toBe(t.modelos.lista.cobertura.nome); expect(s.projeto).toBe(s.guardado); expect(s.recuperado).toBe(false)
  })
  it('com trabalho por guardar, junta-se e anula-se', () => {
    useEditor.getState().novoDetalhe(criarExemplo('caixilho', t)); useEditor.getState().definirNome('O meu detalhe'); const meu = useEditor.getState().projeto
    abrirExemplo('parede'); const s = useEditor.getState()
    expect(s.projeto.detalhes.map((d) => d.nome)).toEqual(['O meu detalhe', t.modelos.lista.parede.nome]); expect(s.projeto.nome).toBe(meu.nome); expect(s.aviso).toContain('D02')
    s.anular(); expect(useEditor.getState().projeto).toBe(meu)
  })
})
