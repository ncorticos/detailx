// Escreve formas em SVG com tamanho físico em milímetros.
import type { Forma } from '../modelo/desenho'

const n = (v: number) => String(Math.round(v * 1000) / 1000)
const seguro = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export function escreverSvg(formas: Forma[], largura: number, altura: number, titulo: string): string {
  const p = (x: number, y: number) => `${n(x)} ${n(altura - y)}`
  const traco = (cor: string, e: number) => `fill="none" stroke="${seguro(cor)}" stroke-width="${n(e)}"`
  const linha = (f: Forma): string => {
    switch (f.t) {
      case 'area': return `<path d="M${f.poligono.map((q) => p(q.x, q.y)).join('L')}Z" fill="${seguro(f.cor)}"/>`
      case 'tracos': return `<path d="${f.segmentos.map(([a, b, c, d]) => `M${p(a, b)}L${p(c, d)}`).join('')}" ${traco(f.cor, f.espessura)}${f.trama ? '' : ' stroke-linecap="square"'}/>`
      case 'polilinha': return `<path d="M${f.pontos.map((q) => p(q.x, q.y)).join('L')}${f.fechada ? 'Z' : ''}" ${traco(f.cor, f.espessura)} stroke-linejoin="round"/>`
      case 'circulo': return `<circle cx="${n(f.centro.x)}" cy="${n(altura - f.centro.y)}" r="${n(f.raio)}" fill="${seguro(f.fundo ?? 'none')}"${f.espessura ? ` stroke="${seguro(f.cor)}" stroke-width="${n(f.espessura)}"` : ''}/>`
      case 'pontos': return `<g fill="${seguro(f.cor)}">${f.pontos.map((q) => `<circle cx="${n(q.x)}" cy="${n(altura - q.y)}" r="${n(q.raio)}"/>`).join('')}</g>`
      case 'texto': return `<text x="${n(f.x)}" y="${n(altura - f.y)}" font-size="${n(f.tamanho)}" fill="${seguro(f.cor)}"${f.ancora === 'meio' ? ' text-anchor="middle"' : ''}${f.negrito ? ' font-weight="bold"' : ''}>${seguro(f.texto)}</text>`
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}mm" height="${altura}mm" viewBox="0 0 ${largura} ${altura}" font-family="Helvetica, Arial, sans-serif">
<title>${seguro(titulo)}</title>
<rect width="${largura}" height="${altura}" fill="#fff"/>
${formas.map(linha).join('\n')}
</svg>
`
}
