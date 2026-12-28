// Conversão entre milímetros do modelo e píxeis do ecrã.
import type { Caixa, Ponto } from './tipos'

/** `zoom` em píxeis por mm do modelo; (ox, oy) é a origem do modelo no ecrã. */
export interface Vista { ox: number; oy: number; zoom: number }
export const ZOOM_MIN = 0.02
export const ZOOM_MAX = 40

export const paraEcra = (v: Vista, p: Ponto): Ponto => ({ x: v.ox + p.x * v.zoom, y: v.oy - p.y * v.zoom })
export const paraModelo = (v: Vista, p: Ponto): Ponto => ({ x: (p.x - v.ox) / v.zoom, y: (v.oy - p.y) / v.zoom })

/** Amplia mantendo fixo o ponto do ecrã indicado. */
export function ampliar(v: Vista, fator: number, centro: Ponto): Vista {
  const zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, v.zoom * fator))
  const k = zoom / v.zoom
  return { zoom, ox: centro.x - (centro.x - v.ox) * k, oy: centro.y - (centro.y - v.oy) * k }
}

export function enquadrar(c: Caixa, largura: number, altura: number, margem: number): Vista {
  const zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.min(
    (largura - 2 * margem) / Math.max(c.x2 - c.x1, 1), (altura - 2 * margem) / Math.max(c.y2 - c.y1, 1))))
  return { zoom, ox: largura / 2 - ((c.x1 + c.x2) / 2) * zoom, oy: altura / 2 + ((c.y1 + c.y2) / 2) * zoom }
}

/** Menor passo 1, 2 ou 5 × 10ⁿ mm (mínimo 1) que ocupa pelo menos `minimo` píxeis. */
export function passoRegua(zoom: number, minimo: number): number {
  for (let base = 1; ; base *= 10) for (const m of [1, 2, 5]) if (base * m * zoom >= minimo) return base * m
}
