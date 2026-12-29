// Modelos: guarda metálica do lado aberto da escada, em alçado e em corte pela fixação. O corrimão é o de `corrimao.ts`.
import type { Textos } from '../../textos/pt'
import type { Objeto } from '../tipos'
import { corrimaoCortado, corrimaoDoLanco, lancoComCorrimao, meio, type MedidasLanco } from './corrimao'
import { area, cotasH, cotasV, etiqueta, laje, montar, ret, rotura, texto } from './pecasModelo'

type T = Textos['modelos']
/** Altura da guarda sobre a linha dos focinhos e sobre o patamar. */
export const ALTURA_DEGRAUS = 1000, ALTURA_PATAMAR = 1100
export const TRAVESSA = 30, PRUMO = 40
const VARAO = 20

/** Prumos, varões e travessas, com os suportes e o corrimão à frente. `pe(k, x)` é onde começa a ver-se a peça `k` em `x`, no lanço. */
export function guardaEmAlcado(v: MedidasLanco, R: number, pe: (k: number, x: number) => number): Objeto[] {
  const { espelho: E, cobertor: C } = v, c = corrimaoDoLanco(v), { Z, suporte } = c, passo = C / 3, topo = Z + ALTURA_PATAMAR
  const h = Math.hypot(1, E / C), cima = (x: number) => meio(E + (x * E) / C + ALTURA_DEGRAUS), baixo = (x: number) => meio(E + (x * E) / C + ALTURA_DEGRAUS - TRAVESSA * h)
  /** Eixo do varão `k`: três por degrau, nunca sobre um espelho. */
  const eixo = (k: number) => meio((k + 0.5) * passo), PRUMOS = [0, 6, 11, 15], m = eixo(11), a = eixo(0) - PRUMO / 2
  const barra = (k: number, l: number) => { const [x1, x2] = [eixo(k) - l / 2, eixo(k) + l / 2], alto = (x: number) => (k < 11 ? baixo(x) : topo - TRAVESSA), p = (x: number) => (k > 11 ? Z : meio(pe(k, x))); return area('aco', [[x1, p(x1)], [x2, p(x2)], [x2, alto(x2)], [x1, alto(x1)]]) }
  return [
    ...Array.from({ length: 18 }, (_, k) => k).filter((k) => !PRUMOS.includes(k)).map((k) => barra(k, VARAO)), ...PRUMOS.map((k) => barra(k, PRUMO)),
    area('aco', [[a, baixo(a)], [m - 20, baixo(m - 20)], [m - 20, cima(m - 20)], [a, cima(a)]]), ret('aco', m - 20, topo - TRAVESSA, R, topo),
    ...suporte(eixo(0)), ...suporte(eixo(6)), ...suporte(m), c.corrimao,
    ...cotasV(-C - 170, -15, [0, E, E + ALTURA_DEGRAUS]), ...cotasV(R + 150, R + 15, [Z, topo]), ...cotasH(topo + 120, topo + 15, [eixo(13) + VARAO / 2, eixo(14) - VARAO / 2]),
    etiqueta(eixo(8), cima(eixo(8)) - 15, eixo(8) - 190, cima(eixo(8)) + 230), etiqueta(-C / 2, c.cima(-C / 2) - v.diametro / 2, -C / 2, c.cima(-C / 2) - 330), etiqueta(eixo(0), c.fundo(eixo(0)) - 75, -80, c.cima(-C / 2) - 480),
    etiqueta(R - 90, Z - 10, R - 90, Z - 460), etiqueta(R - 270, Z - 20 - v.betonilha / 2, R - 270, Z - 460),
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
export function modeloEscadaGuardaCorte(v: { alturaCorrimao: number; pedraCobertor: number; espelho: number; cobertor: number; garganta: number }, t: T) {
  const { espelho: E, cobertor: C, garganta: g, pedraCobertor: p } = v, L = 480, r = 20, dentro = -35, fora = dentro - PRUMO, cx = dentro + 50 + r, cy = v.alturaCorrimao - r
  const tosco = -p - 5, fundo = meio(-(E + 35 + g * Math.hypot(1, E / C))), B = fundo - 15, braco = cy - r - 76
  const chumbador = (y: number) => [ret('aco-inox', -12, y - 6, 110, y + 6), ret('aco-inox', -22, y - 10, -12, y + 10)]
  return montar(t.lista.escadaGuardaCorte.nome, 10, [
    laje('Cobertor', -25, L, 0, [['pedra-natural', p], ['cimento-cola', 5]]), ret('betao-armado', 0, fundo, L, tosco), ret('reboco', -15, B, L, fundo),
    // O reboco do lado para à volta da chapa
    ret('reboco', -15, fundo, 0, -275), ret('reboco', -15, -105, 0, tosco), ret('aco', -12, -270, 0, -110), ret('aco', dentro, -200, -12, -180), ...chumbador(-140), ...chumbador(-240),
    ret('aco', fora, -290, dentro, ALTURA_DEGRAUS - TRAVESSA), ret('aco', fora - 5, ALTURA_DEGRAUS - TRAVESSA, dentro + 5, ALTURA_DEGRAUS),
    ...corrimaoCortado(dentro, cx, cy, r), rotura([L, B], [L, 0]),
    ...cotasV(-250, fora - 10, [0, ALTURA_DEGRAUS]), ...cotasV(cx + 135, cx + r + 10, [0, v.alturaCorrimao]), ...cotasH(cy + r + 35, cy + r + 8, [dentro, cx - r]),
    texto(t.textos.bomba, -560, 700), texto(t.textos.escada, 300, 560), texto(t.textos.garganta.replace('{n}', String(g)), L + 40, B + 60),
    etiqueta(dentro - 20, 300, -160, 300), etiqueta(cx + 8, cy + 8, cx + 80, cy + 75), etiqueta(cx, braco, cx + 50, braco - 130),
    etiqueta(220, -p / 2, 220, 110), etiqueta(300, -p - 2.5, 300, 110), etiqueta(380, -200, 380, 110), etiqueta(-7, -310, -160, -310),
  ])
}
