// Peças da guarda de vidro das escadas: painéis em alçado e corte do vidro com as fixações por pontos. Servem as escadas de betão, de madeira e de aço.
import type { Objeto } from '../tipos'
import { corrimaoCortado, meio, type MedidasLanco } from './corrimao'
import { ALTURA_DEGRAUS, ALTURA_PATAMAR, corrimaoEAlturas } from './guardaEscada'
import { area, cotasV, etiqueta, ret, traco } from './pecasModelo'

type P = [x: number, y: number]
/** Altura do perfil que remata o vidro em cima, junta entre painéis e anilha de borracha. */
const REMATE = 25, FOLGA = 10, ANILHA = 3

/** Três painéis, com juntas verticais. `pe(x1, x2)` é o bordo de baixo que se vê entre `x1` e `x2`. */
export function vidroEmAlcado(v: MedidasLanco, R: number, pe: (x1: number, x2: number) => P[]): Objeto[] {
  const { espelho: E, cobertor: C } = v, Z = 5 * E, topo = Z + ALTURA_PATAMAR, a = meio(C / 6), m = meio((11.5 * C) / 3), j = FOLGA / 2
  const h = Math.hypot(1, E / C), cima = (x: number) => meio(E + (x * E) / C + ALTURA_DEGRAUS), baixo = (x: number) => meio(E + (x * E) / C + ALTURA_DEGRAUS - REMATE * h)
  const painel = (x1: number, x2: number, plano = false) => area('vidro', [...pe(x1, x2).map(([x, y]): P => [meio(x), meio(y)]), [x2, plano ? topo - REMATE : baixo(x2)], [x1, plano ? topo - REMATE : baixo(x1)]])
  return [
    painel(a, 2 * C - j), painel(2 * C + j, m - j), painel(m + j, R, true),
    area('aco-inox', [[a, baixo(a)], [m - j, baixo(m - j)], [m - j, cima(m - j)], [a, cima(a)]]), ret('aco-inox', m + j, topo - REMATE, R, topo),
    ...corrimaoEAlturas(v, R, [meio(0.6 * C), meio(1.6 * C), meio(2.4 * C), meio(3.4 * C), 4 * C + 150]), etiqueta(2.8 * C, cima(2.8 * C) - 75, 2.8 * C - 190, cima(2.8 * C) + 230),
  ]
}

/** Corte pelos pontos de fixação `ys`. `dentro` é a face do vidro do lado da escada, `F` a linha dos focinhos ou o piso, `pe` o fundo do vidro e `ate` onde acaba o parafuso. */
export function vidroCortado(vidro: number, dentro: number, F: number, pe: number, cx: number, cy: number, r: number, ys: number[], ate: number, altura = ALTURA_DEGRAUS): Objeto[] {
  const fora = dentro - vidro, topo = F + altura, c = (fora + dentro) / 2, yb = cy - r - 76
  const furo = (y: number) => ret('epdm', fora, y - 9, dentro, y + 9)
  /** Manga de borracha no furo, disco e anilha por fora, casquilho entre o vidro e a escada, e o parafuso que os atravessa. */
  const ponto = (y: number) => [
    furo(y), ret('epdm', fora - ANILHA, y - 25, fora, y + 25), ret('aco-inox', fora - ANILHA - 8, y - 20, fora - ANILHA, y + 20), ret('epdm', dentro, y - 25, dentro + ANILHA, y + 25),
    ret('aco-inox', dentro + ANILHA, y - 20, 0, y + 20), ret('aco-inox', fora - ANILHA, y - 6, ate, y + 6),
  ]
  return [
    ret('vidro', fora, pe, dentro, topo - 4), traco([c, pe], [c, topo - 4]),
    area('aco-inox', [[fora - 3, topo - REMATE], [fora - 3, topo], [dentro + 3, topo], [dentro + 3, topo - REMATE], [dentro, topo - REMATE], [dentro, topo - 4], [fora, topo - 4], [fora, topo - REMATE]]),
    ...ys.flatMap(ponto),
    furo(yb), ret('epdm', fora - ANILHA, yb - 20, fora, yb + 20), ret('aco-inox', fora - ANILHA - 6, yb - 20, fora - ANILHA, yb + 20), ret('epdm', dentro, yb - 20, dentro + ANILHA, yb + 20), ret('aco-inox', dentro + ANILHA, yb - 20, dentro + ANILHA + 6, yb + 20),
    ret('aco-inox', fora - ANILHA, yb - 6, dentro, yb + 6), ...corrimaoCortado(dentro, cx, cy, r),
    ...cotasV(-250, fora - 20, [F, topo]), etiqueta(c - 3, 300, -160, 300), etiqueta(cx + 8, cy + 8, cx + 80, cy + 75), etiqueta(cx, yb, cx + 50, yb - 130), etiqueta(fora - 1.5, ys[0] + 23, -160, ys[0] + 60),
  ]
}
