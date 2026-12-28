// Dois desenhos em imagens da mesma janela de medidas reais: mesma escala e mesma posição.
import { escreverSvg } from '../exportar/svg'
import { caixaFormas, transformar, type Forma } from '../modelo/desenho'

export function ladoALado(f: Forma[][]): (string | null)[] {
  const cs = f.map(caixaFormas), c = cs.filter((q) => q !== null)
  if (!c.length) return f.map(() => null)
  const x1 = Math.min(...c.map((q) => q.x1)), y1 = Math.min(...c.map((q) => q.y1)), l = Math.max(...c.map((q) => q.x2)) - x1, h = Math.max(...c.map((q) => q.y2)) - y1, k = 280 / Math.max(l, h)
  return f.map((g, i) => cs[i] && `data:image/svg+xml;charset=utf-8,${encodeURIComponent(escreverSvg(transformar(g, k, 2 - x1 * k, 2 - y1 * k), Math.ceil(l * k + 4), Math.ceil(h * k + 4), ''))}`)
}
