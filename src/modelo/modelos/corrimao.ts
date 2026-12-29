// Modelos: corrimão de escada, no suporte à parede e ao longo de um lanço. As medidas legais são as do DL 163/2006, secções 2.4.9 e 4.11.
import type { Textos } from '../../textos/pt'
import type { Objeto } from '../tipos'
import { area, chamada, circulo, cotasH, cotasV, etiqueta, laje, montar, parede, ret, rotura, texto } from './pecasModelo'

type T = Textos['modelos']
type P = [x: number, y: number]
export const meio = (v: number) => Math.round(v * 2) / 2
/** Folga entre o corrimão e o braço, para a mão deslizar sem encontrar o suporte (mínimo 35 mm). */
export const DESCIDA = 70

/** Corrimão redondo de madeira e o braço que o agarra por baixo, a partir da face `x0`. */
export const corrimaoCortado = (x0: number, cx: number, cy: number, r: number): Objeto[] => {
  const base = cy - r - 4, braco = cy - r - DESCIDA, y = braco - 6
  return [
    area('aco-inox', [[x0, y - 6], [cx + 6, y - 6], [cx + 6, base], [cx + 12, base], [cx + 12, base + 6], [cx - 12, base + 6], [cx - 12, base], [cx - 6, base], [cx - 6, braco], [x0, braco]]),
    { ...circulo(cx, cy, r), materialId: 'madeira' } as Objeto, ret('aco-inox', cx - 2, cy - r, cx + 2, cy - r + 20),
  ]
}

/** Corte pelo suporte. x = 0 na face acabada da parede, y = 0 no eixo do corrimão. */
export function modeloCorrimaoParede(v: { diametro: number; afastamento: number; alvenaria: number }, t: T) {
  const r = v.diametro / 2, cx = v.afastamento + r, braco = -r - DESCIDA, y = braco - 6, W = -v.alvenaria - 30, B = y - 150, C = r + 130, D = cx + r
  const parafuso = (py: number) => [ret('aco-inox', -80, py - 4, 6, py + 4), ret('aco-inox', 6, py - 6, 11, py + 6)]
  return montar(t.lista.corrimaoParede.nome, 5, [
    parede('Parede', W, B, C, [['reboco', 15], ['tijolo', v.alvenaria], ['reboco', 15]]),
    ...parafuso(y + 19), ...parafuso(y - 19), ret('aco-inox', 0, y - 30, 6, y + 30),
    ...corrimaoCortado(6, cx, 0, r),
    rotura([W, B], [0, B]), rotura([W, C], [0, C]),
    ...cotasH(r + 50, r + 5, [0, v.afastamento, D]), ...cotasV(D + 50, D + 5, [braco, -r]), ...cotasH(B - 60, B, [W + 15, -15]),
    texto(t.textos.escada, D + 90, B + 30),
    etiqueta(cx + r / 2, r / 4, D + 110, r + 40), etiqueta(cx, y, cx + 50, y - 80), etiqueta(-7, B + 40, 70, B + 40), etiqueta(W + 15 + v.alvenaria / 2, y - 70, W - 60, y - 70),
  ])
}

export interface MedidasLanco { espelho: number; cobertor: number; alturaCorrimao: number; diametro: number; betonilha: number }
const N = 5
/** Corrimão em alçado, num lanço de cinco espelhos. x = 0 na face do primeiro espelho, y = 0 no pavimento de baixo. */
export function corrimaoDoLanco({ espelho: E, cobertor: C, alturaCorrimao: H, diametro: d }: MedidasLanco) {
  const MAIS = 300, h = Math.hypot(1, E / C), U = (N - 1) * C, Z = N * E, F = U + MAIS
  /** Bordo de cima do corrimão, medido na vertical a partir da linha dos focinhos, e o bordo de baixo. */
  const cima = (x: number) => meio(Math.min(E + (x * E) / C, Z) + H), dobra = meio(U - ((d * h - d) * C) / E), fundo = (x: number) => (x >= dobra ? Z + H - d : meio(E + (x * E) / C + H - d * h))
  const suporte = (x: number) => { const y = fundo(x) - DESCIDA; return [ret('aco-inox', x - 6, y, x + 6, fundo(x)), ret('aco-inox', x - 30, y - 36, x + 30, y + 24)] }
  // Segue a inclinação até um cobertor para lá do primeiro degrau; em cima, fica paralelo ao piso
  const corrimao = area('madeira', [[-C, fundo(-C)], [dobra, Z + H - d], [F, Z + H - d], [F, Z + H], [U, Z + H], [-C, cima(-C)]])
  return { U, Z, F, cima, fundo, suporte, corrimao }
}

/** O mesmo lanço em betão, em corte, entre `X` e `R`. */
export function lancoComCorrimao(v: MedidasLanco, X: number, depois: number) {
  const { espelho: E, cobertor: C, betonilha: b } = v, LAJE = 200, GARGANTA = 150, FRENTE = 25, PISO = 35, c = corrimaoDoLanco(v), { U, Z } = c
  const h = Math.hypot(1, E / C), R = U + depois, baixo = -b - 20, alto = Z - b - 20
  /** Onde a face de baixo da escada passa em `y`. */
  const sob = (y: number) => meio(FRENTE + ((y + PISO + GARGANTA * h) * C) / E)
  const dentes = Array.from({ length: N - 1 }, (_, j): P[] => [[FRENTE + j * C, (j + 1) * E - PISO], [FRENTE + (j + 1) * C, (j + 1) * E - PISO]]).flat()
  const escada = [
    area('betao-armado', [[X, baixo - LAJE], [X, baixo], [FRENTE, baixo], ...dentes, [FRENTE + U, alto], [R, alto], [R, alto - LAJE], [sob(alto - LAJE), alto - LAJE], [sob(baixo), baixo], [sob(baixo), baixo - LAJE]]),
    laje('Pavimento', X, FRENTE, 0, [['pedra-natural', 20], ['betonilha', b]]), laje('Patamar', U + FRENTE, R, Z, [['pedra-natural', 20], ['betonilha', b]]),
    ...Array.from({ length: N - 1 }, (_, j) => [ret('pedra-natural', j * C, j * E, j * C + FRENTE, (j + 1) * E - PISO), ret('pedra-natural', j * C, (j + 1) * E - PISO, (j + 1) * C + FRENTE, (j + 1) * E)]).flat(),
    ret('pedra-natural', U, Z - E, U + FRENTE, Z),
  ]
  const roturas = [rotura([X, baixo - LAJE], [X, 0]), rotura([sob(baixo), baixo - LAJE], [sob(baixo), baixo])]
  return { ...c, R, alto: alto - LAJE, escada, roturas }
}

export function modeloCorrimaoEscada(v: MedidasLanco, t: T) {
  const { espelho: E, cobertor: C, alturaCorrimao: H, diametro: d, betonilha: b } = v, X = -C - 330, l = lancoComCorrimao(v, X, 720), { U, Z, F, R, cima, fundo, suporte } = l
  const s1 = meio(-C / 2), k = 2 * E + 60, q = E + 130
  return montar(t.lista.corrimaoEscada.nome, 20, [
    ...l.escada, ...suporte(s1), ...suporte(meio(C * 2.4)), ...suporte(U + 150), l.corrimao, ...l.roturas, rotura([R, l.alto], [R, Z]),
    ...cotasV(-140, -15, [0, E]), ...cotasH(k + E, k + E - 50, [C, 2 * C]), ...cotasV(3 * C, 3 * C, [4 * E, cima(3 * C)]),
    ...cotasH(q, q - 40, [-C, 0]), chamada([-C, q + 20], [-C, fundo(-C) - 30]), chamada([0, E + 15], [0, q - 40]), ...cotasH(Z + H + 120, Z + H + 15, [U, F]),
    etiqueta(C / 2, cima(C / 2) - d / 2, C / 2, cima(C / 2) + 300), etiqueta(s1, fundo(s1) - DESCIDA - 6, X + 60, fundo(s1) - DESCIDA - 6),
    etiqueta(R - 90, Z - 10, R - 90, Z + 200), etiqueta(R - 270, Z - 20 - b / 2, R - 270, Z + 200), etiqueta(3 * C, 2.6 * E, 3 * C, -60),
  ])
}
