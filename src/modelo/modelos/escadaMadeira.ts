// Modelos: escada interior de madeira, com degraus entre duas pernas, no arranque e na chegada. Mesmos eixos de `escada.ts`: x = 0 na face do primeiro espelho (arranque) ou do último (chegada), y = 0 no topo da laje.
import type { Textos } from '../../textos/pt'
import type { Objeto } from '../tipos'
import { area, cotaInclinada, focinho, pavimento, rotura } from './escada'
import { cotasH, cotasV, etiqueta, laje, montar, ret } from './pecasModelo'

type T = Textos['modelos']
type P = [x: number, y: number]
export interface MedidasMadeira { espelho: number; cobertor: number; prancha: number; perna: number; laje: number; betonilha: number }
/** Tábua do espelho, quanto a perna passa acima dos focinhos, e reboco do teto. */
export const TABUA = 20, ACIMA = 40
const REBOCO = 15, JUNTA = 8

/** Bordos de uma perna com `D` de altura, que passa `acima` dos focinhos. `x0` é a face do espelho 0 e `base` o piso de onde ele sai. */
export function inclinacao(E: number, C: number, D: number, acima: number, x0: number, base: number) {
  const h = Math.hypot(1, E / C), topo = (j: number) => base + (j + 1) * E, face = (j: number) => x0 + j * C
  const cima = (x: number) => base + E + ((x - x0) * E) / C + acima, baixo = (x: number) => cima(x) - D * h, emBaixo = (y: number) => x0 + ((y + D * h - base - E - acima) * C) / E
  /** Traço na perpendicular à perna, a partir do bordo de cima em `x`. */
  const medir = (x: number): [P, P] => [[x, cima(x)], [x + (D * E) / C / h, cima(x) - D / h]]
  return { topo, face, cima, baixo, emBaixo, medir }
}

/** Degraus numerados a partir de 0. `x0` é a face do espelho 0 e `base` o piso de onde ele sai. */
export function lanco({ espelho: E, cobertor: C, prancha: T, perna: D }: MedidasMadeira, x0: number, base: number) {
  const i = inclinacao(E, C, D, ACIMA, x0, base), { topo, face } = i
  const prancha = (j: number, ate = face(j + 1) + TABUA): Objeto[] => [area('madeira', [[face(j), topo(j) - T], ...focinho(face(j), topo(j)), [ate, topo(j)], [ate, topo(j) - T]]), ret('faixa-antiderrapante', face(j) + 10, topo(j) - 3, face(j) + 50, topo(j))]
  const espelho = (j: number, folga = 0) => ret('madeira', face(j), topo(j - 1) + folga, face(j) + TABUA, topo(j) - T)
  return { ...i, prancha, espelho }
}

export function modeloMadeiraArranque(v: MedidasMadeira, t: T) {
  const { cobertor: C, laje: l } = v, piso = v.betonilha + 30, e = lanco(v, 0, piso), X = -420, R = Math.round(2.6 * C), FORA = -30, TRAVE = 100, alto = e.topo(0) - v.prancha
  return montar(t.lista.escadaMadeiraArranque.nome, 10, [
    laje('Laje', X, R, 0, [['betao-armado', l], ['reboco', REBOCO]]),
    area('madeira-lamelada', [[FORA, piso], [FORA, e.cima(FORA)], [R, e.cima(R)], [R, e.baixo(R)], [e.emBaixo(piso), piso]]),
    laje('Pavimento', X, TABUA - JUNTA, piso, pavimento(v.betonilha)), laje('Pavimento por baixo', TRAVE + JUNTA, R, piso, pavimento(v.betonilha)),
    ret('banda-resiliente', TABUA - JUNTA, 0, TABUA, piso), ret('banda-resiliente', TRAVE, 0, TRAVE + JUNTA, piso), ret('silicone', 0, piso, TABUA, piso + 5),
    // Trave que recebe o primeiro degrau e as pernas: assenta na laje, com a banda pelo meio. O rebaixo deixa entrar e apertar o chumbador antes do cobertor
    ret('banda-resiliente', TABUA, 0, TRAVE, 5), area('madeira-lamelada', [[TABUA, 5], [TABUA, alto], [43, alto], [43, alto - 70], [77, alto - 70], [77, alto], [TRAVE, alto], [TRAVE, 5]]), ret('aco-inox', 55, -100, 65, alto - 60), ret('aco-inox', 45, alto - 70, 75, alto - 60),
    e.espelho(0, 5), e.espelho(1), e.espelho(2), ...e.prancha(0), ...e.prancha(1), ...e.prancha(2, R),
    ...cotaInclinada(t.textos.perna, v.perna, e.medir(1.9 * C), R + 40), rotura([X, -l - REBOCO], [X, piso]), rotura([R, -l - REBOCO], [R, piso]), rotura([R, e.baixo(R)], [R, e.cima(R)]),
    ...cotasV(-170, FORA - 8, [piso, e.topo(0), e.topo(1)]), ...cotasH(e.topo(2) + 120, e.topo(2) + 65, [C, 2 * C]), ...cotasV(X - 75, X, [-l, 0]), ...cotasV(X - 75, X, [5, piso - 25]),
    etiqueta(C * 0.6, e.topo(0) - 15, C * 0.6, e.topo(2) + 230), etiqueta(30, e.topo(0) - 1.5, 30, e.topo(2) + 230), etiqueta(1.3 * C, e.cima(1.3 * C) - 15, 1.3 * C, e.topo(2) + 230), etiqueta(12, piso + 2.5, -75, piso + 70),
    etiqueta(X + 30, piso - 10, X + 30, piso + 70), etiqueta(X + 85, piso - 22.5, X + 85, piso + 70), etiqueta(X + 140, piso / 2, X + 140, piso + 70), etiqueta(X + 195, 2.5, X + 195, piso + 70),
    etiqueta(60, -60, 60, -l - 90), etiqueta(150, -l / 2, 150, -l - 90), etiqueta(230, -l - 7, 230, -l - 90),
  ])
}

export function modeloMadeiraChegada(v: MedidasMadeira, t: T) {
  const { espelho: E, cobertor: C, laje: l } = v, piso = v.betonilha + 30, e = lanco(v, -2 * C, piso - 3 * E), X = -Math.round(1.6 * C), TRAVE = 100, BORDO = TRAVE + 5
  // O último cobertor é igual aos outros: passa por cima da laje, e o pavimento só começa depois dele
  const FIM = C + TABUA, LONGE = FIM - TRAVE, R = 470 + LONGE
  const chumbador = (y: number) => [ret('aco-inox', 45, y - 5, BORDO + 100, y + 5), ret('aco-inox', 35, y - 15, 45, y + 15)]
  /** Rebaixo onde fica a cabeça do chumbador, tapado depois pelo espelho. */
  const rebaixo = (y: number): P[] => [[TABUA, y - 17], [45, y - 17], [45, y + 17], [TABUA, y + 17]]
  return montar(t.lista.escadaMadeiraChegada.nome, 10, [
    laje('Laje', BORDO, R, 0, [['betao-armado', l], ['reboco', REBOCO]]),
    area('madeira-lamelada', [[X, e.baixo(X)], [X, e.cima(X)], [(-ACIMA * C) / E, piso], [TABUA, piso], [TABUA, e.baixo(TABUA)]]),
    // Trave que recebe o último degrau e as pernas, presa à frente da laje
    ret('banda-resiliente', TRAVE, -l, BORDO, 5), ret('banda-resiliente', BORDO, 0, FIM, 5), ret('madeira-lamelada', TRAVE, 5, FIM, piso - v.prancha), area('madeira-lamelada', [[TABUA, -l], ...rebaixo(-l + 50), ...rebaixo(-50), [TABUA, piso - v.prancha], [TRAVE, piso - v.prancha], [TRAVE, -l]]), ...chumbador(-50), ...chumbador(-l + 50),
    laje('Pavimento', FIM + JUNTA, R, piso, pavimento(v.betonilha)), ret('banda-resiliente', FIM, 0, FIM + JUNTA, piso - 20), ret('silicone', FIM, piso - 20, FIM + JUNTA, piso),
    e.espelho(1), e.espelho(2), area('madeira', [[X, e.topo(0) - v.prancha], [X, e.topo(0)], [-C + TABUA, e.topo(0)], [-C + TABUA, e.topo(0) - v.prancha]]), ...e.prancha(1), ...e.prancha(2),
    ...cotaInclinada(t.textos.perna, v.perna, e.medir(-1.5 * C), 60), rotura([X, e.baixo(X)], [X, e.cima(X)]), rotura([R, -l - REBOCO], [R, piso]),
    ...cotasV(X - 75, X - 8, [e.topo(0), e.topo(1), piso]), ...cotasH(piso + 60, piso + 5, [-C, 0]), ...cotasV(R + 75, R, [-l, 0]), ...cotasV(R + 75, R, [5, piso - 25]),
    etiqueta(-C * 0.35, e.topo(1) - 15, -C * 0.35, piso + 170), etiqueta(30, piso - 1.5, 30, piso + 170), etiqueta(-C * 0.7, e.cima(-C * 0.7) - 15, -C * 0.7, piso + 170), etiqueta(FIM + 4, piso - 10, FIM + 4, piso + 170),
    ...[piso - 10, piso - 22.5, piso / 2, 2.5].map((y, i) => etiqueta(FIM + 65 + i * 60, y, FIM + 65 + i * 60, piso + 170)),
    etiqueta(180, -50, 180, -l - 90), etiqueta(R - 130, -l - 7, R - 130, -l - 90), etiqueta(R - 60, -l / 2, R - 60, -l - 90),
  ])
}
