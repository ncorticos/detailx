// Modelos: guarda metálica do lado aberto da escada, em alçado e em corte pela fixação. O corrimão é o de `corrimao.ts`.
import type { Textos } from '../../textos/pt'
import type { Objeto } from '../tipos'
import { corrimaoCortado, corrimaoDoLanco, lancoComCorrimao, meio, type MedidasLanco } from './corrimao'
import { area, cotasH, cotasV, etiqueta, laje, montar, ret, rotura, texto } from './pecasModelo'
import { vidroCortado, vidroEmAlcado } from './guardaEscadaVidro'

type T = Textos['modelos']
/** Altura da guarda sobre a linha dos focinhos e sobre o patamar. */
export const ALTURA_DEGRAUS = 1000, ALTURA_PATAMAR = 1100
export const TRAVESSA = 30, PRUMO = 40
const VARAO = 20

/** O que as guardas de aço e de vidro têm em comum no alçado: corrimão, suportes em `xs`, alturas e etiquetas. */
export function corrimaoEAlturas(v: MedidasLanco, R: number, xs: number[]): Objeto[] {
  const { espelho: E, cobertor: C } = v, c = corrimaoDoLanco(v), { Z } = c, topo = Z + ALTURA_PATAMAR, s = xs[0]
  return [
    ...xs.flatMap(c.suporte), c.corrimao, ...cotasV(-C - 170, -15, [0, E, E + ALTURA_DEGRAUS]), ...cotasV(R + 150, R + 15, [Z, topo]),
    etiqueta(-C / 2, c.cima(-C / 2) - v.diametro / 2, -C / 2, c.cima(-C / 2) - 330), etiqueta(s, c.fundo(s) - 75, -80, c.cima(-C / 2) - 480),
    etiqueta(R - 90, Z - 10, R - 90, Z - 460), etiqueta(R - 200, Z - 20 - v.betonilha / 2, R - 200, Z - 460),
  ]
}

/** Remate de cima com `T` de altura: segue a inclinação dos focinhos até chegar à altura do patamar, em `D`, e só aí dobra. Assim não há salto. */
export function remateContinuo({ espelho: E, cobertor: C }: MedidasLanco, T: number) {
  const h = Math.hypot(1, E / C), topo = 5 * E + ALTURA_PATAMAR, D = meio(((topo - ALTURA_DEGRAUS - E) * C) / E), dobra = meio(D - ((T * h - T) * C) / E)
  const cima = (x: number) => (x >= D ? topo : meio(E + (x * E) / C + ALTURA_DEGRAUS)), baixo = (x: number) => (x >= dobra ? topo - T : meio(E + (x * E) / C + ALTURA_DEGRAUS - T * h))
  return { D, topo, cima, baixo, remate: (material: string, a: number, R: number) => area(material, [[a, baixo(a)], [dobra, topo - T], [R, topo - T], [R, topo], [D, topo], [a, cima(a)]]) }
}

/** Prumos, varões e travessas, com os suportes e o corrimão à frente. `pe(k, x)` é onde começa a ver-se a peça `k` em `x`, no lanço. */
export function guardaEmAlcado(v: MedidasLanco, R: number, pe: (k: number, x: number) => number): Objeto[] {
  const Z = 5 * v.espelho, passo = v.cobertor / 3, { topo, cima, baixo, remate } = remateContinuo(v, TRAVESSA)
  /** Eixo do varão `k`: três por degrau, nunca sobre um espelho. */
  const eixo = (k: number) => meio((k + 0.5) * passo), PRUMOS = [0, 6, 11, 15], m = eixo(11), a = eixo(0) - PRUMO / 2
  const barra = (k: number, l: number) => { const [x1, x2] = [eixo(k) - l / 2, eixo(k) + l / 2], p = (x: number) => (k > 11 ? Z : meio(pe(k, x))); return area('aco', [[x1, p(x1)], [x2, p(x2)], [x2, baixo(x2)], [x1, baixo(x1)]]) }
  return [
    ...Array.from({ length: 18 }, (_, k) => k).filter((k) => !PRUMOS.includes(k)).map((k) => barra(k, VARAO)), ...PRUMOS.map((k) => barra(k, PRUMO)),
    remate('aco', a, R),
    ...corrimaoEAlturas(v, R, [eixo(0), eixo(6), m]), ...cotasH(topo + 120, topo + 15, [eixo(13) + VARAO / 2, eixo(14) - VARAO / 2]),
    etiqueta(eixo(8), cima(eixo(8)) - 15, eixo(8) - 190, cima(eixo(8)) + 230),
  ]
}

/** Alçado, visto de dentro da escada. A guarda passa por fora do lanço: o que está abaixo dos degraus não se vê. */
export function modeloEscadaGuarda(v: MedidasLanco, t: T) {
  const { espelho: E, cobertor: C } = v, l = lancoComCorrimao(v, -C - 330, 2 * C), { Z, R } = l
  return montar(t.lista.escadaGuarda.nome, 20, [
    ...l.escada, ...guardaEmAlcado(v, R, (k) => Math.min(Math.floor(k / 3) + 1, 5) * E), ...l.roturas, rotura([R, l.alto], [R, Z + ALTURA_PATAMAR]), etiqueta(3 * C, 2.6 * E, 3 * C, -60),
  ])
}

/** Corte na perpendicular ao lanço, pelo focinho de um degrau. x = 0 na face do betão do lado aberto, y = 0 no focinho. */
export function modeloEscadaGuardaCorte(v: { alturaCorrimao: number; pedraCobertor: number; espelho: number; cobertor: number; garganta: number; vidro?: number }, t: T) {
  const { espelho: E, cobertor: C, garganta: g, pedraCobertor: p } = v, L = 480, r = 20, dentro = -35, fora = dentro - PRUMO, cx = dentro + 50 + r, cy = v.alturaCorrimao - r
  const tosco = -p - 5, fundo = meio(-(E + 35 + g * Math.hypot(1, E / C))), B = fundo - 15, braco = cy - r - 76
  const chumbador = (y: number) => [ret('aco-inox', -12, y - 6, 110, y + 6), ret('aco-inox', -22, y - 10, -12, y + 10)]
  const lanco = [
    laje('Cobertor', -25, L, 0, [['pedra-natural', p], ['cimento-cola', 5]]), ret('betao-armado', 0, fundo, L, tosco), ret('reboco', -15, B, L, fundo), rotura([L, B], [L, 0]),
    texto(t.textos.bomba, -560, 700), texto(t.textos.escada, 300, 560), texto(t.textos.garganta.replace('{n}', String(g)), L + 40, B + 60), texto(t.textos.perpendicular, L + 40, B + 24),
    ...cotasV(cx + 135, cx + r + 10, [0, v.alturaCorrimao]), ...cotasH(cy + r + 35, cy + r + 8, [dentro, cx - r]),
    etiqueta(220, -p / 2, 220, 110), etiqueta(300, -p - 2.5, 300, 110), etiqueta(380, -200, 380, 110),
  ]
  if (v.vidro) return montar(t.lista.escadaGuardaVidroCorte.nome, 10, [
    ...lanco, ret('reboco', -15, fundo, 0, tosco), ...vidroCortado(v.vidro, dentro, 0, -330, cx, cy, r, [-140, -240], 110), etiqueta(-7, -338, -160, -338),
  ])
  return montar(t.lista.escadaGuardaCorte.nome, 10, [
    ...lanco,
    // O reboco do lado para à volta da chapa
    ret('reboco', -15, fundo, 0, -275), ret('reboco', -15, -105, 0, tosco), ret('aco', -12, -270, 0, -110), ret('aco', dentro, -200, -12, -180), ...chumbador(-140), ...chumbador(-240),
    ret('aco', fora, -290, dentro, ALTURA_DEGRAUS - TRAVESSA), ret('aco', fora - 5, ALTURA_DEGRAUS - TRAVESSA, dentro + 5, ALTURA_DEGRAUS),
    ...corrimaoCortado(dentro, cx, cy, r), ...cotasV(-250, fora - 10, [0, ALTURA_DEGRAUS]),
    etiqueta(dentro - 20, 300, -160, 300), etiqueta(cx + 8, cy + 8, cx + 80, cy + 75), etiqueta(cx, braco, cx + 50, braco - 130),
    etiqueta(-7, -310, -160, -310),
  ])
}

/** Alçado com painéis de vidro em vez de varões. */
export function modeloEscadaGuardaVidro(v: MedidasLanco, t: T) {
  const { espelho: E, cobertor: C } = v, l = lancoComCorrimao(v, -C - 330, 2 * C), { Z, R } = l
  /** Os degraus tapam o vidro: o bordo que se vê segue-os. */
  const pe = (x1: number, x2: number): [number, number][] => { const y = (j: number) => Math.min(j + 1, 5) * E, j1 = Math.floor(x1 / C), j2 = Math.min(Math.floor(x2 / C), 4), p: [number, number][] = [[x1, y(j1)]]; for (let j = j1 + 1; j <= j2; j++) p.push([j * C, y(j - 1)], [j * C, y(j)]); return [...p, [x2, y(j2)]] }
  return montar(t.lista.escadaGuardaVidro.nome, 20, [
    ...l.escada, ...vidroEmAlcado(v, R, pe), ...l.roturas, rotura([R, l.alto], [R, Z + ALTURA_PATAMAR]), etiqueta(3 * C, 2.6 * E, 3 * C, -60),
  ])
}
