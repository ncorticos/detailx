// Peças para desenhar modelos: cada função devolve um ou mais objetos do documento. Medidas em mm.
import { solto } from '../../textos/soltos'
import { espessuraTotal } from '../camadas'
import { documentoVazio } from '../exemplo'
import { pecaEm } from '../pecas'
import { novoId, type Direcao, type Documento, type Escala, type Objeto } from '../tipos'

const C = { layerId: 'construcao' }, K = { layerId: 'cotas' }
type P = [x: number, y: number]
const xy = ([x, y]: P) => ({ x, y })

/** Retângulo pelos cantos inferior esquerdo e superior direito; sem material fica só o contorno. */
export const ret = (materialId: string | undefined, x1: number, y1: number, x2: number, y2: number): Objeto =>
  ({ ...C, id: novoId(), tipo: 'retangulo', x: x1, y: y1, largura: x2 - x1, altura: y2 - y1, ...(materialId ? { materialId } : {}) })
export const circulo = (x: number, y: number, raio: number): Objeto => ({ ...C, id: novoId(), tipo: 'circulo', centro: { x, y }, raio })
export const area = (materialId: string, pontos: P[]): Objeto => ({ ...C, id: novoId(), tipo: 'polilinha', pontos: pontos.map(xy), fechada: true, materialId })
/** Linha solta, sem material. */
export const traco = (...pontos: P[]): Objeto => ({ ...C, id: novoId(), tipo: 'polilinha', pontos: pontos.map(xy), fechada: false })
/** Linha de chamada, no layer das cotas. */
export const chamada = (...pontos: P[]): Objeto => ({ ...traco(...pontos), ...K })

type Camadas = [materialId: string, espessura: number][]
const elemento = (nome: string, direcao: Direcao, x: number, y: number, comprimento: number, camadas: Camadas): Objeto =>
  ({ ...C, id: novoId(), tipo: 'elemento', nome: solto(nome), x, y, comprimento, direcao, cotas: false, camadas: camadas.map(([materialId, espessura]) => ({ id: novoId(), materialId, espessura })) })
/** Parede entre `y1` e `y2`, a partir de `x`, com as camadas da esquerda para a direita. */
export const parede = (nome: string, x: number, y1: number, y2: number, camadas: Camadas) => elemento(nome, 'vertical', x, y1, y2 - y1, camadas)
/** Laje ou pavimento entre `x1` e `x2`, com a face de cima em `topo` e as camadas de cima para baixo. */
export const laje = (nome: string, x1: number, x2: number, topo: number, camadas: Camadas) =>
  elemento(nome, 'horizontal', x1, topo - espessuraTotal(camadas.map(([materialId, espessura]) => ({ id: '', materialId, espessura }))), x2 - x1, camadas)

export const texto = (conteudo: string, x: number, y: number): Objeto => ({ ...K, id: novoId(), tipo: 'texto', pos: { x, y }, conteudo, altura: 2.5 })
export const etiqueta = (ax: number, ay: number, bx: number, by: number): Objeto => ({ ...K, id: novoId(), tipo: 'etiqueta', a: { x: ax, y: ay }, b: { x: bx, y: by }, objetoId: '' })
export const rotura = (a: P, b: P): Objeto => ({ ...C, id: novoId(), tipo: 'rotura', a: xy(a), b: xy(b) })
/** Cadeia horizontal na altura `y`, com as chamadas a partir de `de`. */
export const cotasH = (y: number, de: number, xs: number[]): Objeto[] =>
  xs.slice(1).map((x, i) => ({ ...K, id: novoId(), tipo: 'cota', a: { x: xs[i], y: de }, b: { x, y: de }, pos: { x, y }, direcao: 'horizontal' }))
/** Cadeia vertical na posição `x`, com as chamadas a partir de `de`. */
export const cotasV = (x: number, de: number, ys: number[]): Objeto[] =>
  ys.slice(1).map((y, i) => ({ ...K, id: novoId(), tipo: 'cota', a: { x: de, y: ys[i] }, b: { x: de, y }, pos: { x, y }, direcao: 'vertical' }))

/** Desenho de um modelo. `lugares` tem um id por cada peça possível, incluindo as que estas medidas não pedem. */
export type Desenhado = Documento & { lugares: string[] }
/** Junta tudo e prende cada etiqueta à peça para que aponta. Uma peça que as medidas não pedem vem a null e guarda o lugar. */
export function montar(nome: string, escala: Escala, pecas: (Objeto | null)[]): Desenhado {
  const objetos = pecas.filter((o) => o !== null)
  return { ...documentoVazio(nome), escala, lugares: pecas.map((o) => o?.id ?? novoId()), objetos: objetos.map((o) => (o.tipo === 'etiqueta' ? { ...o, objetoId: pecaEm(objetos, o.a)?.objetoId ?? '' } : o)) }
}
