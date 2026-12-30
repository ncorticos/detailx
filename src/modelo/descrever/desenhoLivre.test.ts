import { describe, expect, it } from 'vitest'
import { t } from '../../textos'
import { comporFolha } from '../folha'
import { avaliar, dizerProblema, escreverCorrecao, lerDesenhoLivre, TIPOS_PECA, type LeituraDesenho } from './desenhoLivre'
import { escreverExemplo, EXEMPLO_DESENHO } from './exemploDesenho'
import { escreverPedido, lerResposta } from './pedidoIA'
import regras from '../../../docs/regras-da-app.md?raw'

const frase = 'pala em betão de 70 cm na fachada com capoto de 8 cm', base = EXEMPLO_DESENHO.desenho
const com = (mudar: object, f = frase) => lerDesenhoLivre({ ...base, ...mudar }, f, t)
const tipos = (l: LeituraDesenho) => ('problemas' in l ? l.problemas : l.desenho.avisos).map((p) => p.tipo)
const mais = (...p: unknown[]) => com({ pecas: [...base.pecas, ...p] })
const so = (p: unknown) => com({ pecas: [p] })

describe('desenho de raiz por uma IA', () => {
  it('o exemplo do pedido lê-se, cabe na folha e não tem avisos', () => {
    const l = lerResposta(`Aqui está:\n\`\`\`json\n${escreverExemplo()}\n\`\`\``, frase, t)
    if (!('desenho' in l)) throw new Error(JSON.stringify(l))
    expect(l.desenho.avisos).toEqual([]); expect(l.duvidas).toHaveLength(1)
    expect(l.desenho.doc.nome).toBe('Pala em betão na fachada')
    expect(comporFolha(l.desenho.doc, t, new Date()).desenhoCabe).toBe(true)
    expect(l.desenho.doc.objetos.every((o) => o.tipo !== 'etiqueta' || o.objetoId)).toBe(true)
  })
  it('a avaliação é a da app e vai com o desenho', () => {
    const l = com({}), c = 'desenho' in l && avaliar(l.desenho.doc, t)
    expect(c && c.termica.resultado).toBe('U = 0,38 W/(m²·K)'); expect(c && c.condensacao.resultado).toBe(t.relatorios.condensacao.semRisco)
    const s = com({ calculo: undefined }); expect('desenho' in s && avaliar(s.desenho.doc, t)).toBeNull(); expect(tipos(s)).toEqual([])
    expect(tipos(com({ calculo: { fora: [-300, 330], dentro: [400, 300] } }))).toContain('calculo')
    expect(tipos(com({ calculo: { fora: [-300, 3300], dentro: [400, 3300] } }))).toContain('calculo')
  })
  it('só diz «pediste» quando a medida está na frase', () => {
    const l = com({ escolhas: [{ parte: 'Pala', valor: '700 mm', origem: 'pedido' }, { parte: 'Laje', valor: '200 mm', origem: 'pedido' }, { parte: 'Corte', valor: '80 mm', origem: 'ia' }, { parte: '', valor: 'x' }, 3] })
    expect('desenho' in l && l.desenho.escolhas.map((e) => e.origem)).toEqual(['pedido', 'duvidosa', 'ia'])
  })
  it('recusa o que não sabe desenhar e diz qual é a peça', () => {
    const l = mais({ tipo: 'retangulo', material: 'betao', x1: 0, y1: 0, x2: 10, y2: 10 }, { tipo: 'porta' }, null)
    if (!('problemas' in l)) throw new Error()
    expect(l.problemas.map((p) => [p.tipo, p.peca! - base.pecas.length])).toEqual([['materialParecido', 1], ['tipoPeca', 2], ['tipoPeca', 3]])
    expect(dizerProblema(l.problemas[0], t)).toMatch(/^Peça \d+, «retangulo»: o material «betao» \(«betao-armado», .*»\) não existe/)
    expect(escreverCorrecao(l.problemas, t).split('\n')).toHaveLength(4)
  })
  it.each([
    ['material', { tipo: 'retangulo', material: 'xyz', x1: 0, y1: 0, x2: 1, y2: 1 }], ['numero', { tipo: 'retangulo', x1: '0', y1: 0, x2: 1, y2: 1 }], ['numero', { tipo: 'retangulo', x1: 1e9, y1: 0, x2: 1, y2: 1 }],
    ['semTamanho', { tipo: 'retangulo', x1: 1, y1: 0, x2: 1, y2: 1 }], ['pontos', { tipo: 'poligono', material: 'xps', pontos: [[0, 0], [1, 1]] }], ['ponto', { tipo: 'poligono', material: 'xps', pontos: [[0, 0], [1, 1], [2]] }],
    ['cruzado', { tipo: 'poligono', material: 'xps', pontos: [[0, 0], [100, 100], [100, 0], [0, 90]] }], ['semTamanho', { tipo: 'poligono', material: 'xps', pontos: [[0, 0], [50, 0], [100, 0]] }],
    ['camadas', { tipo: 'parede', x: 0, y1: 0, y2: 100, camadas: [] }], ['camadas', { tipo: 'parede', x: 0, y1: 0, y2: 100, camadas: ['xps'] }], ['espessura', { tipo: 'laje', x1: 0, x2: 100, topo: 0, camadas: [['xps', -5]] }],
    ['semTamanho', { tipo: 'circulo', centro: [0, 0], raio: 0 }], ['semTexto', { tipo: 'texto', em: [0, 0] }], ['semTamanho', { tipo: 'rotura', de: [0, 0], ate: [0, 0] }], ['numero', { tipo: 'cotaH', y: 0, de: 0, x: [1] }],
    ['tipoPeca', { tipo: 'constructor' }], ['tipoPeca', { tipo: '__proto__' }],
  ])('recusa: %s', (tipo, p) => { const l = so(p); expect('problemas' in l && l.problemas[0].tipo).toBe(tipo) })
  it('recusa listas vazias, enormes ou sem material', () => {
    for (const v of [null, 'x', [], {}, { pecas: [] }, { pecas: {} }]) expect(tipos(lerDesenhoLivre(v, '', t))).toEqual(['semPecas'])
    expect(tipos(com({ pecas: Array(401).fill(base.pecas[0]) }))).toEqual(['demais'])
    expect(tipos(so({ tipo: 'texto', texto: 'a', em: [0, 0] }))).toEqual(['semMaterial'])
  })
  it('desenha com avisos o que se pode corrigir', () => {
    expect(tipos(com({ escala: 5 }))).toContain('escala'); expect(tipos(com({ escala: 50 }))).toContain('semEscala')
    expect(tipos(so({ tipo: 'retangulo', material: 'xps', x1: 0, y1: 0, x2: 9000, y2: 9000 }))).toEqual(expect.arrayContaining(['naoCabe', 'semEtiqueta']))
    expect(tipos(mais({ tipo: 'etiqueta', ponto: [-600, 500], numero: [-700, 500] }))).toEqual(['etiquetaVazia'])
    expect(tipos(mais({ tipo: 'etiqueta', ponto: [110, 290], numero: [110, 400] }))).toEqual(['numeroSobre'])
    expect(tipos(mais({ tipo: 'etiqueta', ponto: [110, 290], numero: [305, 435] }))).toEqual(['numerosJuntos'])
    expect(tipos(mais({ tipo: 'texto', texto: 'Tijolo', em: [100, 300] }))).toEqual(['textoSobre'])
    expect(tipos(mais({ tipo: 'cotaH', y: 300, de: 200, x: [0, 220] }))).toEqual(['cotaSobre'])
    expect(tipos(mais({ tipo: 'retangulo', material: 'pir', x1: 100, y1: 300, x2: 400, y2: 500 }))).toEqual(expect.arrayContaining(['sobrepostas', 'semEtiqueta']))
    expect(tipos(com({ escolhas: undefined }))).toEqual(['semEscolhas'])
  })
  it('limpa e corta os textos', () => { const l = com({ nome: `a\u0000<b>${'x'.repeat(200)}` }); expect('desenho' in l && l.desenho.doc.nome).toMatch(/^a <b>x{75}$/) })
  it('o pedido explica todos os tipos de peça e não deixa marcas por preencher', () => {
    const p = escreverPedido(frase, regras, t)
    for (const k of TIPOS_PECA) expect(p).toContain(`"${k}"`)
    expect(p).toContain('lisboa'); expect(p).not.toMatch(/\{(x|locais)\}/); expect(p).toContain('"betao-armado" = Betão armado')
  })
  it('uma resposta cortada é ilegível', () => expect(lerResposta(escreverExemplo().slice(0, 900), frase, t)).toHaveProperty('erro', 'ilegivel'))
})
