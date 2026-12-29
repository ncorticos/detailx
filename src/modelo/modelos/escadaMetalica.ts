// Modelos: escada interior de aço, com chapa dobrada entre duas pernas e cobertores de madeira, no arranque e na chegada. Mesmos eixos de `escada.ts`: x = 0 na face do primeiro espelho (arranque) ou do último (chegada), y = 0 no topo da laje.
import type { Textos } from '../../textos/pt'
import type { Objeto } from '../tipos'
import { area, cotaInclinada, focinho, pavimento, rotura } from './escada'
import { inclinacao } from './escadaMadeira'
import { cotasH, cotasV, etiqueta, laje, montar, ret } from './pecasModelo'

type T = Textos['modelos']
type P = [x: number, y: number]
export interface MedidasMetalica { espelho: number; cobertor: number; chapa: number; prancha: number; perna: number; laje: number; betonilha: number }
/** Quanto a perna passa acima dos focinhos, banda entre a madeira e o aço, reboco do teto e parede do tubo. */
export const ACIMA = 30, BANDA = 5
const REBOCO = 15, JUNTA = 8, TUBO = 6

export function lanco({ espelho: E, cobertor: C, prancha: T, perna: D, chapa: s }: MedidasMetalica, x0: number, base: number) {
  const i = inclinacao(E, C, D, ACIMA, x0, base), { topo, face } = i, chapa = (j: number) => topo(j) - T - BANDA
  const cobertor = (j: number, ate = face(j + 1)): Objeto[] => [area('madeira', [[face(j), topo(j) - T], ...focinho(face(j), topo(j)), [ate, topo(j)], [ate, topo(j) - T]]), ret('banda-resiliente', face(j), chapa(j), ate, chapa(j) + BANDA), ret('faixa-antiderrapante', face(j) + 10, topo(j) - 3, face(j) + 50, topo(j))]
  /** Chapa dobrada, do espelho `a` (que começa em `pe`) ao cobertor `b` (que acaba em `ate`). */
  const dobrada = (a: number, b: number, pe: number, ate: number): Objeto => {
    const fora: P[] = [], dentro: P[] = []
    for (let j = a; j <= b; j++) { fora.push([face(j), j === a ? pe : chapa(j - 1)], [face(j), chapa(j)]); dentro.push([face(j) + s, j === a ? pe : chapa(j - 1) - s], [face(j) + s, chapa(j) - s]) }
    return area('aco', [...fora, [ate, chapa(b)], [ate, chapa(b) - s], ...dentro.reverse()])
  }
  return { ...i, chapa, cobertor, dobrada }
}

export function modeloMetalicaArranque(v: MedidasMetalica, t: T) {
  const { cobertor: C, laje: l, chapa: s } = v, piso = v.betonilha + 30, e = lanco(v, 0, piso), X = -420, R = Math.round(2.6 * C), FORA = -30, TRAVE = s + 80, alto = e.chapa(0) - s
  return montar(t.lista.escadaMetalicaArranque.nome, 10, [
    laje('Laje', X, R, 0, [['betao-armado', l], ['reboco', REBOCO]]),
    area('aco', [[FORA, piso], [FORA, e.cima(FORA)], [R, e.cima(R)], [R, e.baixo(R)], [e.emBaixo(piso), piso]]),
    laje('Pavimento', X, -JUNTA, piso, pavimento(v.betonilha)), laje('Pavimento por baixo', TRAVE + JUNTA, R, piso, pavimento(v.betonilha)),
    ret('banda-resiliente', -JUNTA, 0, 0, piso - 20), ret('silicone', -JUNTA, piso - 20, 0, piso), ret('banda-resiliente', TRAVE, 0, TRAVE + JUNTA, piso),
    // Tubo que recebe o primeiro degrau e as pernas: assenta na laje, com a banda pelo meio
    ret('banda-resiliente', 0, 0, TRAVE, 5), ret('aco', s, 5, TRAVE, 5 + TUBO), ret('aco', s, alto - TUBO, TRAVE, alto), ret('aco', s, 5 + TUBO, s + TUBO, alto - TUBO), ret('aco', TRAVE - TUBO, 5 + TUBO, TRAVE, alto - TUBO),
    ret('aco', s + 35, -100, s + 45, 32), ret('aco', s + 30, 5 + TUBO, s + 50, 5 + TUBO + 10),
    e.dobrada(0, 2, 5, R), ...e.cobertor(0), ...e.cobertor(1), ...e.cobertor(2, R),
    ...cotaInclinada(t.textos.perna, v.perna, e.medir(1.9 * C), R + 40), rotura([X, -l - REBOCO], [X, piso]), rotura([R, -l - REBOCO], [R, piso]), rotura([R, e.baixo(R)], [R, e.cima(R)]),
    ...cotasV(-170, FORA - 8, [piso, e.topo(0), e.topo(1)]), ...cotasH(e.topo(2) + 120, e.topo(2) + 65, [C, 2 * C]), ...cotasV(X - 75, X, [-l, 0]), ...cotasV(X - 75, X, [5, piso - 25]),
    etiqueta(C * 0.6, e.topo(0) - 12, C * 0.6, e.topo(2) + 230), etiqueta(30, e.topo(0) - 1.5, 30, e.topo(2) + 230), etiqueta(1.3 * C, e.cima(1.3 * C) - 12, 1.3 * C, e.topo(2) + 230), etiqueta(-4, piso - 8, -75, piso + 70),
    etiqueta(X + 30, piso - 10, X + 30, piso + 70), etiqueta(X + 85, piso - 22.5, X + 85, piso + 70), etiqueta(X + 140, piso / 2, X + 140, piso + 70), etiqueta(X + 195, 2.5, X + 195, piso + 70),
    etiqueta(150, -l / 2, 150, -l - 90), etiqueta(230, -l - 7, 230, -l - 90),
  ])
}

export function modeloMetalicaChegada(v: MedidasMetalica, t: T) {
  const { espelho: E, cobertor: C, laje: l, chapa: s } = v, piso = v.betonilha + 30, e = lanco(v, -2 * C, piso - 3 * E), X = -Math.round(1.6 * C), TOPO = 80, FRENTE = TOPO - 10, BORDO = TOPO + 5
  // O último cobertor e a chapa dele são iguais aos outros: passam por cima da laje, e o pavimento só começa depois
  const FIM = C, R = 370 + FIM, sob = e.chapa(2) - s
  const chumbador = (y: number) => [ret('aco', FRENTE - 12, y - 5, BORDO + 100, y + 5), ret('aco', FRENTE - 10, y - 10, FRENTE, y + 10)]
  return montar(t.lista.escadaMetalicaChegada.nome, 10, [
    laje('Laje', BORDO, R, 0, [['betao-armado', l], ['reboco', REBOCO]]),
    area('aco', [[X, e.baixo(X)], [X, e.cima(X)], [(-ACIMA * C) / E, piso], [FRENTE, piso], [FRENTE, e.baixo(FRENTE)]]),
    // Chapa de topo que recebe a chapa dobrada e as pernas, presa à frente da laje
    ret('banda-resiliente', TOPO, -l, BORDO, 5), ret('banda-resiliente', BORDO, 0, FIM, 5), ret('madeira-lamelada', TOPO, 5, FIM, sob), ret('aco', FRENTE, -l, TOPO, sob), ...chumbador(-50), ...chumbador(-l + 50),
    laje('Pavimento', FIM + JUNTA, R, piso, pavimento(v.betonilha)), ret('banda-resiliente', FIM, 0, FIM + JUNTA, piso - 20), ret('silicone', FIM, piso - 20, FIM + JUNTA, piso),
    area('aco', [[X, e.chapa(0)], [-C, e.chapa(0)], [-C, e.chapa(1)], [0, e.chapa(1)], [0, e.chapa(2)], [FIM, e.chapa(2)], [FIM, sob], [s, sob], [s, e.chapa(1) - s], [-C + s, e.chapa(1) - s], [-C + s, e.chapa(0) - s], [X, e.chapa(0) - s]]),
    ret('madeira', X, e.chapa(0) + BANDA, -C, e.topo(0)), ret('banda-resiliente', X, e.chapa(0), -C, e.chapa(0) + BANDA), ...e.cobertor(1), ...e.cobertor(2),
    ...cotaInclinada(t.textos.perna, v.perna, e.medir(-1.5 * C), 60), rotura([X, e.baixo(X)], [X, e.cima(X)]), rotura([R, -l - REBOCO], [R, piso]),
    ...cotasV(X - 75, X - 8, [e.topo(0), e.topo(1), piso]), ...cotasH(piso + 60, piso + 5, [-C, 0]), ...cotasV(R + 75, R, [-l, 0]), ...cotasV(R + 75, R, [5, piso - 25]),
    etiqueta(-C * 0.35, e.topo(1) - 12, -C * 0.35, piso + 170), etiqueta(30, piso - 1.5, 30, piso + 170), etiqueta(-C * 0.7, e.cima(-C * 0.7) - 12, -C * 0.7, piso + 170), etiqueta(FIM + 4, piso - 10, FIM + 4, piso + 170),
    ...[piso - 10, piso - 22.5, piso / 2, 2.5].map((y, i) => etiqueta(FIM + 65 + i * 60, y, FIM + 65 + i * 60, piso + 170)), etiqueta(FIM - 60, sob / 2, FIM - 60, -l - 90),
    etiqueta(R - 130, -l - 7, R - 130, -l - 90), etiqueta(R - 60, -l / 2, R - 60, -l - 90),
  ])
}
