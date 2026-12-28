// Escreve o desenho em DXF R12, em milímetros reais, com a legenda ao lado.
import { caixaFormas, formasDesenho, transformar, type Forma } from '../modelo/desenho'
import { formasLegenda } from '../modelo/folha'
import { codigo1252 } from '../modelo/letras'
import type { Documento } from '../modelo/tipos'
import type { Textos } from '../textos/pt'
import { layersDxf, type ModoDxf } from './layersDxf'

/** Altura das maiúsculas em relação ao tamanho da letra: o DXF mede texto pelas maiúsculas. */
const MAIUSCULA = 0.72
const n = (v: number) => (Math.round(v * 10000) / 10000 || 0).toFixed(4)
export function escreverDxf(doc: Documento, t: Textos, modo: ModoDxf = 'desenho'): Uint8Array<ArrayBuffer> {
  const plano = layersDxf(doc, t, modo)
  const desenho = formasDesenho(doc)
  const c = caixaFormas(desenho)
  const legenda = c ? transformar(formasLegenda(doc, 96, Infinity, t.legenda.porAtribuir).formas, doc.escala, c.x2 + 15 * doc.escala, c.y2) : []
  const saida: string[] = []
  const g = (...pares: (string | number)[]) => { for (let i = 0; i < pares.length; i += 2) saida.push(String(pares[i]), String(pares[i + 1])) }
  const xy = (x: number, y: number, k = 10) => [k, n(x), k + 10, n(y), k + 20, '0.0']

  g(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$DWGCODEPAGE', 3, 'ANSI_1252')
  const total = caixaFormas([...desenho, ...legenda])
  if (total) g(9, '$EXTMIN', ...xy(total.x1, total.y1), 9, '$EXTMAX', ...xy(total.x2, total.y2))
  g(0, 'ENDSEC', 0, 'SECTION', 2, 'TABLES')
  g(0, 'TABLE', 2, 'LTYPE', 70, 1, 0, 'LTYPE', 2, 'CONTINUOUS', 70, 0, 3, 'Solid line', 72, 65, 73, 0, 40, '0.0', 0, 'ENDTAB')
  const layers: [string, number][] = [['0', 7], ['LEGENDA', 7], ...plano.layers.flatMap((l): [string, number][] => [[l.nome, l.aci], [`${l.nome}_TRAMAS`, 8]])]
  g(0, 'TABLE', 2, 'LAYER', 70, layers.length)
  for (const [nome, cor] of layers) g(0, 'LAYER', 2, nome, 70, 0, 62, cor, 6, 'CONTINUOUS')
  g(0, 'ENDTAB', 0, 'TABLE', 2, 'STYLE', 70, 1, 0, 'STYLE', 2, 'STANDARD', 70, 0, 40, '0.0', 41, '1.0', 50, '0.0', 71, 0, 42, '2.5', 3, 'arial.ttf', 4, '', 0, 'ENDTAB', 0, 'ENDSEC')
  g(0, 'SECTION', 2, 'ENTITIES')

  const entidade = (f: Forma) => {
    const layer = f.layer === null ? 'LEGENDA' : plano.de(f)
    const trama = f.layer === null ? layer : `${layer}_TRAMAS`
    switch (f.t) {
      case 'area': return
      case 'tracos': for (const [a, b, x, y] of f.segmentos) g(0, 'LINE', 8, f.trama ? trama : layer, ...xy(a, b), ...xy(x, y, 11)); return
      case 'polilinha':
        g(0, 'POLYLINE', 8, layer, 66, 1, ...xy(0, 0), 70, f.fechada ? 1 : 0)
        for (const p of f.pontos) g(0, 'VERTEX', 8, layer, ...xy(p.x, p.y))
        g(0, 'SEQEND', 8, layer); return
      case 'circulo': g(0, 'CIRCLE', 8, layer, ...xy(f.centro.x, f.centro.y), 40, n(f.raio)); return
      case 'pontos': for (const p of f.pontos) g(0, 'CIRCLE', 8, trama, ...xy(p.x, p.y), 40, n(p.raio)); return
      case 'texto':
        g(0, 'TEXT', 8, layer, ...xy(f.x, f.y), 40, n(f.tamanho * MAIUSCULA), 1, f.texto.normalize('NFC').replace(/[\u0000-\u001f]/g, ' '), 7, 'STANDARD')
        if (f.ancora === 'meio') g(72, 1, ...xy(f.x, f.y, 11))
    }
  }
  ;[...desenho, ...legenda].forEach(entidade)
  g(0, 'ENDSEC', 0, 'EOF')

  const bytes: number[] = []
  for (const ch of saida.join('\r\n') + '\r\n') {
    if (ch === '\r' || ch === '\n') { bytes.push(ch.charCodeAt(0)); continue }
    const c1252 = codigo1252(ch)
    if (c1252 !== null) bytes.push(c1252)
    else for (let i = 0; i < ch.length; i++) for (const x of `\\U+${ch.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0')}`) bytes.push(x.charCodeAt(0))
  }
  return new Uint8Array(bytes)
}
