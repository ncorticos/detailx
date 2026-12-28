// Só para os testes: textos, números e etiquetas que se tapam num desenho.
import { formasDesenho } from '../desenho'
import { larguraHelvetica } from '../letras'
import { pecasDe } from '../pecas'
import type { Segmento } from '../tramas'
import type { Documento } from '../tipos'

interface Caixa { x1: number; y1: number; x2: number; y2: number; nome: string }
const tocam = (a: Caixa, b: Caixa) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2
const corta = (c: Caixa, [x1, y1, x2, y2]: Segmento) => {
  let de = 0, ate = 1
  for (const [p, d, m, n] of [[x1, x2 - x1, c.x1, c.x2], [y1, y2 - y1, c.y1, c.y2]]) {
    if (Math.abs(d) < 1e-9) { if (p <= m || p >= n) return false; continue }
    const [u, v] = [(m - p) / d, (n - p) / d].sort((a, b) => a - b); de = Math.max(de, u); ate = Math.min(ate, v)
  }
  return ate - de > 1e-6
}
/** Colisões entre números, textos, etiquetas, linhas de cota e de chamada, e textos sobre peças. */
export function colisoes(d: Documento): string[] {
  const p = d.escala, formas = formasDesenho(d).filter((f) => f.layer === 'cotas'), r: string[] = []
  const circulos = formas.flatMap((f): Caixa[] => (f.t === 'circulo' && f.raio > p ? [{ x1: f.centro.x - f.raio, x2: f.centro.x + f.raio, y1: f.centro.y - f.raio, y2: f.centro.y + f.raio, nome: `etiqueta ${f.centro.x},${f.centro.y}` }] : []))
  const textos = formas.flatMap((f): Caixa[] => {
    if (f.t !== 'texto' || f.negrito) return []
    const l = larguraHelvetica(f.texto, f.tamanho), x = f.ancora === 'meio' ? f.x - l / 2 : f.x
    return [{ x1: x, x2: x + l, y1: f.y, y2: f.y + f.tamanho * 0.72, nome: `«${f.texto}» ${f.x},${f.y}` }]
  })
  const caixas = [...circulos, ...textos]
  caixas.forEach((a, i) => caixas.slice(i + 1).forEach((b) => { if (tocam(a, b)) r.push(`${a.nome} / ${b.nome}`) }))
  const linhas = formas.flatMap((f) => (f.t === 'tracos' ? f.segmentos : []))
  for (const c of textos) for (const s of linhas) if (corta(c, s)) r.push(`${c.nome} / linha ${s}`)
  for (const c of circulos) for (const s of linhas) {
    const margem = 0.05 * p
    if (corta({ ...c, x1: c.x1 + margem, x2: c.x2 - margem, y1: c.y1 + margem, y2: c.y2 - margem }, s) && !d.objetos.some((o) => o.tipo === 'etiqueta' && o.a.x === s[0] && o.a.y === s[1] && Math.abs(o.b.x - (c.x1 + c.x2) / 2) < 1e-6 && Math.abs(o.b.y - (c.y1 + c.y2) / 2) < 1e-6)) r.push(`${c.nome} / linha ${s}`)
  }
  for (const c of textos) for (const q of d.objetos.flatMap(pecasDe)) {
    const p = q.poligono, meio = { x: (c.x1 + c.x2) / 2, y: (c.y1 + c.y2) / 2 }, lados = p.map((a, i): Segmento => { const b = p[(i + 1) % p.length]; return [a.x, a.y, b.x, b.y] })
    // Toca se um lado corta o texto ou se o texto está todo por dentro
    const dentro = lados.filter(([x1, y1, x2, y2]) => y1 > meio.y !== y2 > meio.y && meio.x < x1 + ((meio.y - y1) * (x2 - x1)) / (y2 - y1)).length % 2 === 1
    if (dentro || lados.some((s) => corta(c, s))) r.push(`${c.nome} / ${q.materialId}`)
  }
  return r
}
