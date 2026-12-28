import { describe, expect, it } from 'vitest'
import { useBiblioteca } from '../estado/biblioteca'
import { criarEstado } from '../estado/editor'
import { t } from '../textos'
import { caixaFormas } from './desenho'
import { lerMaterial } from './fichaMaterial'
import { baixarIndices, A4_VERTICAL, comporRelatorios, partirTexto } from './folhaRelatorios'
import { calcularCarbono } from './carbono'
import { relatorioCarbono } from './relatorioCarbono'
import type { Documento } from './tipos'
import { larguraHelvetica } from './letras'
import { material } from './materiais'
import { modelos } from './modelos'
import { documentoVazio } from './exemplo'
import { parede } from './modelos/pecasModelo'
import { relatorioSom } from './relatorioSom'
import { calcularSom } from './som'
import { calcularCondensacao } from './condensacao'
import { calcularBalancoAnual } from './balancoAnual'
import { relatorioBalanco } from './relatorioBalanco'
import { LARGURA_GLASER, relatorioCondensacao } from './relatorioCondensacao'
import { relatorioTermico } from './relatorioTermico'
import { calcularTermica } from './termica'

const dia = new Date(2026, 11, 27)
const compor = (d: Documento) => { const l = d.linhas![0], c = calcularTermica(d, l)!; return comporRelatorios(d, c, [relatorioTermico(c, t), relatorioCondensacao(calcularCondensacao(c, l), t), relatorioBalanco(calcularBalancoAnual(c, l, calcularCondensacao(c, l)), LARGURA_GLASER, t), relatorioCarbono(calcularCarbono(d, l)!, t, 2027), relatorioSom(calcularSom(d, l)!, t)], t, dia) }
const folha = (id: string, medidas = {}) => { const d = { ...modelos.find((m) => m.id === id)!.criar(medidas, t), codigo: 'D01', projeto: 'Obra' }; return compor(d) }

describe('relatório térmico', () => {
  it('diz o resultado, a conta e o que falta', () => {
    const d = modelos[0].criar({ alvenaria: 150 }, t), r = relatorioTermico(calcularTermica(d, d.linhas![0])!, t)
    expect(r.resultado).toBe('U = 0,42 W/(m²·K)'); expect(r.formula[1]).toBe('U = 1 / (Rsi + ΣR + Rse) = 1 / (0,13 + 2,184 + 0,04) = 0,425'); expect(r.avisos).toEqual([]); expect(r.totais).toEqual(['', '', '2,354'])
    const s = modelos[0].criar({ alvenaria: 180 }, t), q = relatorioTermico(calcularTermica(s, s.linhas![0])!, t)
    expect(q.nota).toContain('incompleta'); expect(q.avisos).toEqual(['Falta 1 valor: Tijolo cerâmico furado (180 mm). Não entra na conta, por isso o U real é mais baixo.']); expect(q.linhas[3]).toMatchObject({ falta: true, preencher: 'tijolo', fonte: 'A fonte só traz 30, 40, 70, 90, 100, 110, 150, 190, 200, 220, 240 e 250 mm.' })
  })
  it('num vazio não promete um U mais baixo por causa da caixa de ar', () => {
    const d = { ...documentoVazio('x'), objetos: [parede('A', 0, 0, 100, [['tijolo', 150]]), parede('B', 200, 0, 100, [['tijolo', 110]])] }
    expect(relatorioTermico(calcularTermica(d, { id: 'l', a: { x: -5, y: 50 }, b: { x: 400, y: 50 } })!, t).avisos).toEqual(['A linha atravessa uma caixa de ar de 50 mm. Conta como não ventilada. Se for ventilada, o que está para fora dela deixa de contar e o U sobe.'])
  })
  it.each(['parede', 'cobertura', 'caixilho', 'fundacao'])('%s cabe em cinco folhas A4, uma por relatório, sem sair das margens nem perder letras', (id) => {
    const f = folha(id), c = caixaFormas(f.paginas.flat())!
    expect(f.semLetra).toEqual([]); expect(f.paginas).toHaveLength(5); expect(c.x1).toBeGreaterThan(10); expect(c.x2).toBeLessThan(A4_VERTICAL.largura - 10); expect(c.y1).toBeGreaterThan(10); expect(c.y2).toBeLessThan(A4_VERTICAL.altura - 10)
  })
  it('muitas camadas passam para outra página', () => {
    const d = { ...documentoVazio('Muitas'), objetos: [parede('P', 0, 0, 500, Array.from({ length: 40 }, () => ['reboco', 5] as [string, number]))] }, f = compor({ ...d, linhas: [{ id: 'l', a: { x: -9, y: 50 }, b: { x: 400, y: 50 } }] })
    expect(f.paginas.length).toBeGreaterThan(3); f.paginas.forEach((p) => expect(caixaFormas(p)!.y1).toBeGreaterThan(10))
  })
  it('escreve o 2 de CO₂ em baixo, sem perder a posição do resto', () => {
    const f = { layer: null, cor: '#000000', t: 'texto' as const, x: 10, y: 5, texto: 'CO₂e', tamanho: 3, ancora: 'inicio' as const }, p = baixarIndices(f)
    expect(p.map((q) => q.t === 'texto' && q.texto)).toEqual(['CO', '2', 'e']); expect(p[2]).toMatchObject({ x: 10 + larguraHelvetica('CO₂', 3), y: 5 }); expect(baixarIndices({ ...f, texto: 'U' })).toHaveLength(1)
  })
  it('parte linhas pela largura, mesmo sem espaços', () => { const l = partirTexto(`um dois ${'x'.repeat(200)}`, 3, 50); expect(l.length).toBeGreaterThan(3); l.forEach((s) => expect(larguraHelvetica(s, 3)).toBeLessThanOrEqual(50)) })
})

describe('linhas e materiais no editor', () => {
  const novo = () => { const e = criarEstado(); return { s: () => e.getState(), d: () => e.getState().projeto.detalhes.at(-1)!, conta: () => calcularTermica(e.getState().doc, e.getState().projeto.detalhes.at(-1)!.linhas![0]) } }
  it('acrescentar, trocar, apagar e anular', () => {
    const { s, d } = novo(), l = d().linhas![0]
    s().definirLinha(d().id, { ...l, id: 'n' }); expect(d().linhas).toHaveLength(2); s().definirLinha(d().id, { ...l, a: l.b, b: l.a }); expect(s().doc.linhas![0].a).toEqual(l.b)
    s().definirNome('Outro'); expect(d().linhas).toHaveLength(2)
    s().apagarLinha(d().id, 'n'); expect(d().linhas).toHaveLength(1); for (let i = 0; i < 4; i++) s().anular(); expect(d().linhas).toEqual([l]); expect(s().doc.linhas).toEqual([l])
  })
  it('a linha acompanha o desenho quando ele se move inteiro', () => {
    const { s, conta } = novo(), antes = conta()!.camadas
    s().selecionar(s().doc.objetos.map((o) => o.id)); s().moverSelecao(1000, 700); expect(conta()!.camadas).toEqual(antes); s().anular(); expect(conta()!.camadas).toEqual(antes)
  })
  it('trocar o material em falta completa a conta e leva a cópia para o projeto', () => {
    const m = lerMaterial({ ...material('tijolo', []), id: 'meu-t', resistencias: [{ espessura: 180, valor: 0.5, fonte: 'Fictícia', revisao: '2026-01-01' }] }, 'm')
    useBiblioteca.setState({ materiais: [m] })
    const { s, d, conta } = novo(); s().novoDetalhe(modelos[0].criar({ alvenaria: 180 }, t)); expect(conta()!.faltam).toHaveLength(1)
    s().trocarMaterial(d().id, 'tijolo', 'meu-t'); expect(conta()!.faltam).toEqual([]); expect(s().projeto.materiais).toEqual([m]); s().anular(); expect(conta()!.faltam).toHaveLength(1)
    useBiblioteca.setState({ materiais: [] })
  })
})
