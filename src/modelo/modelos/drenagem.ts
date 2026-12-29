// Drenagem junto à sapata, comum aos modelos com parede enterrada. A ordem das camadas segue a solução 3.1.2 da Imperalum
// («Muros de suporte e caves, com isolamento térmico»): membrana, isolamento, lâmina drenante e tubo em brita envolvida em geotêxtil.
import type { Objeto } from '../tipos'
import { area, circulo, etiqueta, ret } from './pecasModelo'

/** Diâmetro do tubo (gama da Imperalum: 80 a 200 mm) e medidas de desenho do leito: largura, altura acima da sapata e brita por baixo do tubo. Em mm. */
const TUBO = 100, PAREDE_TUBO = 5, LARGURA = 250, SOBE = 150, LEITO = 50, MANTA = 3, MEMBRANA = 4

/** `f` e `e` são as faces da lâmina drenante; `s1` é a face da sapata, `S` o topo e `base` o fundo. A parede começa em x = 0. */
export function drenagem({ f, e, s1, S, base, fundo, solo }: { f: number; e: number; s1: number; S: number; base: number; fundo: number; solo: number }) {
  const m = s1 - MEMBRANA, pe = S + MEMBRANA, g = Math.min(m, f) - LARGURA, topo = S + SOBE, X = g - 150
  const cx = Math.round((g + m) / 2), cy = base + MANTA + LEITO + TUBO / 2
  const pecas: Objeto[] = [
    // Uma só peça, para não se ver a junta entre bocados de terreno
    area('terreno', [[X, fundo], [s1, fundo], [s1, base], [g, base], [g, topo], [f, topo], [f, solo], [X, solo]]),
    // A membrana desce a parede, dobra sobre a sapata e desce pela face dela
    area('membrana-betuminosa', [[-MEMBRANA, 0], [0, 0], [0, S], [s1, S], [s1, base], [m, base], [m, pe], [-MEMBRANA, pe]]),
    ret('xps', e, pe, -MEMBRANA, 0), ret('membrana-drenante', f, pe, e, solo),
    area('brita', [[g + MANTA, base + MANTA], [m, base + MANTA], [m, pe], [f, pe], [f, topo - MANTA], [g + MANTA, topo - MANTA]]),
    area('geotextil', [[g, base], [m, base], [m, base + MANTA], [g + MANTA, base + MANTA], [g + MANTA, topo - MANTA], [f, topo - MANTA], [f, topo], [g, topo]]),
    { ...circulo(cx, cy, TUBO / 2), materialId: 'tubo-dreno' } as Objeto, circulo(cx, cy, TUBO / 2 - PAREDE_TUBO),
  ]
  const etiquetas = [
    etiqueta(cx, cy, g - 75, cy), etiqueta(g + 90, S - 60, g - 75, S - 60), etiqueta(g + MANTA / 2, S + 50, g - 75, S + 50), etiqueta(X + 60, solo - 180, X + 60, solo - 80),
  ]
  return { pecas, etiquetas, X }
}
