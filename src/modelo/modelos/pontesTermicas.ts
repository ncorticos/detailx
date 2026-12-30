// Modelos: seis ligações onde a estrutura se aproxima do exterior. A medida de cada um é o isolamento que corrige a ponte térmica; com 0 fica sem correção.
// x = 0 na face exterior do tijolo; nos cortes, y = 0 no topo da laje. Parede: reboco armado 8, cortiça 80, tijolo 150, reboco 15.
import type { Textos } from '../../textos/pt'
import type { Objeto } from '../tipos'
import { alturaVerga } from '../verga'
import { area, circulo, cotasH, cotasV, etiqueta, laje, montar, parede, ret, rotura, texto } from './pecasModelo'

type T = Textos['modelos']
const A = 150, E = -80, F = E - 8, I = A + 15, L = 900, ESQ = F - 110
const PAREDE: [string, number][] = [['reboco-armado', 8], ['cortica', -E], ['tijolo', A], ['reboco', 15]]
const FORA = PAREDE.slice(0, 2)
/** À frente do betão: XPS se for uma faixa fina, cortiça se continuar a da parede. */
const faixa = (g: number) => (g >= -E ? 'cortica' : 'xps')
/** Peça que só existe com correção. */
const se = (g: number, criar: () => Objeto): Objeto | null => (g ? criar() : null)
const umaCota = (y: number, de: number, x1: number, x2: number) => cotasH(y, de, [x1, x2])[0]

/** Etiquetas da parede, de fora para dentro, a descer a partir de `y`. */
const etiquetasParede = (y: number) => [etiqueta(F + 4, y, ESQ, y), etiqueta(E / 2, y - 80, ESQ, y - 80), etiqueta(A / 2, y - 160, ESQ, y - 160), etiqueta(I - 8, y - 40, I + 145, y - 40)]
/** Pavimento de madeira, rodapé e as etiquetas dos dois materiais. */
const pavimento = () => [laje('Pavimento', I, L, 74, [['madeira', 14], ['betonilha', 60]]), ret('madeira', I, 74, I + 15, 154), etiqueta(440, 67, 440, 214), etiqueta(560, 30, 560, 214)]

export function modeloPilar({ isolamentoBetao: g }: { isolamentoBetao: number }, t: T) {
  const c = E + g
  return montar(t.lista.pilar.nome, 10, [
    parede('Parede de cima', F, 450, L, PAREDE), laje('Parede da direita', A, L, I, [...PAREDE].reverse()),
    ret('betao-armado', c, c, A, 450), ret('reboco', A, A, I, 450),
    se(g, () => ret(faixa(g), E, E, A, c)), se(g, () => ret(faixa(g), E, c, c, 450)),
    ret('reboco-armado', F, F, A, E), ret('reboco-armado', F, E, E, 450),
    rotura([F, L], [I, L]), rotura([L, F], [L, I]),
    ...cotasH(960, L, [E, 0, A, I]), se(g, () => umaCota(F - 72, F, E, c)), umaCota(F - 72, F, c, A),
    texto(t.textos.exterior, F - 200, 420), texto(t.textos.interior, 480, 560),
    ...etiquetasParede(820), etiqueta(75, 270, ESQ, 270), se(g < -E ? g : 0, () => etiqueta(E + g / 2, 150, ESQ, 150)),
  ])
}

export function modeloViga({ isolamentoBetao: g }: { isolamentoBetao: number }, t: T) {
  const c = E + g, base = -780
  return montar(t.lista.viga.nome, 10, [
    parede('Parede inferior', F, base, -500, PAREDE), parede('Parede superior', F, 0, 380, PAREDE),
    laje('Laje', A, L, 0, [['betao-armado', 200]]), ret('betao-armado', c, -500, A, 0), se(g, () => ret(faixa(g), E, -500, c, 0)),
    ret('reboco-armado', F, -500, E, 0), ret('reboco', A, -500, I, -200), laje('Teto', I, L, -200, [['reboco', 15]]), ...pavimento(),
    rotura([F, 380], [I, 380]), rotura([F, base], [I, base]), rotura([L, -215], [L, 74]),
    ...cotasH(440, 380, [E, 0, A, I]), se(g, () => umaCota(base - 60, -500, E, c)), umaCota(base - 60, -500, c, A), ...cotasV(L + 75, L, [-500, -200, 0, 60]),
    texto(t.textos.exterior, F - 200, -80), texto(t.textos.interior, 620, 320), texto(t.textos.interior, 520, -520),
    ...etiquetasParede(320), etiqueta(500, -100, 500, -330), se(g < -E ? g : 0, () => etiqueta(E + g / 2, -300, ESQ, -300)),
  ])
}

export function modeloVaranda({ corteTermico: g }: { corteTermico: number }, t: T) {
  const v = -600, base = -560
  return montar(t.lista.varanda.nome, 10, [
    parede('Parede inferior', F, base, -200, PAREDE), parede('Parede superior', F, 0, 380, PAREDE),
    laje('Laje', E + g, L, 0, [['betao-armado', 200]]), se(g, () => ret('cortica', E, -200, E + g, 0)),
    laje('Varanda', v, E, -20, [['ceramico', 10], ['cimento-cola', 5], ['betonilha', 31], ['membrana-betuminosa', 4], ['betao-armado', 130]]),
    ret('reboco-armado', F, -20, E, 0), ret('reboco-armado', v, -208, F, -200), laje('Teto', I, L, -200, [['reboco', 15]]), ...pavimento(),
    rotura([F, 380], [I, 380]), rotura([F, base], [I, base]), rotura([L, -215], [L, 74]), rotura([v, -208], [v, -20]),
    ...cotasH(440, 380, [E, 0, A, I]), se(g, () => umaCota(base - 60, -200, E, E + g)), ...cotasV(L + 75, L, [-200, 0, 60]),
    texto(t.textos.exterior, -500, 260), texto(t.textos.interior, 620, 320), texto(t.textos.interior, 520, -440),
    ...etiquetasParede(320), etiqueta(500, -100, 500, -330),
    etiqueta(-550, -25, -550, 100), etiqueta(-470, -32.5, -470, 100), etiqueta(-390, -50, -390, 100), etiqueta(-310, -68, -310, 100),
  ])
}

export function modeloPavimento({ isolamentoViga: g }: { isolamentoViga: number }, t: T) {
  const base = -800, x = A + g
  return montar(t.lista.pavimento.nome, 10, [
    parede('Parede inferior', F, base, -500, PAREDE.slice(0, 3)), parede('Isolamento à frente da viga', F, -500, 0, FORA), parede('Parede superior', F, 0, 380, PAREDE),
    laje('Laje', A, L, 0, [['betao-armado', 200]]), ret('betao-armado', 0, -500, A, 0),
    laje('Isolamento do teto', x, L, -200, [['cortica', 80], ['reboco-armado', 8]]), se(g, () => ret('cortica', A, -580, x, -200)), se(g, () => ret('reboco-armado', x, -580, x + 8, -288)), ...pavimento(),
    rotura([F, 380], [I, 380]), rotura([F, base], [A, base]), rotura([L, -288], [L, 74]),
    ...cotasH(440, 380, [E, 0, A, I]), se(g, () => umaCota(base - 60, -580, A, x)), ...cotasV(L + 75, L, [-280, -200, 0, 60]),
    texto(t.textos.exterior, F - 200, -100), texto(t.textos.interior, 620, 320), texto(t.textos.naoUtil, 480, -600),
    ...etiquetasParede(320), etiqueta(500, -100, 500, -400),
  ])
}

export function modeloPlatibanda({ isolamentoPlatibanda: g }: { isolamentoPlatibanda: number }, t: T) {
  /** Topo do betão, do isolamento e da argamassa; `x` é a face de dentro do isolamento. */
  const h = 500, H = h + g, P = H + 20, x = A + g, base = -680, x1 = F - 40, x2 = x + 52
  return montar(t.lista.platibanda.nome, 10, [
    parede('Parede exterior', F, base, -400, PAREDE), parede('Isolamento exterior', F, -400, H, FORA), ret('betao-armado', 0, -400, A, h), laje('Laje', A, L, 0, [['betao-armado', 200]]),
    ret('reboco', A, -400, I, -200), laje('Teto', I, L, -200, [['reboco', 15]]),
    laje('Cobertura', x, L, 217, [['brita', 50], ['geotextil', 3], ['xps', 100], ['membrana-betuminosa', 4], ['betonilha', 60]]),
    se(g, () => ret('xps', A, 0, x, h)), se(g, () => ret('xps', 0, h, x, H)), ret('membrana-betuminosa', x, 64, x + 4, H), ret('reboco-armado', x + 4, 217, x + 12, H), ret('argamassa', F, H, x + 12, P),
    // Pingadeira de 10 × 10 mm, a 20 mm de cada extremidade
    area('pedra-natural', [[x1, P], [x1 + 20, P], [x1 + 20, P + 10], [x1 + 30, P + 10], [x1 + 30, P], [x2 - 30, P], [x2 - 30, P + 10], [x2 - 20, P + 10], [x2 - 20, P], [x2, P], [x2, P + 30], [x1, P + 42]]),
    rotura([F, base], [I, base]), rotura([L, -215], [L, 217]),
    ...cotasH(base - 60, base, [E, 0, A, I]), se(g, () => umaCota(P + 94, P + 42, A, x)), ...cotasV(L + 75, L, [-200, 0, 60]), ...cotasV(L + 75, L, [64, 164]), ...cotasV(L + 75, L, [167, 217]),
    texto(t.textos.exterior, F - 200, 30), texto(t.textos.exterior, 560, 420), texto(t.textos.interior, 560, -440),
    etiqueta(40, P + 20, 40, P + 140), etiqueta(F + 28, H + 10, ESQ, H + 10), etiqueta(F + 4, 400, ESQ, 400), etiqueta(E / 2, 300, ESQ, 300), etiqueta(75, 200, ESQ, 200), etiqueta(75, -540, ESQ, -540), etiqueta(I - 8, -450, I + 145, -450),
    etiqueta(420, 192, 420, 300), etiqueta(510, 165.5, 510, 300), etiqueta(600, 114, 600, 300), etiqueta(690, 62, 690, 300), etiqueta(780, 30, 780, 300),
  ])
}

export function modeloEstore({ isolamentoCaixa: g, vao }: { isolamentoCaixa: number; vao: number }, t: T) {
  const topo = 580, D = I + 145, h = alturaVerga(vao)
  return montar(t.lista.estore.nome, 10, [
    parede('Parede superior', F, h, topo, PAREDE), ret('betao-armado', 0, 0, A, h), parede('Isolamento à frente da verga e da caixa', F, -270, h, FORA), ret('reboco', A, 0, I, h),
    // Tampa e fundo da caixa, com o forro por dentro
    ret('mdf', A, -270, I, 0), ret('mdf', 82, -285, I, -270), se(g, () => ret('xps', A - g, -270, A, -g)), se(g, () => ret('xps', 0, -g, A, 0)),
    circulo(56, -146, 50), circulo(56, -146, 25),
    ret('aluminio', 82, -345, 146, -285), ret('aluminio', 104, -355, 120, -345), ret('vidro', 98, -640, 104, -345), ret('vidro', 120, -640, 126, -345),
    rotura([F, topo], [I, topo]), rotura([82, -640], [146, -640]),
    ...cotasH(topo + 60, topo, [E, 0, A, I]),
    texto(t.textos.exterior, F - 200, -100), texto(t.textos.interior, 440, 100),
    ...etiquetasParede(520), etiqueta(75, h / 2, ESQ, h / 2), etiqueta(I - 7, -80, D, -80), se(g, () => etiqueta(A - g / 2, -190, D, -190)), etiqueta(140, -315, D, -315), etiqueta(123, -520, D, -520),
  ])
}
