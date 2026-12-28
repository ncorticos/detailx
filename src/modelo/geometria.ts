// Limites, deslocação e ajuste de pontos.
import { espessuraTotal, retangulosCamadas } from './camadas'
import type { Caixa, Escala, Grelha, Objeto, Ponto } from './tipos'

const caixaDe = (ps: Ponto[]): Caixa => ({
  x1: Math.min(...ps.map((p) => p.x)), y1: Math.min(...ps.map((p) => p.y)),
  x2: Math.max(...ps.map((p) => p.x)), y2: Math.max(...ps.map((p) => p.y)),
})

export function limites(o: Objeto): Caixa {
  switch (o.tipo) {
    case 'linha':
    case 'rotura': return caixaDe([o.a, o.b])
    case 'polilinha': return caixaDe(o.pontos)
    case 'retangulo': return { x1: o.x, y1: o.y, x2: o.x + o.largura, y2: o.y + o.altura }
    case 'circulo': return { x1: o.centro.x - o.raio, y1: o.centro.y - o.raio, x2: o.centro.x + o.raio, y2: o.centro.y + o.raio }
    case 'texto': return caixaDe([o.pos])
    case 'cota': return caixaDe([o.a, o.b, o.pos])
    case 'etiqueta': return caixaDe([o.a, o.b])
    case 'elemento': {
      const t = espessuraTotal(o.camadas)
      const [l, a] = o.direcao === 'vertical' ? [t, o.comprimento] : [o.comprimento, t]
      return { x1: o.x, y1: o.y, x2: o.x + l, y2: o.y + a }
    }
  }
}

/** Limites de tudo, com espaço para as cotas dos elementos e os textos (mm de papel × escala). */
export function limitesTodos(objetos: Objeto[], escala: Escala): Caixa | null {
  if (!objetos.length) return null
  return caixaDe(objetos.flatMap((o) => {
    const c = limites(o)
    if (o.tipo === 'elemento' && o.cotas) { if (o.direcao === 'vertical') c.y2 += 17 * escala; else c.x2 += 26 * escala }
    if (o.tipo === 'texto') { c.x2 += o.conteudo.length * o.altura * 0.56 * escala; c.y2 += o.altura * escala }
    if (o.tipo === 'etiqueta') { c.x1 -= 3 * escala; c.x2 += 3 * escala; c.y1 -= 3 * escala; c.y2 += 3 * escala }
    if (o.tipo === 'rotura') { c.x1 -= 2 * escala; c.x2 += 2 * escala; c.y1 -= 2 * escala; c.y2 += 2 * escala }
    if (o.tipo === 'cota') { c.x1 -= 3 * escala; c.x2 += 8 * escala; c.y1 -= 3 * escala; c.y2 += 5 * escala }
    return [{ x: c.x1, y: c.y1 }, { x: c.x2, y: c.y2 }]
  }))
}

export function mover(o: Objeto, dx: number, dy: number): Objeto {
  const m = (p: Ponto): Ponto => ({ x: p.x + dx, y: p.y + dy })
  switch (o.tipo) {
    case 'linha':
    case 'rotura':
    case 'etiqueta': return { ...o, a: m(o.a), b: m(o.b) }
    case 'polilinha': return { ...o, pontos: o.pontos.map(m) }
    case 'circulo': return { ...o, centro: m(o.centro) }
    case 'texto': return { ...o, pos: m(o.pos) }
    case 'cota': return { ...o, a: m(o.a), b: m(o.b), pos: m(o.pos) }
    case 'retangulo':
    case 'elemento': return { ...o, x: o.x + dx, y: o.y + dy }
  }
}

const cantos = (x: number, y: number, l: number, a: number): Ponto[] =>
  [{ x, y }, { x: x + l, y }, { x: x + l, y: y + a }, { x, y: y + a }]

/** Pontos a que o cursor se agarra: extremos, cantos e centros. */
export function pontosNotaveis(o: Objeto): Ponto[] {
  switch (o.tipo) {
    case 'linha': return [o.a, o.b, { x: (o.a.x + o.b.x) / 2, y: (o.a.y + o.b.y) / 2 }]
    case 'rotura': return [o.a, o.b]
    case 'polilinha': return o.pontos
    case 'retangulo': return cantos(o.x, o.y, o.largura, o.altura)
    case 'circulo': return [o.centro]
    case 'elemento': return retangulosCamadas(o).flatMap((r) => cantos(r.x, r.y, r.largura, r.altura))
    default: return []
  }
}

/** Linha de rotura: passa 2 mm de papel para lá dos extremos e faz o ziguezague a meio. `p` converte papel em modelo. */
export function pontosRotura({ a, b }: { a: Ponto; b: Ponto }, p: number): Ponto[] {
  const d = distancia(a, b)
  if (d === 0) return [a, b]
  const u = { x: (b.x - a.x) / d, y: (b.y - a.y) / d }, k = Math.min(p, d / 4)
  const em = (s: number, n: number): Ponto => ({ x: a.x + u.x * s - u.y * n, y: a.y + u.y * s + u.x * n })
  return [em(-2 * p, 0), em(d / 2 - 1.4 * k, 0), em(d / 2 - 0.6 * k, 1.4 * k), em(d / 2 + 0.6 * k, -1.4 * k), em(d / 2 + 1.4 * k, 0), em(d + 2 * p, 0)]
}

export const distancia = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.y - b.y)
export const aGrelha = (v: number, g: Grelha) => Math.round(v / g) * g || 0

/** Ajusta primeiro a pontos existentes, dentro da tolerância; depois à grelha. */
export function ajustar(p: Ponto, grelha: Grelha, pontos: Ponto[], tolerancia: number): { ponto: Ponto; aPonto: boolean } {
  let melhor: Ponto | null = null
  let d = tolerancia
  for (const q of pontos) {
    const dq = distancia(p, q)
    if (dq <= d) { melhor = q; d = dq }
  }
  if (melhor) return { ponto: { x: melhor.x, y: melhor.y }, aPonto: true }
  return { ponto: { x: aGrelha(p.x, grelha), y: aGrelha(p.y, grelha) }, aPonto: false }
}

export function ortogonal(origem: Ponto, p: Ponto): Ponto {
  return Math.abs(p.x - origem.x) >= Math.abs(p.y - origem.y) ? { x: p.x, y: origem.y } : { x: origem.x, y: p.y }
}

/** Deslocação ajustada: encosta um ponto do que se move a um ponto fixo; se nenhum estiver perto, anda à grelha. */
export function ajustarDeslocacao(d: Ponto, movidos: Ponto[], fixos: Ponto[], grelha: Grelha, tolerancia: number): Ponto {
  let melhor: Ponto | null = null
  let menor = tolerancia
  for (const m of movidos) for (const f of fixos) {
    const dist = Math.hypot(m.x + d.x - f.x, m.y + d.y - f.y)
    if (dist <= menor) { menor = dist; melhor = { x: f.x - m.x, y: f.y - m.y } }
  }
  return melhor ?? { x: aGrelha(d.x, grelha), y: aGrelha(d.y, grelha) }
}
