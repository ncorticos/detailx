import { describe, expect, it } from 'vitest'
import { t } from '../../textos'
import { ligacaoDe, ligacoes, situacoesDe } from '../catalogo'
import { propor } from './interpretacao'
import { escreverPedido, lerResposta } from './pedidoIA'
import { alterarSituacao, lerFrase, opcoesDe, proporSituacao } from './situacoes'
import regras from '../../../docs/regras-da-app.md?raw'

const ler = (f: string) => { const r = lerFrase(f, t); if (!('situacao' in r)) throw new Error(`${f}: ${JSON.stringify(r).slice(0, 200)}`); return { i: r.situacao, p: proporSituacao(r.situacao, t) } }
const NUNO = 'Podes fazer um pormenor entre uma varanda, a pedra de soleira e um quarto? Não te esqueças de, portanto, estamos a falar num corte pelo vão. Podes fazer um pormenor genérico com ethics, lado exterior, um bloco de 22 cm, o isolamento térmico para aí com uns 10 e depois no interior temos enchimento e temos parede e temos estuque.'

describe('frases livres', () => {
  it('uma descrição ditada, com hesitações e uma palavra trocada, dá o desenho certo', () => {
    const { i, p } = ler(NUNO); expect(i.ligacao.valor).toBe('soleira'); expect(p.escolha).toEqual({ parede: 'exterior', isolamento: '100', alvenaria: 'bloco-betao', espessura: '220' }); expect([p.faltas, i.semUso]).toEqual([[], []])
    expect(p.doc.objetos.flatMap((o) => (o.tipo === 'elemento' ? o.camadas : []))).toEqual(expect.arrayContaining([expect.objectContaining({ materialId: 'bloco-betao', espessura: 220 }), expect.objectContaining({ materialId: 'cortica', espessura: 100 })]))
    expect(i.escolha.parede?.origem).toEqual({ tipo: 'frase', trecho: 'ethics' }); expect(p.linhas.find((l) => l.id === 'isolante')).toMatchObject({ valor: 'cortica', origem: { tipo: 'partida' } })
  })
  it.each<[string, string, Record<string, string>]>([
    ['soleira', 'soleira', { parede: 'exterior' }], ['porta de sacada para a varanda com capoto de EPS de 12 cm', 'soleira', { parede: 'exterior', isolamento: '120', isolante: 'eps' }], ['janela com isolamento pelo interior de 6 cm e tijolo de 20', 'vao', { parede: 'interior', sitio: 'peitoril', isolamento: '60', espessura: '200' }],
    ['ombreira de uma janela em parede dupla', 'vao', { parede: 'dupla', sitio: 'ombreira' }], ['parede em LSF com cobertura inclinada em telha', 'cobertura', { parede: 'aco', desvao: 'com' }], ['casa de madeira, encontro da parede com o chão térreo', 'terreo', { parede: 'painel', painel: 'madeira' }],
    ['cunhal em CLT', 'cunhal', { parede: 'painel', painel: 'lamelada' }], ['telhado em telha', 'cobertura', { parede: 'painel', revestimento: 'telha' }], ['varanda sobre a garagem com isolamento de 8 cm', 'varandaNaoUtil', { parede: 'exterior', isolamento: '80' }], ['varanda por cima da sala, com viga invertida', 'varandaInterior', { viga: 'invertida' }],
    ['varanda com viga invertida e teto falso', 'fachadaVaranda', { viga: 'invertida', teto: 'com' }], ['varanda sem viga e com teto falso', 'fachadaVaranda', { viga: 'sem', teto: 'com' }], ['laje sobre garagem com isolamento por baixo da laje e tijolo de 20', 'sobreNaoUtil', { pavimento: 'fora', espessura: '200' }], ['parede dupla com caixa de ar e isolamento de 5 cm', 'intermedio', { parede: 'dupla', isolamento: '50' }],
    ['quero uma parede que separe o quarto da garagem', 'naoUtil', { parede: 'exterior' }], ['encontro da fachada com uma parede interior em pladur', 'divisoria', { divisoria: 'leve' }], ['janela com isolamento intersticial de 5 cm', 'vao', { parede: 'dupla', isolamento: '50' }], ['varanda com isolamento intercalar na alvenaria', 'fachadaVaranda', { parede: 'dupla' }], ['soleira de varanda com parede dupla e 5 cm de isolamento na caixa de ar', 'soleira', { parede: 'dupla', isolamento: '50' }], ['parede dupla a assentar no terreno, com isolamento no pavimento', 'terreo', { parede: 'dupla', chao: 'sobre' }], ['piso que avança sobre a rua, com parede dupla em baixo', 'recuado', { parede: 'dupla' }], ['parede dupla com uma divisória em pladur', 'divisoria', { parede: 'dupla', divisoria: 'leve' }], ['cunhal com isolamento entre os dois panos', 'cunhal', { parede: 'dupla' }], ['caixa de estore em parede dupla', 'caixaEstore', { parede: 'dupla' }], ['persiana com capoto', 'caixaEstore', { parede: 'exterior' }], ['piso que avança sobre a rua', 'recuado', { parede: 'exterior' }],
    ['Viga no topo da laje sem isolamento no betão', 'intermedio', { viga: 'com', topo: 'sem', isolamento: '80' }], ['varanda em laje de betão com capoto e viga invertida', 'fachadaVaranda', { viga: 'invertida' }], ['bloco térmico com viga', 'intermedio', { parede: 'termico', viga: 'com' }], ['parede exterior com isolamento por fora de 14 cm, bloco de betão de 20 e viga', 'intermedio', { parede: 'exterior', viga: 'com', alvenaria: 'bloco-betao', isolamento: '140' }], ['pilar no canto do edifício com ETICS de 6', 'cunhal', { parede: 'exterior', pilar: 'com', isolamento: '60' }],
    ['parede com isolamento pelo interior de 6 cm', 'intermedio', { parede: 'interior', isolamento: '60' }],
  ])('%s', (f, ligacao, escolha) => { const { i, p } = ler(f); expect(i.ligacao.valor).toBe(ligacao); expect(p.escolha).toMatchObject(escolha); expect(p.faltas).toEqual([]); if (!/parede|bloco|tijolo/.test(f)) expect(p.escolha.alvenaria).not.toBe('betao-armado') })
  it('faz o mais parecido e diz o que ficou de fora', () => {
    for (const [f, trecho, motivo] of [['beirado com telhas e parede de tijolo com capoto', 'telhas', 'semOpcao'], ['varanda com viga invertida e laje de 30 cm', 'laje de 30 cm', 'fixo'], ['soleira em CLT', 'CLT', 'semOpcao'], ['soleira com isolamento de 30 cm', 'isolamento de 30 cm', 'limites'], ['varanda com guarda em vidro', 'guarda em vidro', 'aParte']]) expect(ler(f).p.faltas, f).toContainEqual(expect.objectContaining({ trecho, motivo }))
    const r = lerFrase('fachada cortina', t); if (!('interpretacao' in r)) throw new Error(); expect(propor(r.interpretacao, t).faltas).toContainEqual({ trecho: 'fachada cortina', motivo: 'semDesenho' })
    expect(lerFrase('janela na fachada ventilada', t)).toEqual({ qual: ['ventiladaPeitoril', 'ventiladaPadieira', 'ventiladaOmbreira'] }); expect(lerFrase('peitoril de fachada ventilada', t)).toMatchObject({ interpretacao: { modelo: { valor: 'ventiladaPeitoril' } } })
    expect(lerFrase('guarda de varanda em vidro', t)).toEqual({ qual: ['guardaFrente', 'guardaTopo'] })
    expect(lerFrase('cobertura ajardinada com platibanda', t)).toMatchObject({ interpretacao: { modelo: { valor: 'coberturaAjardinada' }, faltas: [] } })
    expect(lerFrase('fachada ventilada', t)).toMatchObject({ interpretacao: { modelo: { valor: 'ventilada' }, faltas: [] } }); expect(lerFrase('parede dupla com caixa de ar e isolamento de 5 cm', t)).toHaveProperty('situacao')
  })
  it('com pouca informação assume a fachada com a laje, e só desiste se a frase não falar de construção', () => {
    for (const f of ['isolamento de 10 cm em lã de rocha', 'não sei bem, algo com tijolo']) expect(lerFrase(f, t), f).toMatchObject({ interpretacao: { modelo: { valor: 'parede', origem: { tipo: 'partida' } } } })
    expect(lerFrase('Escada em consola', t)).toEqual({ qual: ['escadaArranque', 'escadaChegada'] }); expect(lerFrase('olá', t)).toEqual({ qual: [] })
  })
  it('os modelos com medidas continuam a servir quando dizem tudo', () => { for (const [f, m] of [['Parede exterior com 8 cm de cortiça e tijolo de 22', 'parede'], ['Cobertura plana invertida com 14 cm de XPS, brita por cima e platibanda de 30 cm', 'cobertura'], ['Varanda em consola com corte térmico', 'varanda'], ['viga com 3 cm de XPS à frente do betão', 'viga']]) expect(lerFrase(f, t), f).toMatchObject({ interpretacao: { modelo: { valor: m } } }) })
  it('o nome de cada tipo de ligação leva a esse tipo, e qualquer proposta desenha-se', () => {
    for (const l of ligacoes) for (const parede of [...opcoesDe(l).get('parede')!]) {
      const f = `${t.catalogo.lista[l.id].nome}, ${t.catalogo.opcoes.parede[parede]}`, { i, p } = ler(`${f}, teto falso`); if (!['varandaInterior', 'recuado', 'intermedio', 'coberturaContinua', 'soleira', 'naoUtil'].includes(l.id) || parede === 'exterior') expect(i.ligacao.valor, f).toBe(l.id); expect(p.doc.objetos.length, f).toBeGreaterThan(10)
    }
  })
})

describe('alterar uma situação', () => {
  it('um produto entra com a espessura do fabricante, e outra medida fica dita', () => {
    const a = ler('laje intermédia com bloco termoacústico de betão'); expect(a.p.escolha).toMatchObject({ parede: 'termico', alvenaria: 'bloco-termoacustico' }); expect([a.p.faltas, a.i.semUso]).toEqual([[], []])
    expect(a.p.doc.objetos.flatMap((o) => (o.tipo === 'elemento' ? o.camadas : []))).toContainEqual(expect.objectContaining({ materialId: 'bloco-termoacustico', espessura: 315 }))
    expect(ler('laje intermédia com bloco termoacústico de 25 cm').p.faltas).not.toEqual([])
    expect(ler('laje intermédia com capoto de 8 cm e tijolo térmico de 19 cm').p).toMatchObject({ escolha: { parede: 'exterior', alvenaria: 'tijolo-termico', espessura: '190' }, faltas: [] })
  })
  it.each<[string, Record<string, string>]>([['Passa o isolamento para 12 cm', { isolamento: '120' }], ['mais 2 cm de isolamento', { isolamento: '100' }], ['reduz o isolamento 2 cm', { isolamento: '60' }], ['Troca o tijolo por bloco de betão', { alvenaria: 'bloco-betao' }], ['isolamento em EPS', { isolante: 'eps' }], ['aumenta o tijolo para 22 cm', { espessura: '220' }]])('%s', (f, e) => { const r = alterarSituacao(f, 'soleira', { parede: 'exterior', isolamento: '80' }); expect(Object.fromEntries(Object.entries(r.escolha).map(([k, v]) => [k, v.valor]))).toMatchObject(e); expect(r.faltas).toEqual([]) })
})

describe('pedido e resposta da IA, com o catálogo', () => {
  it('o pedido leva todos os tipos, e o que não existe é recusado', () => {
    const p = escreverPedido('x', regras, t); for (const l of ligacoes) expect(p).toContain(`"${l.id}"`)
    const r = lerResposta('{"ligacao":"soleira","escolha":{"parede":"exterior","alvenaria":"bloco-betao","espessura":220,"isolamento":100},"duvidas":["Material do isolamento?"]}', NUNO, t); if (!('situacao' in r)) throw new Error(JSON.stringify(r))
    expect(proporSituacao(r.situacao, t).escolha).toEqual(ler(NUNO).p.escolha); expect(r.duvidas).toHaveLength(1); expect(r.situacao.faltas).toEqual([])
    expect(lerResposta('{"ligacao":"escada"}', 'x', t)).toMatchObject({ erro: 'modelo' }); expect(lerResposta('{"ligacao":"soleira","escolha":{"parede":"vidro"}}', 'x', t)).toMatchObject({ erro: 'material' }); expect(lerResposta('{"ligacao":"soleira","escolha":{"isolamento":900}}', 'x', t)).toMatchObject({ erro: 'limites' }); expect(lerResposta('{"ligacao":"soleira","escolha":{"cor":"azul"}}', 'x', t)).toMatchObject({ erro: 'medida' })
    for (const l of ligacoes) for (const { escolha } of situacoesDe(l)) { const x = lerResposta(JSON.stringify({ ligacao: l.id, escolha }), '', t); expect('situacao' in x && proporSituacao(x.situacao, t).escolha, l.id).toEqual(escolha) }
    expect(ligacaoDe('soleira')).toBeTruthy()
  })
})
