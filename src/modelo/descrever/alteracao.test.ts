import { describe, expect, it } from 'vitest'
import { criarEstado } from '../../estado/editor'
import { t } from '../../textos'
import { escreverProjeto, lerProjeto } from '../ficheiro'
import { modelos, type NomeModelo, type Trocas, type Medidas } from '../modelos'
import { lerAtual, remodelar } from '../modelos/remodelar'
import { projetoDe } from '../projeto'
import type { Documento, Objeto } from '../tipos'
import { conferirIA, diferencas, lerAlteracao } from './alteracao'
import { escreverPedidoAlteracao, lerResposta } from './pedidoIA'

const criar = (id: NomeModelo, m: Medidas = {}, c: Trocas = {}) => modelos.find((x) => x.id === id)!.criar(m, t, c)
const pedir = (id: NomeModelo, frase: string, m: Medidas = {}, c: Trocas = {}) => {
  const a = lerAtual(criar(id, m, c), t)!, i = lerAlteracao(frase, a), d = diferencas(i, a)
  return { i, muda: { ...d.medidas, ...Object.fromEntries(Object.entries(d.materiais).map(([k, v]) => [`m:${k}`, v])) } }
}
const semIds = (o: Objeto[]) => JSON.parse(JSON.stringify(o, (k, v) => (k === 'id' || k === 'objetoId' ? undefined : typeof v === 'number' ? Math.round(v * 1e3) / 1e3 : v)))

describe('ler o pedido', () => {
  it.each<[NomeModelo, string, Record<string, unknown>, Trocas?]>([
    ['parede', 'Passa o isolamento para 12 cm e troca o EPS por cortiça', { isolamento: 120, 'm:isolamento': 'cortica' }, { isolamento: 'eps' }],
    ['parede', 'troca o EPS por cortiça e o tijolo por bloco de betão', { 'm:isolamento': 'cortica', 'm:alvenaria': 'bloco-betao' }, { isolamento: 'eps' }],
    ['parede', 'mais 2 cm de isolamento', { isolamento: 100 }], ['parede', 'aumenta o isolamento em 4 cm', { isolamento: 120 }], ['parede', 'aumenta o isolamento para 12 cm', { isolamento: 120 }],
    ['parede', 'reduz a laje 5 cm', { laje: 150 }], ['parede', 'acrescenta 4 cm ao isolamento', { isolamento: 120 }], ['parede', 'tira 2 cm à cortiça', { isolamento: 60 }], ['parede', 'isolamento 2 cm mais espesso', { isolamento: 100 }],
    ['parede', 'passa o isolamento de 8 para 12 cm', { isolamento: 120 }], ['parede', 'a laje passa de 200 mm para 250 mm', { laje: 250 }],
    ['parede', 'usa XPS em vez da cortiça', { 'm:isolamento': 'xps' }], ['parede', 'troca o isolamento por lã de rocha com 10 cm', { isolamento: 100, 'm:isolamento': 'la-mineral' }], ['parede', 'muda para lã mineral', { 'm:isolamento': 'la-mineral' }],
    ['parede', 'troca a madeira por ladrilho', { 'm:pavimento': 'ceramico' }], ['parede', 'betonilha com 8 cm, laje com 25', { betonilha: 80, laje: 250 }],
    ['parede', 'passa o tijolo para 15 cm', { alvenaria: 150 }, { alvenaria: 'tijolo-macico' }], ['parede', 'tijolo de 15 cm', { alvenaria: 150, 'm:alvenaria': 'tijolo' }, { alvenaria: 'bloco-betao' }],
    ['cobertura', 'sobe a platibanda 5 cm', { platibanda: 300 }], ['cobertura', 'passa o isolamento da cobertura para 14 cm e o da parede para 10', { isolamentoCobertura: 140, isolamento: 100 }],
    ['fundacao', 'alarga a sapata 8 cm', { sapataLargura: 700 }], ['fundacao', 'mais 5 cm na altura da sapata', { sapataAltura: 350 }],
    ['banho', 'passa a parede de tijolo para 15 cm', { alvenaria: 150 }], ['caixilho', 'aumenta o balanço 1 cm', { balanco: 50 }],
    ['parede', 'em vez de tijolo quero bloco de betão', { 'm:alvenaria': 'bloco-betao' }], ['parede', 'a parede passa a ser de betão', { 'm:alvenaria': 'betao-armado' }], ['parede', 'mete lã de rocha no isolamento', { 'm:isolamento': 'la-mineral' }],
    ['parede', 'substitui a cortiça por XPS de 12 cm', { isolamento: 120, 'm:isolamento': 'xps' }], ['parede', 'põe 10 cm de EPS', { isolamento: 100, 'm:isolamento': 'eps' }], ['fundacao', 'sapata com 70 de largura', { sapataLargura: 700 }],
    ['parede', 'passa o isolamento para 8 cm', {}],
  ])('%s: %s', (id, frase, muda, c) => { const r = pedir(id, frase, {}, c); expect(r.muda).toEqual(muda); expect(r.i.faltas).toEqual([]); expect(r.i.perguntas).toEqual([]) })

  it.each<[NomeModelo, string, string]>([
    ['parede', 'troca o EPS por cortiça', 'ausente'], ['parede', 'passa o EPS para 12 cm', 'ausente'], ['parede', 'mais 2 cm de EPS', 'ausente'],
    ['parede', 'troca o reboco por ladrilho', 'naoMuda'], ['parede', 'tira a betonilha', 'acrescentar'], ['parede', 'acrescenta uma barreira de vapor', 'acrescentar'],
    ['parede', 'passa o isolamento para 40 cm', 'limites'], ['parede', 'mais 20 cm de isolamento', 'limites'], ['parede', 'aumenta o isolamento', 'semValor'], ['parede', 'põe uma varanda', 'foraModelo'],
    ['cobertura', 'troca o XPS por cortiça', 'naoMuda'], ['parede', 'troca o tijolo por vidro', 'material'], ['parede', 'passa para 12 cm', 'solto'], ['parede', 'reboco com 2 cm', 'naoMuda'],
  ])('%s: «%s» não muda nada e diz porquê', (id, frase, motivo) => { const r = pedir(id, frase); expect(r.muda).toEqual({}); expect(r.i.faltas.map((f) => f.motivo)).toContain(motivo) })

  it('pergunta quando há dois isolamentos', () => {
    for (const [id, f] of [['cobertura', 'passa o isolamento para 12 cm'], ['fundacao', 'mais 2 cm de isolamento'], ['cobertura', 'mais 2 cm de isolamento']] as const) {
      const { i, muda } = pedir(id, f); expect(muda).toEqual({}); expect(i.perguntas).toMatchObject([{ tipo: 'qualIsolamento', opcoes: [{}, {}] }])
    }
  })
})

describe('mudar o desenho', () => {
  it('dá o mesmo que desenhar o modelo de novo, em todas as medidas e materiais', () => {
    for (const m of modelos) {
      const casos: [Medidas, Trocas][] = [...m.parametros.flatMap((p) => p.opcoes.map((v): [Medidas, Trocas] => [{ [p.id]: v }, {}])), ...m.partes.flatMap((p) => p.opcoes.map((o): [Medidas, Trocas] => [{}, { [p.id]: o }]))]
      for (const [medidas, materiais] of casos) {
        const base = criar(m.id), r = remodelar(base, medidas, materiais, t)!
        expect(semIds(r.doc.objetos)).toEqual(semIds(criar(m.id, medidas, materiais).objetos)); const ids = (d: Documento) => d.objetos.map((o) => o.id)
        expect(ids(r.doc).filter((x) => ids(base).includes(x))).toEqual(ids(base).filter((x) => ids(r.doc).includes(x))); if (!m.ponte) expect(ids(r.doc)).toEqual(ids(base))
        const volta = remodelar(r.doc, lerAtual(base, t)!.medidas, lerAtual(base, t)!.materiais, t)!
        expect(semIds(volta.doc.objetos)).toEqual(semIds(base.objetos)); expect(r).toMatchObject({ mexidas: 0, acrescentados: 0, bloqueado: false })
      }
    }
  })
  const muda = (d: Documento, f: (o: Objeto, i: number) => Objeto) => ({ ...d, objetos: d.objetos.map(f) })
  it('guarda o que foi editado à mão', () => {
    const base = criar('parede'), iTexto = base.objetos.findIndex((o) => o.tipo === 'texto'), iPar = 2
    let d = muda(base, (o, i) => (i === iTexto && o.tipo === 'texto' ? { ...o, conteudo: 'Rua', pos: { x: o.pos.x - 30, y: o.pos.y } } : o))
    d = { ...d, objetos: [...d.objetos, { id: 'nota', layerId: 'cotas', tipo: 'texto', pos: { x: 5, y: 5 }, conteudo: 'nota', altura: 2.5 }] }
    const r = remodelar(d, { isolamento: 120 }, {}, t)!, original = d.objetos[iTexto]
    expect(r.doc.objetos[iTexto]).toMatchObject({ conteudo: 'Rua', pos: { x: (original as { pos: { x: number } }).pos.x - 40 } })
    expect(r.doc.objetos.at(-1)).toBe(d.objetos.at(-1)); expect(r).toMatchObject({ mexidas: 0, acrescentados: 1 })
    const x = muda(base, (o, i) => (i === iPar && o.tipo === 'elemento' ? { ...o, camadas: o.camadas.map((c, k) => (k === 1 ? { ...c, espessura: 100 } : c)) } : o))
    const rx = remodelar(x, { isolamento: 120 }, {}, t)!; expect(rx.mexidas).toBe(1); expect(rx.doc.objetos[iPar]).toEqual(x.objetos[iPar])
  })
  it('segue o desenho arrastado e o material trocado à mão', () => {
    const e = criarEstado(); e.getState().selecionar(e.getState().doc.objetos.map((o) => o.id)); e.getState().moverSelecao(500, 200)
    const r = remodelar(e.getState().doc, { laje: 250 }, {}, t)!; expect(r.mexidas).toBe(0)
    const laje = r.doc.objetos.find((o) => o.tipo === 'elemento' && o.nome === 'Laje'); expect(laje).toMatchObject({ x: 500, y: -50 })
    const eps = muda(criar('parede'), (o) => (o.tipo === 'elemento' ? { ...o, camadas: o.camadas.map((c) => (c.materialId === 'cortica' ? { ...c, materialId: 'eps' } : c)) } : o))
    expect(lerAtual(eps, t)!.materiais.isolamento).toBe('eps')
    expect(semIds(remodelar(eps, {}, { isolamento: 'pir' }, t)!.doc.objetos)).toEqual(semIds(criar('parede', {}, { isolamento: 'pir' }).objetos))
  })
  it('avisa do layer bloqueado e não altera desenhos sem modelo', () => {
    const d = criar('parede'); expect(remodelar({ ...d, layers: d.layers.map((l) => ({ ...l, bloqueado: l.id === 'construcao' })) }, { laje: 250 }, {}, t)!.bloqueado).toBe(true)
    const { modelo: _, ...sem } = d; expect(lerAtual(sem, t)).toBeNull(); expect(remodelar(sem, { laje: 250 }, {}, t)).toBeNull()
  })
  it('aplica num só passo, anula, e a variante também se altera', () => {
    const e = criarEstado(), s = () => e.getState(), antes = s().doc
    s().alterarDesenho(remodelar(s().doc, { isolamento: 120 }, {}, t)!.doc); expect(s().passado).toHaveLength(1); expect(lerAtual(s().doc, t)!.medidas.isolamento).toBe(120)
    s().anular(); expect(s().doc.objetos).toBe(antes.objetos); expect(lerAtual(s().doc, t)!.medidas.isolamento).toBe(80)
    s().criarVariante(s().ativo); s().abrirDetalhe(s().projeto.detalhes[1].id); expect(lerAtual(s().doc, t)).not.toBeNull()
  })
  it('o ficheiro guarda o modelo e recusa valores impossíveis; os antigos abrem na mesma', () => {
    const p = projetoDe(criar('fundacao', { sapataLargura: 740 })), txt = escreverProjeto(p); expect(lerProjeto(txt)).toEqual({ projeto: p })
    expect(lerProjeto(txt.replace('"sapataLargura": 740', '"sapataLargura": 9000'))).toMatchObject({ erro: 'invalido', onde: 'detalhes[0].modelo.medidas.sapataLargura' })
    const { modelo: _, ...antigo } = p.detalhes[0]; expect(lerProjeto(escreverProjeto({ ...p, detalhes: [antigo] }))).toEqual({ projeto: { ...p, detalhes: [antigo] } })
  })
})

describe('pela IA', () => {
  const a = lerAtual(criar('parede'), t)!
  it('leva só este pormenor', () => { const p = escreverPedidoAlteracao('mais 2 cm', a, t); expect(p).toContain('"isolamento" (Isolamento'); expect(p).toContain(': 80; pode ir de 60 a 160'); expect(p).not.toMatch(/objetos|pecas|sapata|Casa de exemplo/) })
  it('aceita o resultado de uma conta e assinala o inventado', () => {
    const ia = (r: string, f: string) => { const l = lerResposta(r, f, t); if (!('interpretacao' in l)) throw new Error('ilegível'); return conferirIA(l.interpretacao, f, a) }
    const i = ia('{"modelo":"parede","medidas":{"isolamento":100,"laje":250}}', 'mais 2 cm de isolamento'); expect(i.faltas).toEqual([]); expect(diferencas(i, a).linhas.map((l) => [l.id, l.duvidosa])).toEqual([['isolamento', false], ['laje', true]])
  })
})
