// Escreve formas num PDF vetorial, uma página por folha. 1 mm de papel = 72/25,4 pontos.
import type { Forma } from '../modelo/desenho'
import { codigo1252, larguraHelvetica, SYMBOL } from '../modelo/letras'

const K = 72 / 25.4
const n = (v: number) => String(Math.round(v * K * 1000) / 1000)
const cor = (h: string) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ')
const hex = (codigos: number[]) => `<${codigos.map((c) => c.toString(16).padStart(2, '0')).join('')}>`

/** Parte o texto em troços de Helvetica e de Symbol. */
function trocos(texto: string): { symbol: boolean; codigos: number[] }[] {
  const r: { symbol: boolean; codigos: number[] }[] = []
  for (const c of texto.normalize('NFC')) {
    const symbol = codigo1252(c) === null && !!SYMBOL[c]
    const codigo = symbol ? SYMBOL[c][0] : codigo1252(c) ?? 63
    if (r.length && r[r.length - 1].symbol === symbol) r[r.length - 1].codigos.push(codigo)
    else r.push({ symbol, codigos: [codigo] })
  }
  return r
}
const largura = (texto: string, tamanho: number, negrito?: boolean) =>
  [...texto.normalize('NFC')].reduce((s, c) => s + (codigo1252(c) === null && SYMBOL[c] ? (SYMBOL[c][1] / 1000) * tamanho : larguraHelvetica(c, tamanho, negrito)), 0)

function circulo(x: number, y: number, r: number): string {
  const k = r * 0.5522847
  return `${n(x + r)} ${n(y)} m ${n(x + r)} ${n(y + k)} ${n(x + k)} ${n(y + r)} ${n(x)} ${n(y + r)} c ${n(x - k)} ${n(y + r)} ${n(x - r)} ${n(y + k)} ${n(x - r)} ${n(y)} c `
    + `${n(x - r)} ${n(y - k)} ${n(x - k)} ${n(y - r)} ${n(x)} ${n(y - r)} c ${n(x + k)} ${n(y - r)} ${n(x + r)} ${n(y - k)} ${n(x + r)} ${n(y)} c h`
}

function operacoes(f: Forma): string {
  const caminho = (ps: { x: number; y: number }[]) => ps.map((q, i) => `${n(q.x)} ${n(q.y)} ${i ? 'l' : 'm'}`).join(' ')
  switch (f.t) {
    case 'area': return `${cor(f.cor)} rg ${caminho(f.poligono)} h f*`
    case 'tracos': return `${cor(f.cor)} RG ${n(f.espessura)} w ${f.trama ? 0 : 2} J\n${f.segmentos.map(([a, b, c, d]) => `${n(a)} ${n(b)} m ${n(c)} ${n(d)} l`).join('\n')} S`
    case 'polilinha': return `${cor(f.cor)} RG ${n(f.espessura)} w 0 J 1 j ${caminho(f.pontos)} ${f.fechada ? 's' : 'S'}`
    case 'circulo': return `${f.fundo ? `${cor(f.fundo)} rg ` : ''}${f.espessura ? `${cor(f.cor)} RG ${n(f.espessura)} w ` : ''}${circulo(f.centro.x, f.centro.y, f.raio)} ${f.fundo ? (f.espessura ? 'B' : 'f') : 'S'}`
    case 'pontos': {
      // Um traço de comprimento zero com pontas redondas é um ponto cheio
      const porRaio = new Map<number, typeof f.pontos>()
      for (const q of f.pontos) { const g = porRaio.get(q.raio); if (g) g.push(q); else porRaio.set(q.raio, [q]) }
      return `${cor(f.cor)} RG 1 J\n${[...porRaio].map(([r, ps]) => `${n(r * 2)} w ${ps.map((q) => `${n(q.x)} ${n(q.y)} m ${n(q.x)} ${n(q.y)} l`).join('\n')} S`).join('\n')}`
    }
    case 'texto': {
      const x = f.ancora === 'meio' ? f.x - largura(f.texto, f.tamanho, f.negrito) / 2 : f.x
      return `BT ${cor(f.cor)} rg 1 0 0 1 ${n(x)} ${n(f.y)} Tm ${trocos(f.texto).map((s) => `/${s.symbol ? 'F3' : f.negrito ? 'F2' : 'F1'} ${n(f.tamanho)} Tf ${hex(s.codigos)} Tj`).join(' ')} ET`
    }
  }
}

export function escreverPdf(folhas: Forma[][], larguraMm: number, alturaMm: number, titulo: string): Uint8Array<ArrayBuffer> {
  const utf16 = [0xfe, 0xff, ...[...Array(titulo.length).keys()].flatMap((i) => [titulo.charCodeAt(i) >> 8, titulo.charCodeAt(i) & 255])]
  const letra = (nome: string, extra = '') => `<< /Type /Font /Subtype /Type1 /BaseFont /${nome}${extra} >>`
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>',
    `<< /Type /Pages /Kids [${folhas.map((_, i) => `${7 + 2 * i} 0 R`).join(' ')}] /Count ${folhas.length} >>`,
    letra('Helvetica', ' /Encoding /WinAnsiEncoding'), letra('Helvetica-Bold', ' /Encoding /WinAnsiEncoding'), letra('Symbol'),
    `<< /Title ${hex(utf16)} >>`,
    ...folhas.flatMap((formas, i) => {
      const conteudo = formas.map(operacoes).join('\n')
      return [
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(larguraMm)} ${n(alturaMm)}] /Contents ${8 + 2 * i} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> >>`,
        `<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`,
      ]
    }),
  ]
  // Só há ASCII no ficheiro, por isso posições em caracteres e em bytes coincidem
  let s = '%PDF-1.6\n'
  const posicoes = objetos.map((o, i) => { const p = s.length; s += `${i + 1} 0 obj\n${o}\nendobj\n`; return p })
  const xref = s.length
  s += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${posicoes.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}`
  s += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return new TextEncoder().encode(s)
}
