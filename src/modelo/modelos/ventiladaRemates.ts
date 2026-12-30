// Modelos: remates da fachada ventilada. Em todos, x = 0 é a face exterior do tijolo. O ar entra em baixo e sai em cima.
import type { Textos } from '../../textos/pt'
import type { Objeto } from '../tipos'
import { alturaVerga } from '../verga'
import { drenagem } from './drenagem'
import { area, cotasH, cotasV, etiqueta, laje, montar, parede, ret, rotura, texto } from './pecasModelo'

type T = Textos['modelos']
const PEDRA = 30, CHAPA = 3, INCLINACAO = 0.05
/** Folga entre a aba da chapa e a placa, quanto a aba desce à frente dela e altura livre por cima da placa. Em mm. */
const FOLGA = 20, ABA = 50, SAIDA = 25

const faces = (isolamento: number, caixaAr: number) => { const e = -isolamento, d = e - caixaAr, f = d - PEDRA; return { e, d, f, m: (d + f) / 2 } }
/** Perfil perfurado que tapa a caixa de ar aos insetos e deixa passar o ar: quatro troços com aberturas entre eles. */
const perfurado = (d: number, e: number, y: number) => { const p = (e - d) / 8; return [0, 2, 4, 6].map((k) => ret('aluminio', d + (k + 0.5) * p, y, d + (k + 1.5) * p, y + CHAPA)) }
/** Chapa dobrada, inclinada, com uma aba à frente da placa. `y` dá a face de baixo. */
const chapa = (x1: number, x2: number, y: (x: number) => number, aba: number, abaDentro?: number) => area('aluminio', [
  [x1, aba], [x1 + CHAPA, aba], [x1 + CHAPA, y(x1 + CHAPA)], ...(abaDentro === undefined ? [[x2, y(x2)] as [number, number]] : [[x2 - CHAPA, y(x2 - CHAPA)], [x2 - CHAPA, abaDentro], [x2, abaDentro]] as [number, number][]), [x2, y(x2) + CHAPA], [x1, y(x1) + CHAPA]])
/** Aro e folha do modelo de caixilharia. `s` = 1 no peitoril e -1 na padieira e na ombreira, onde ficam ao contrário. */
const caixilho = (s: 1 | -1, fim: number): Objeto[] => {
  const r = (m: string, x1: number, y1: number, x2: number, y2: number) => (s === 1 ? ret(m, x1, y1, x2, y2) : ret(m, x1, -y2, x2, -y1))
  return [
    r('aluminio', 0, 40, 27, 92), r('aluminio', 43, 40, 70, 92), r('poliamida', 27, 46, 43, 51), r('poliamida', 27, 79, 43, 84),
    r('aluminio', 6, 97, 31, 150), r('aluminio', 47, 97, 76, 150), r('poliamida', 31, 101, 47, 106), r('poliamida', 31, 113, 47, 118),
    r('epdm', 10, 92, 20, 97), r('epdm', 52, 92, 62, 97), r('epdm', 21, 138, 25, 152), r('epdm', 53, 138, 57, 152),
    r('vidro', 25, 125, 31, fim), r('vidro', 47, 125, 53, fim), r('aluminio', 31, 125, 47, 133),
  ]
}

/** Arranque junto ao terreno. y = 0 no pavimento acabado. */
export function modeloVentiladaArranque(v: { isolamento: number; caixaAr: number; isolamentoPavimento: number }, t: T) {
  const { e, d, f, m } = faces(v.isolamento, v.caixaAr), g = e - 8, R = 780, TOPO = 330, SOLO = -150, S = -560, ESQ = f - 102
  const xps = -75 - v.isolamentoPavimento, betao = xps - 4, brita = betao - 120, aterro = brita - 150, s1 = -200, s2 = 420, base = S - 300, fundo = base - 50
  const dreno = drenagem({ f: g, e, s1, S, base, fundo, solo: SOLO }), { X } = dreno
  return montar(t.lista.ventiladaArranque.nome, 10, [
    ...dreno.pecas, ret('aterro', s2, fundo, R, S), ret('aterro', 220, S, R, aterro),
    ret('betao-limpeza', s1, fundo, s2, base), ret('betao-armado', s1, base, s2, S), ret('betao-armado', 0, S, 220, -79),
    ret('membrana-betuminosa', 0, -79, 220, -75), ret('tijolo', 0, -75, 220, 0), ret('reboco', 220, -15, 235, 0),
    parede('Parede exterior', e, 0, TOPO, [['la-mineral', v.isolamento], ['tijolo', 220], ['reboco', 15]]), parede('Placa', f, 0, TOPO, [['pedra-natural', PEDRA]]),
    // Entrada de ar: perfil perfurado preso ao isolamento
    ...perfurado(d, e, 0), ret('aluminio', e - CHAPA, 0, e, 40),
    ret('reboco-armado', g, SOLO, e, 0),
    laje('Pavimento térreo', 240, R, 0, [['ceramico', 10], ['cimento-cola', 5], ['betonilha', 60], ['xps', v.isolamentoPavimento], ['membrana-betuminosa', 4], ['betao-armado', 120], ['brita', 150]]),
    ret('ceramico', 235, -10, 240, 0), ret('cimento-cola', 235, -15, 240, -10), ret('xps', 220, xps, 240, -15), ret('membrana-betuminosa', 220, betao, 240, xps), ret('betao-armado', 220, brita, 240, betao), ret('brita', 220, aterro, 240, brita),
    ret('ceramico', 235, 0, 245, 80),
    rotura([f, TOPO], [235, TOPO]), rotura([R, fundo], [R, 0]), rotura([X, fundo], [X, SOLO]),
    ...cotasV(R + 70, R, [xps, -75, -15]), ...cotasV(X + 50, f, [SOLO, 0]), ...cotasH(TOPO + 60, TOPO, [d, e, 0, 220, 235]), ...cotasH(TOPO + 115, TOPO + 60, [f, d]),
    texto(t.textos.exterior, X, 190), texto(t.textos.interior, 560, 210),
    etiqueta(m, 260, ESQ, 260), etiqueta(e / 2, 150, ESQ, 150), etiqueta(e - 1.5, 25, ESQ, 55), etiqueta(e - 4, -75, ESQ, -75), etiqueta(e / 2, -250, ESQ, -250), etiqueta(e - 4, -340, ESQ, -340), ...dreno.etiquetas,
    etiqueta(110, 130, 330, 130), etiqueta(228, 200, 330, 200), etiqueta(380, -12.5, 380, 100), etiqueta(470, -5, 470, 100), etiqueta(560, -45, 560, 100), etiqueta(650, xps + 30, 650, 100),
    etiqueta(110, S - 150, 110, S + 60), etiqueta(500, brita - 75, 500, aterro - 45), etiqueta(600, xps - 2, 600, aterro - 45), etiqueta(700, aterro - 60, 700, aterro - 180), etiqueta(s2 - 60, base - 25, s2 + 70, base + 80),
  ])
}

/** Topo na platibanda de uma cobertura invertida. y = 0 no topo da laje. */
export function modeloVentiladaTopo(v: { isolamento: number; caixaAr: number; isolamentoCobertura: number; platibanda: number }, t: T) {
  const { e, d, f, m } = faces(v.isolamento, v.caixaAr), L = 850, LAJE = 200, base = -LAJE - 280, j = -LAJE / 2, ESQ = f - 127
  const xps = 64 + v.isolamentoCobertura, geo = xps + 3, brita = geo + 50, H = brita + v.platibanda, x1 = f - FOLGA - CHAPA, x2 = 235
  /** Face de baixo da chapa, com a água a correr para a cobertura. */
  const y = (x: number) => H + 22 + (212 - x) * INCLINACAO, topo = y(f) - SAIDA
  return montar(t.lista.ventiladaTopo.nome, 10, [
    parede('Placa de baixo', f, base, j - 4, [['pedra-natural', PEDRA]]), parede('Placa de cima', f, j + 4, topo, [['pedra-natural', PEDRA]]),
    parede('Parede exterior', e, base, -LAJE, [['la-mineral', v.isolamento], ['tijolo', 220], ['reboco', 15]]), parede('Isolamento da platibanda', e, -LAJE, H, [['la-mineral', v.isolamento]]),
    laje('Laje', 0, L, 0, [['betao-armado', LAJE]]), laje('Teto', 235, L, -LAJE, [['reboco', 15]]), ret('tijolo', 0, 0, 150, H),
    laje('Cobertura', 212, L, brita, [['brita', 50], ['geotextil', 3], ['xps', v.isolamentoCobertura], ['membrana-betuminosa', 4], ['betonilha', 60]]),
    ret('betonilha', 150, 0, 212, 60), ret('membrana-betuminosa', 150, 60, 212, 64), ret('membrana-betuminosa', 150, 64, 154, H), ret('membrana-betuminosa', e, H, 212, H + 4),
    ret('xps', 154, 64, 212, xps), ret('xps', 154, xps, 204, H), ret('geotextil', 204, xps, 212, geo), ret('reboco-armado', 204, geo, 212, H),
    area('contraplacado', [[e, H + 4], [212, H + 4], [212, y(212)], [e, y(e)]]), chapa(x1, x2, y, topo - ABA, H - 40), ...perfurado(d, e, topo - CHAPA),
    rotura([f, base], [235, base]), rotura([L, -LAJE - 15], [L, brita]),
    ...cotasV(L + 75, L, [-LAJE, 0, 60]), ...cotasV(L + 75, L, [64, xps]), ...cotasV(L + 75, L, [geo, brita]), ...cotasH(base - 60, base, [d, e, 0, 220, 235]), ...cotasH(base - 115, base - 60, [f, d]), ...cotasH(y(x1) + 60, y(x1) + CHAPA, [x1 + CHAPA, f]),
    texto(t.textos.exterior, f - 242, -120), texto(t.textos.interior, 560, -360),
    etiqueta(90, y(90) + 1.5, 90, H + 150), etiqueta(180, H + 12, 400, H + 50), etiqueta(m, H - 110, ESQ, H - 110), etiqueta(e / 2, H - 190, ESQ, H - 190), etiqueta(75, H - 270, ESQ, H - 270),
    etiqueta(152, H - 80, 400, H - 25), etiqueta(180, H - 120, 400, H - 100), etiqueta(208, H - 175, 400, H - 175),
    etiqueta(480, brita - 25, 480, brita + 73), etiqueta(590, geo - 1.5, 590, brita + 73), etiqueta(700, 30, 700, brita + 73), etiqueta(430, -100, 430, -330), etiqueta(227, -330, 340, -400),
  ])
}

/** Peitoril: o ar sai por baixo da chapa. y = 0 no topo do tijolo. */
export function modeloVentiladaPeitoril(v: { isolamento: number; caixaAr: number; alvenaria: number }, t: T) {
  const { e, d, f, m } = faces(v.isolamento, v.caixaAr), a = v.alvenaria, i = a + 15, x1 = f - FOLGA - CHAPA, base = -260, TOPO = 330, ESQ = x1 - 60
  const y = (x: number) => 35 + x * INCLINACAO, topo = y(f) - SAIDA
  return montar(t.lista.ventiladaPeitoril.nome, 5, [
    parede('Parede exterior', 0, base, 0, [['tijolo', a], ['reboco', 15]]), parede('Placa', f, base, topo, [['pedra-natural', PEDRA]]),
    area('la-mineral', [[e, base], [0, base], [0, y(0)], [e, y(e)]]),
    ret('xps', 0, 0, 70, 40), ret('argamassa', 70, 0, i, 15), ret('madeira', 70, 15, i + 30, 40),
    chapa(x1, 0, y, topo - ABA), ...perfurado(d, e, topo - CHAPA), ...caixilho(1, TOPO), ret('silicone', -7, 38, 0, 45),
    rotura([f, base], [i, base]), rotura([25, TOPO], [53, TOPO]),
    ...cotasH(-320, base, [f, d, e, 0, a, i]), ...cotasV(i + 95, i + 30, [15, 40]), ...cotasH(80, y(x1) + CHAPA, [x1 + CHAPA, f]),
    texto(t.textos.exterior, f - 110, 270), texto(t.textos.interior, a, 220),
    etiqueta(50, 270, 170, 270), etiqueta(13, 130, -110, 210), etiqueta(15, 94.5, -110, 165), etiqueta(35, 81.5, -110, 120), etiqueta(-4, 42, -110, 75),
    etiqueta(m, -130, ESQ, -130), etiqueta(e / 2, -190, ESQ, -190),
    etiqueta(35, 20, 35, -60), etiqueta(a / 2, -200, i + 105, -200), etiqueta(i - 8, -130, i + 105, -130), etiqueta(a - 20, 28, a - 20, 120), etiqueta(a - 60, 7, a - 60, -70),
  ])
}

/** Padieira: o ar entra por cima da janela. y = 0 na face de baixo da verga. */
export function modeloVentiladaPadieira(v: { isolamento: number; caixaAr: number; alvenaria: number; vao: number }, t: T) {
  const { e, d, f, m } = faces(v.isolamento, v.caixaAr), a = v.alvenaria, i = a + 15, VERGA = alturaVerga(v.vao), TOPO = Math.max(330, VERGA + 70), fim = TOPO - 660, ESQ = f - 60
  /** Face de baixo do isolamento. A chapa desce para fora, e a placa passa abaixo dela para a água pingar longe do caixilho. */
  const y = (x: number) => -60 + x * INCLINACAO, w = y(e), p = w - CHAPA
  return montar(t.lista.ventiladaPadieira.nome, 5, [
    ret('betao-armado', 0, 0, a, VERGA), parede('Parede exterior', 0, VERGA, TOPO, [['tijolo', a], ['reboco', 15]]), parede('Reboco da verga', a, -15, VERGA, [['reboco', 15]]), ret('reboco', 70, -15, a, 0),
    parede('Placa', f, p - 20, TOPO, [['pedra-natural', PEDRA]]), area('la-mineral', [[e, w], [0, y(0)], [0, TOPO], [e, TOPO]]),
    ret('xps', 0, -40, 70, 0), area('aluminio', [[e, p - 12], [e + CHAPA, p - 12], [e + CHAPA, y(e + CHAPA) - CHAPA], [0, y(0) - CHAPA], [0, y(0)], [e, w]]), ...perfurado(d, e, p),
    ...caixilho(-1, -fim), ret('silicone', -7, -71, 0, -64),
    rotura([f, TOPO], [i, TOPO]), rotura([25, fim], [53, fim]),
    ...cotasH(TOPO + 60, TOPO, [f, d, e, 0, a, i]), ...cotasV(i + 75, i, [0, VERGA]),
    texto(t.textos.exterior, f - 110, -270), texto(t.textos.interior, a, -220),
    etiqueta(m, 270, ESQ, 270), etiqueta(e / 2, 200, ESQ, 200), etiqueta(e * 0.6, y(e * 0.6) - 1.5, -165, -140), etiqueta(-4, -67, -110, -185), etiqueta(15, -94.5, -110, -230), etiqueta(35, -81.5, -110, -275),
    etiqueta(50, -270, 170, -270), etiqueta(35, -20, 150, -110), etiqueta(a / 2, VERGA / 2, a / 2, VERGA - 35), etiqueta(a / 2, (VERGA + TOPO) / 2, i + 105, (VERGA + TOPO) / 2), etiqueta(i - 7, -5, i + 60, -60),
  ])
}

/** Ombreira, em planta: aqui a caixa de ar fecha-se e o ar segue na vertical, ao lado da janela. y = 0 na face do tijolo virada para o vão. */
export function modeloVentiladaOmbreira(v: { isolamento: number; caixaAr: number; alvenaria: number }, t: T) {
  const { e, d, f, m } = faces(v.isolamento, v.caixaAr), a = v.alvenaria, i = a + 15, TOPO = 330, fim = -330, ESQ = f - 60, B = -60
  return montar(t.lista.ventiladaOmbreira.nome, 5, [
    parede('Parede exterior', 0, 0, TOPO, [['tijolo', a], ['reboco', 15]]), ret('reboco', 70, -15, i, 0),
    parede('Placa', f, B - CHAPA, TOPO, [['pedra-natural', PEDRA]]), parede('Isolamento', e, B, TOPO, [['la-mineral', v.isolamento]]),
    // Chapa que forra a ombreira e fecha a caixa de ar, com uma aba por trás da placa
    ret('xps', 0, -40, 70, 0), area('aluminio', [[d, B - CHAPA], [0, B - CHAPA], [0, B], [d + CHAPA, B], [d + CHAPA, B + 40], [d, B + 40]]),
    ...caixilho(-1, -fim), ret('silicone', -7, B - CHAPA - 7, 0, B - CHAPA),
    rotura([f, TOPO], [i, TOPO]), rotura([25, fim], [53, fim]),
    ...cotasH(TOPO + 60, TOPO, [f, d, e, 0, a, i]),
    texto(t.textos.exterior, f - 110, -270), texto(t.textos.interior, a, -220),
    etiqueta(m, 270, ESQ, 270), etiqueta(e / 2, 200, ESQ, 200), etiqueta(e * 0.6, B - 1.5, -165, -140), etiqueta(-4, -67, -110, -185), etiqueta(15, -94.5, -110, -230), etiqueta(35, -81.5, -110, -275),
    etiqueta(50, -270, 170, -270), etiqueta(35, -20, 150, -110), etiqueta(a / 2, 200, i + 105, 200), etiqueta(i - 7, -5, i + 60, -60),
  ])
}
