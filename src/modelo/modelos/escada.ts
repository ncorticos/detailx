// Modelos: escada interior de betão armado forrada a pedra, no arranque e na chegada. x = 0 na face do primeiro espelho (arranque) ou do último (chegada), y = 0 no topo da laje.
import type { Textos } from '../../textos/pt'
import type { Objeto } from '../tipos'
import { area as poligono, chamada, cotasH, cotasV, etiqueta, laje, montar, ret, rotura as quebra, texto } from './pecasModelo'

type T = Textos['modelos']
type P = [x: number, y: number]
export interface MedidasEscada { espelho: number; cobertor: number; garganta: number; laje: number; betonilha: number; /** Quanto o pé do espelho fica para dentro do focinho. Em cima o espelho encontra-o, sem saliência. */ recuo: number }
/** Pedra do cobertor e do espelho, cola e raio do focinho (o DL 163/2006 pede 5 a 10 mm). */
const PEDRA = 30, FRENTE = 20, COLA = 5, RAIO = 8, FACE = FRENTE + COLA, FUNDO = PEDRA + COLA, REBOCO = 15, JUNTA = 8
/** Os pontos da inclinação ficam ao meio milímetro, para o desenho se partilhar e refazer sem diferenças. */
const meio = (v: number) => Math.round(v * 2) / 2, pontos = (l: P[]) => l.map(([x, y]): P => [meio(x), meio(y)])
export const area = (m: string, l: P[]) => poligono(m, pontos(l))
export const rotura = (...l: [P, P]) => quebra(...(pontos(l) as [P, P]))
export const pavimento = (betonilha: number): [string, number][] => [['pedra-natural', 20], ['cimento-cola', 5], ['betonilha', betonilha], ['banda-resiliente', 5]]
/** Arco do focinho, com a face em `x` e o topo em `y`. */
export const focinho = (x: number, y: number) => [90, 67.5, 45, 22.5, 0].map((g): P => [x + RAIO - RAIO * Math.sin((g * Math.PI) / 180), y - RAIO + RAIO * Math.cos((g * Math.PI) / 180)])

/** Degraus numerados a partir de 0. `x0` é a face do espelho 0 e `base` o piso de onde ele sai. */
function lanco({ espelho: E, cobertor: C, garganta, recuo }: MedidasEscada, x0: number, base: number) {
  // F: face do betão no pé do espelho, medida a partir do focinho. Em cima fica a FACE dele
  const F = recuo + FACE
  const h = Math.hypot(1, E / C), topo = (j: number) => base + (j + 1) * E, face = (j: number) => x0 + j * C
  // A garganta mede-se na perpendicular, do canto de dentro dos degraus à face de baixo
  const y = (x: number, desce: number) => base - FUNDO + ((x - x0 - F) * E) / C - desce * h, x = (v: number, desce: number) => x0 + F + ((v - base + FUNDO + desce * h) * C) / E
  /** Pedra e cola de um degrau; `de` só no que a rotura corta, sem espelho nem focinho. */
  const degrau = (j: number, ate = face(j + 1) + F, de?: number): Objeto[] => {
    const a = face(j), t = topo(j), i = de ?? a
    const canto: P[] = de === undefined ? focinho(a, t) : [[i, t]]
    return [area('pedra-natural', [[i, t - PEDRA], ...canto, [ate, t], [ate, t - PEDRA]]), ret('cimento-cola', de ?? a + FACE, t - FUNDO, ate, t - PEDRA),
      ...(de === undefined ? [ret('faixa-antiderrapante', a + 10, t - 3, a + 50, t)] : [])]
  }
  /** Pedra e cola do espelho, inclinadas: recuam em baixo e encontram o focinho em cima. */
  const espelho = (j: number, folga = 0) => {
    const a = face(j), b = topo(j - 1) + folga, c = topo(j) - FUNDO, t = topo(j) - PEDRA
    return [area('pedra-natural', [[a + recuo, b], [a, t], [a + FRENTE, t], [a + FRENTE, c], [a + F - COLA, b]]), area('cimento-cola', [[a + F - COLA, b], [a + FRENTE, c], [a + FRENTE, t], [a + FACE, t], [a + FACE, c], [a + F, b]])]
  }
  /** Contorno do betão por cima, do espelho `j1` ao `j2`. O primeiro espelho do arranque assenta numa junta de 5 mm. */
  const dentes = (j1: number, j2: number) => Array.from({ length: j2 - j1 + 1 }, (_, k): P[] => {
    const j = j1 + k, arranque = j === 0 && x0 === 0
    return [[face(j) + F, arranque ? 0 : topo(j - 1) - FUNDO], [face(j) + F, topo(j - 1) + (arranque ? 5 : 0)], [face(j) + FACE, topo(j) - FUNDO]]
  }).flat()
  /** Traço na perpendicular, que diz onde se mede a garganta. */
  const medir = (j: number): [P, P] => { const px = face(j) + F, py = topo(j - 1) - FUNDO; return [[px, py], [px + (garganta * E) / C / h, py - garganta / h]] }
  return { F, y, x, topo, face, degrau, espelho, dentes, medir }
}
/** Medida na perpendicular à inclinação: a chamada atravessa a peça e segue na horizontal até `ate`, onde começa o texto. */
export const cotaInclinada = (nome: string, g: number, [[ax, ay], [bx, by]]: [P, P], ate: number): Objeto[] => {
  const k = 45 / g, x = meio(bx + (bx - ax) * k), y = meio(by + (by - ay) * k)
  return [chamada([meio(ax), meio(ay)], [x, y], [ate, y]), texto(nome.replace('{n}', String(g)), ate + 15, y - 10)]
}

export function modeloEscadaArranque(v: MedidasEscada, t: T) {
  const { espelho: E, cobertor: C, garganta: g, laje: l } = v, piso = v.betonilha + 30, e = lanco(v, 0, piso), X = -330, R = Math.round(2.6 * C), G = g + REBOCO, { F } = e
  /** Costas do pé da escada: a prumo, da laje ao topo do pavimento, onde encontram a face de baixo. */
  const costas = meio(e.x(piso, g))
  return montar(t.lista.escadaArranque.nome, 10, [
    area('betao-armado', [[X, -l], [X, 0], ...e.dentes(0, 2), [R, e.topo(2) - FUNDO], [R, e.y(R, g)], [costas, piso], [costas, 0], [R, 0], [R, -l]]),
    ret('reboco', X, -l - REBOCO, R, -l), area('reboco', [[costas, piso], [R, e.y(R, g)], [R, e.y(R, G)], [e.x(piso, G), piso]]),
    laje('Pavimento', X, F - JUNTA, piso, pavimento(v.betonilha)), ret('banda-resiliente', F - JUNTA, 0, F, piso), ret('silicone', v.recuo, piso, F, piso + 5),
    laje('Pavimento por baixo', costas + JUNTA, R, piso, pavimento(v.betonilha)), ret('banda-resiliente', costas, 0, costas + JUNTA, piso),
    ...e.espelho(0, 5), ...e.espelho(1), ...e.espelho(2), ...e.degrau(0), ...e.degrau(1), ...e.degrau(2, R),
    ...cotaInclinada(t.textos.garganta, g, e.medir(2), R + 40), rotura([X, -l - REBOCO], [X, piso]), rotura([R, -l - REBOCO], [R, piso]), rotura([R, e.y(R, G)], [R, e.topo(2)]),
    ...cotasV(-170, -8, [piso, piso + E, piso + 2 * E]), ...cotasH(e.topo(2) + 60, e.topo(2) + 5, [C, 2 * C]), ...cotasV(X - 75, X, [-l, 0]), ...cotasV(X - 75, X, [5, piso - 25]),
    etiqueta(C * 0.6, e.topo(0) - 15, C * 0.6, e.topo(2) + 60), etiqueta(30, e.topo(0) - 1.5, 30, e.topo(2) + 60), etiqueta(C * 0.35, e.topo(0) - PEDRA - 2.5, C * 0.35, e.topo(2) + 60), etiqueta(v.recuo + 12, piso + 2.5, -75, piso + 70),
    etiqueta(-300, 2.5, -300, piso + 70), etiqueta(-245, piso / 2, -245, piso + 70), etiqueta(230, -l - 7, 230, -l - 90), etiqueta(150, -l / 2, 150, -l - 90),
  ])
}

export function modeloEscadaChegada(v: MedidasEscada, t: T) {
  const { espelho: E, cobertor: C, garganta: g, laje: l } = v, piso = v.betonilha + 30, e = lanco(v, -2 * C, piso - 3 * E), X = -Math.round(1.6 * C), R = C + 260, G = g + REBOCO
  return montar(t.lista.escadaChegada.nome, 10, [
    // O betão sobe até ao último degrau; o pavimento flutuante começa depois dele
    area('betao-armado', [[X, e.y(X, g)], [X, e.topo(0) - FUNDO], ...e.dentes(1, 2), [C, piso - FUNDO], [C, 0], [R, 0], [R, -l], [e.x(-l, g), -l]]),
    area('reboco', [[X, e.y(X, G)], [X, e.y(X, g)], [e.x(-l, g), -l], [R, -l], [R, -l - REBOCO], [e.x(-l - REBOCO, G), -l - REBOCO]]),
    laje('Pavimento', C + JUNTA, R, piso, pavimento(v.betonilha)), ret('banda-resiliente', C, 0, C + JUNTA, piso - 20), ret('silicone', C, piso - 20, C + JUNTA, piso),
    ...e.espelho(1), ...e.espelho(2), ...e.degrau(0, -C + e.F, X), ...e.degrau(1), ...e.degrau(2, C),
    ...cotaInclinada(t.textos.garganta, g, e.medir(1), 60), rotura([X, e.y(X, G)], [X, e.topo(0)]), rotura([R, -l - REBOCO], [R, piso]),
    ...cotasV(X - 75, X, [e.topo(0), e.topo(1), piso]), ...cotasH(piso + 60, piso + 5, [-C, 0, C]), ...cotasV(R + 75, R, [-l, 0]), ...cotasV(R + 75, R, [5, piso - 25]),
    etiqueta(-C * 0.35, e.topo(1) - 15, -C * 0.35, piso + 170), etiqueta(30, piso - 1.5, 30, piso + 170), etiqueta(-C * 0.7, e.topo(1) - PEDRA - 2.5, -C * 0.7, piso + 170), etiqueta(C + 4, piso - 10, C + 35, piso + 170),
    etiqueta(C + 90, 2.5, C + 90, piso + 170), etiqueta(C + 160, piso / 2, C + 160, piso + 170), etiqueta(R - 60, -l / 2, R - 60, -l - 90), etiqueta(R - 130, -l - 7, R - 130, -l - 90),
  ])
}
