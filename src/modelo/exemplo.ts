// Documento inicial e detalhe de exemplo (desenho próprio, genérico).
import { solto } from '../textos/soltos'
import type { Camada, Documento, Elemento, Layer } from './tipos'
import { artesIniciais } from './materiais'
import { novoId } from './tipos'

export const layersIniciais = (): Layer[] => [
  { id: 'construcao', nome: solto('Construção'), cor: '#22282b', visivel: true, bloqueado: false },
  { id: 'cotas', nome: solto('Cotas e textos'), cor: '#1d4f91', visivel: true, bloqueado: false },
]
export const documentoVazio = (nome: string): Documento => ({ codigo: '', nome, projeto: '', escala: 10, layers: layersIniciais(), objetos: [], artes: artesIniciais(), arteDeMaterial: {}, materiais: [] })

const cam = (materialId: string, espessura: number): Camada => ({ id: novoId(), materialId, espessura })
const elem = (nome: string, x: number, y: number, comprimento: number, direcao: Elemento['direcao'], camadas: Camada[], cotas = false): Elemento =>
  ({ id: novoId(), layerId: 'construcao', tipo: 'elemento', nome: solto(nome), x, y, comprimento, direcao, camadas, cotas })

export function documentoExemplo(): Documento {
  const parede = () => [cam('reboco-armado', 8), cam('cortica', 80), cam('tijolo', 220), cam('reboco', 15)]
  const texto = (conteudo: string, x: number, y: number) =>
    ({ id: novoId(), layerId: 'cotas', tipo: 'texto' as const, pos: { x, y }, conteudo: solto(conteudo), altura: 2.5 })
  const laje = elem('Laje', 88, -200, 812, 'horizontal', [cam('betao-armado', 200)], true)
  const pavimento = elem('Pavimento', 323, 0, 577, 'horizontal', [cam('madeira', 14), cam('betonilha', 60)], true)
  const principal = elem('Parede exterior', 0, 0, 430, 'vertical', parede(), true)
  const etiqueta = (o: Elemento, ax: number, ay: number, bx: number, by: number) =>
    ({ id: novoId(), layerId: 'cotas', tipo: 'etiqueta' as const, a: { x: ax, y: ay }, b: { x: bx, y: by }, objetoId: o.id })
  return {
    ...documentoVazio(solto('Parede exterior e laje')),
    projeto: solto('Casa de exemplo'),
    objetos: [
      elem('Parede inferior', 0, -480, 280, 'vertical', parede()),
      elem('Isolamento no topo da laje', 0, -200, 200, 'vertical', [cam('reboco-armado', 8), cam('cortica', 80)]),
      laje,
      elem('Teto', 323, -215, 577, 'horizontal', [cam('reboco', 15)]),
      pavimento, principal,
      { id: novoId(), layerId: 'construcao', tipo: 'retangulo', x: 323, y: 74, largura: 15, altura: 80, materialId: 'madeira' },
      texto('Exterior', -200, -100), texto('Interior', 660, 300), texto('Interior', 660, -360),
      etiqueta(principal, 4, 370, -110, 370), etiqueta(principal, 48, 290, -110, 290), etiqueta(principal, 198, 210, -110, 210),
      etiqueta(principal, 315, 330, 470, 330), etiqueta(pavimento, 600, 67, 600, 215), etiqueta(pavimento, 720, 30, 720, 215),
      etiqueta(laje, 520, -100, 520, -330),
    ],
  }
}
