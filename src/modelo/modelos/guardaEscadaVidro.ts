// Peças da guarda de vidro das escadas: painéis em alçado e corte do vidro com as fixações por pontos. Servem as escadas de betão, de madeira e de aço.
import type { Objeto } from '../tipos'
import { corrimaoCortado, meio, type MedidasLanco } from './corrimao'
import { ALTURA_DEGRAUS, corrimaoEAlturas, remateContinuo } from './guardaEscada'
import { area, cotasV, etiqueta, ret, traco } from './pecasModelo'

type P = [x: number, y: number]
/** Altura do perfil que remata o vidro em cima, junta entre painéis e anilha de borracha. */
const REMATE = 25, FOLGA = 10, ANILHA = 3
/** Meio disco e meia borracha. Discos de 50 mm e, em quem chama, furos com o eixo a 80 mm ou mais do bordo do vidro e uns dos outros: BS 6180:2011, por fonte indireta (docs/normas.md). */
const DISCO = 25, BORRACHA = 28

/** Três painéis, com juntas verticais, a última onde o remate dobra. `pe(x1, x2)` é o bordo de baixo que se vê entre `x1` e `x2`. */
export function vidroEmAlcado(v: MedidasLanco, R: number, pe: (x1: number, x2: number) => P[]): Objeto[] {
  const C = v.cobertor, a = meio(C / 6), j = FOLGA / 2, { D, cima, baixo, remate } = remateContinuo(v, REMATE)
  const painel = (x1: number, x2: number) => area('vidro', [...pe(x1, x2).map(([x, y]): P => [meio(x), meio(y)]), [x2, baixo(x2)], [x1, baixo(x1)]])
  return [
    painel(a, 2 * C - j), painel(2 * C + j, D - j), painel(D + j, R),
    remate('aco-inox', a, R),
    ...corrimaoEAlturas(v, R, [meio(0.6 * C), meio(1.6 * C), meio(2.4 * C), meio(3.4 * C), 4 * C + 250]), etiqueta(2.8 * C, cima(2.8 * C) - 75, 2.8 * C - 190, cima(2.8 * C) + 230),
  ]
}

/** Corte pelos pontos de fixação `ys`. `dentro` é a face do vidro do lado da escada, `F` a linha dos focinhos ou o piso, `pe` o fundo do vidro e `ate` onde acaba o parafuso. */
export function vidroCortado(vidro: number, dentro: number, F: number, pe: number, cx: number, cy: number, r: number, ys: number[], ate: number, altura = ALTURA_DEGRAUS): Objeto[] {
  const fora = dentro - vidro, topo = F + altura, c = (fora + dentro) / 2, yb = cy - r - 76
  const furo = (y: number) => ret('epdm', fora, y - 9, dentro, y + 9)
  /** Manga de borracha no furo, disco e anilha por fora, casquilho entre o vidro e a escada, e o parafuso que os atravessa. */
  const ponto = (y: number) => [
    furo(y), ret('epdm', fora - ANILHA, y - BORRACHA, fora, y + BORRACHA), ret('aco-inox', fora - ANILHA - 8, y - DISCO, fora - ANILHA, y + DISCO), ret('epdm', dentro, y - BORRACHA, dentro + ANILHA, y + BORRACHA),
    ret('aco-inox', dentro + ANILHA, y - DISCO, 0, y + DISCO), ret('aco-inox', fora - ANILHA, y - 6, ate, y + 6),
  ]
  return [
    ret('vidro', fora, pe, dentro, topo - 4), traco([c, pe], [c, topo - 4]),
    area('aco-inox', [[fora - 3, topo - REMATE], [fora - 3, topo], [dentro + 3, topo], [dentro + 3, topo - REMATE], [dentro, topo - REMATE], [dentro, topo - 4], [fora, topo - 4], [fora, topo - REMATE]]),
    ...ys.flatMap(ponto),
    furo(yb), ret('epdm', fora - ANILHA, yb - BORRACHA, fora, yb + BORRACHA), ret('aco-inox', fora - ANILHA - 6, yb - DISCO, fora - ANILHA, yb + DISCO), ret('epdm', dentro, yb - BORRACHA, dentro + ANILHA, yb + BORRACHA), ret('aco-inox', dentro + ANILHA, yb - DISCO, dentro + ANILHA + 6, yb + DISCO),
    ret('aco-inox', fora - ANILHA, yb - 6, dentro, yb + 6), ...corrimaoCortado(dentro, cx, cy, r),
    ...cotasV(-250, fora - 20, [F, topo]), etiqueta(c - 3, 300, -160, 300), etiqueta(cx + 8, cy + 8, cx + 80, cy + 75), etiqueta(cx, yb, cx + 50, yb - 130), etiqueta(fora - 1.5, ys[0] + 26.5, -160, ys[0] + 60),
  ]
}
