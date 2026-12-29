// Peças com área e material: polígonos para as tramas, material num ponto e contornos sem juntas falsas.
import { retangulosCamadas } from './camadas'
import { dentro, type Segmento } from './tramas'
import type { Objeto, Ponto } from './tipos'

export interface Peca {
  chave: string; objetoId: string; materialId: string; poligono: Ponto[]; eixo: number
  /** Só nas peças retangulares. */
  ret?: { x: number; y: number; l: number; a: number }
}

export const temArea = (o: Objeto) => o.tipo === 'retangulo' || o.tipo === 'circulo' || (o.tipo === 'polilinha' && o.fechada)

const cantos = (x: number, y: number, l: number, a: number): Ponto[] => [{ x, y }, { x: x + l, y }, { x: x + l, y: y + a }, { x, y: y + a }]

/** Direção do lado mais comprido, em graus: é por ela que correm as fibras. Prefere um lado direito quase tão comprido a um inclinado. */
function eixoComprido(pontos: Ponto[]): number {
  let maior = 0, eixo = 0
  pontos.forEach((a, i) => {
    const b = pontos[(i + 1) % pontos.length], dx = b.x - a.x, dy = b.y - a.y, direito = Math.abs(dx) < 0.01 || Math.abs(dy) < 0.01, l = Math.hypot(dx, dy) * (direito ? 1.05 : 1)
    if (l > maior + 0.01) { maior = l; eixo = Math.abs(dx) < 0.01 ? 90 : Math.abs(dy) < 0.01 ? 0 : (Math.atan(dy / dx) * 180) / Math.PI }
  })
  return eixo
}

export function pecasDe(o: Objeto): Peca[] {
  if (o.tipo === 'elemento') {
    return retangulosCamadas(o).map((r) => ({
      chave: r.camada.id, objetoId: o.id, materialId: r.camada.materialId, poligono: cantos(r.x, r.y, r.largura, r.altura),
      eixo: o.direcao === 'vertical' ? 90 : 0, ret: { x: r.x, y: r.y, l: r.largura, a: r.altura },
    }))
  }
  if (!temArea(o) || !('materialId' in o) || !o.materialId) return []
  const base = { chave: o.id, objetoId: o.id, materialId: o.materialId, eixo: 0 }
  if (o.tipo === 'retangulo') return [{ ...base, poligono: cantos(o.x, o.y, o.largura, o.altura), eixo: o.altura > o.largura ? 90 : 0, ret: { x: o.x, y: o.y, l: o.largura, a: o.altura } }]
  if (o.tipo === 'circulo') return [{ ...base, poligono: Array.from({ length: 72 }, (_, i) => ({ x: o.centro.x + o.raio * Math.cos((i * Math.PI) / 36), y: o.centro.y + o.raio * Math.sin((i * Math.PI) / 36) })) }]
  if (o.tipo === 'polilinha') return [{ ...base, poligono: o.pontos, eixo: eixoComprido(o.pontos) }]
  return []
}

/** Uma folha até 0,5 mm não se vê à escala: desenha-se com um traço forte e interrompido, a meio. */
export const TRACO_FOLHA = 0.9
const FOLHA = 0.5
/** Traços de uma folha fina, ou null se a peça tiver espessura que se veja. `p` é a escala. */
export function tracosFolha({ ret }: Peca, p: number): Segmento[] | null {
  if (!ret || Math.min(ret.l, ret.a) > FOLHA) return null
  const deitada = ret.l > ret.a, c = Math.max(ret.l, ret.a), passo = 5.5 * p, n = Math.max(1, Math.round((c + 1.5 * p) / passo)), falha = n > 1 ? 1.5 * p : 0, t = (c - falha * (n - 1)) / n
  const x = ret.x + ret.l / 2, y = ret.y + ret.a / 2
  return Array.from({ length: n }, (_, i): Segmento => { const a = i * (t + falha); return deitada ? [ret.x + a, y, ret.x + a + t, y] : [x, ret.y + a, x, ret.y + a + t] })
}

/** Peça visível num ponto: a que está mais à frente. */
export function pecaEm(objetos: Objeto[], p: Ponto): Peca | null {
  for (let i = objetos.length - 1; i >= 0; i--) for (const q of pecasDe(objetos[i])) if (dentro(q.poligono, p)) return q
  return null
}

/** Tira de [de, ate] os troços ocupados. */
function subtrair(de: number, ate: number, ocupados: [number, number][]): [number, number][] {
  let livres: [number, number][] = [[de, ate]]
  for (const [a, b] of ocupados) livres = livres.flatMap(([x, y]): [number, number][] => (b <= x || a >= y ? [[x, y]] : [[x, a], [b, y]]).filter(([m, n]) => n - m > 0.01) as [number, number][])
  return livres
}

/** Contorno das peças retangulares, sem as arestas encostadas a outra peça do mesmo material. */
export function contornos(pecas: Peca[]): Map<string, Segmento[]> {
  const grupos = new Map<string, Peca[]>()
  for (const p of pecas) if (p.ret) grupos.set(p.materialId, [...(grupos.get(p.materialId) ?? []), p])
  const igual = (a: number, b: number) => Math.abs(a - b) < 0.01
  const r = new Map<string, Segmento[]>()
  for (const grupo of grupos.values()) for (const p of grupo) {
    const { x, y, l, a } = p.ret!
    const outros = grupo.filter((q) => q !== p).map((q) => q.ret!)
    const v = (X: number, encosta: (q: (typeof outros)[number]) => number): Segmento[] =>
      subtrair(y, y + a, outros.filter((q) => igual(encosta(q), X)).map((q) => [q.y, q.y + q.a])).map(([m, n]) => [X, m, X, n])
    const h = (Y: number, encosta: (q: (typeof outros)[number]) => number): Segmento[] =>
      subtrair(x, x + l, outros.filter((q) => igual(encosta(q), Y)).map((q) => [q.x, q.x + q.l])).map(([m, n]) => [m, Y, n, Y])
    r.set(p.chave, [...v(x, (q) => q.x + q.l), ...v(x + l, (q) => q.x), ...h(y, (q) => q.y + q.a), ...h(y + a, (q) => q.y)])
  }
  return r
}
