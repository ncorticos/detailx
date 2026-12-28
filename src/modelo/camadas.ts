// Geometria do elemento por camadas.
import type { Camada, Elemento } from './tipos'

export const espessuraTotal = (camadas: Camada[]) => camadas.reduce((s, c) => s + c.espessura, 0)

export interface RetanguloCamada { camada: Camada; x: number; y: number; largura: number; altura: number }

export function retangulosCamadas(e: Elemento): RetanguloCamada[] {
  let acumulado = 0
  const total = espessuraTotal(e.camadas)
  return e.camadas.map((camada) => {
    const inicio = acumulado
    acumulado += camada.espessura
    return e.direcao === 'vertical'
      ? { camada, x: e.x + inicio, y: e.y, largura: camada.espessura, altura: e.comprimento }
      : { camada, x: e.x, y: e.y + total - acumulado, largura: e.comprimento, altura: camada.espessura }
  })
}
