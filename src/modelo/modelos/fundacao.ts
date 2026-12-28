// Modelo: arranque de parede sobre sapata, com pavimento térreo isolado. x = 0 na face exterior do tijolo, y = 0 no pavimento acabado.
import type { Textos } from '../../textos/pt'
import { cotasH, cotasV, etiqueta, laje, montar, parede, ret, rotura, texto } from './pecasModelo'

export function modeloFundacao(v: { isolamentoPavimento: number; isolamento: number; sapataLargura: number; sapataAltura: number }, t: Textos['modelos']) {
  const e = -v.isolamento, f = e - 8, R = 780, TOPO = 280, SOLO = -150, S = -560
  const xps = -75 - v.isolamentoPavimento, betao = xps - 4, brita = betao - 120, aterro = brita - 150
  const s1 = 110 - v.sapataLargura / 2, s2 = 110 + v.sapataLargura / 2, base = S - v.sapataAltura, fundo = base - 50
  const X = s1 - 230
  return montar(t.lista.fundacao.nome, 10, [
    ret('terreno', X, fundo, s1, S), ret('terreno', X, S, f, SOLO), ret('aterro', s2, fundo, R, S), ret('aterro', 220, S, R, aterro),
    ret('betao-limpeza', s1, fundo, s2, base), ret('betao-armado', s1, base, s2, S), ret('betao-armado', 0, S, 220, -79),
    ret('membrana-betuminosa', 0, -79, 220, -75), ret('tijolo', 0, -75, 220, 0), ret('reboco', 220, -15, 235, 0),
    parede('Parede exterior', f, 0, TOPO, [['reboco-armado', 8], ['cortica', v.isolamento], ['tijolo', 220], ['reboco', 15]]),
    ret('membrana-drenante', f, S, e, SOLO), ret('reboco-armado', f, SOLO, e, 0), ret('xps', e, S, -4, 0), ret('membrana-betuminosa', -4, S, 0, 0),
    laje('Pavimento térreo', 240, R, 0, [['ceramico', 10], ['cimento-cola', 5], ['betonilha', 60], ['xps', v.isolamentoPavimento], ['membrana-betuminosa', 4], ['betao-armado', 120], ['brita', 150]]),
    ret('ceramico', 235, -10, 240, 0), ret('cimento-cola', 235, -15, 240, -10), ret('xps', 220, xps, 240, -15), ret('membrana-betuminosa', 220, betao, 240, xps), ret('betao-armado', 220, brita, 240, betao), ret('brita', 220, aterro, 240, brita),
    ret('ceramico', 235, 0, 245, 80),
    rotura([f, TOPO], [235, TOPO]), rotura([R, fundo], [R, 0]), rotura([X, fundo], [X, SOLO]),
    ...cotasV(R + 70, R, [aterro, brita, betao]), ...cotasV(R + 70, R, [xps, -75, -15]), ...cotasV(X - 70, s1, [fundo, base, S]), ...cotasH(TOPO + 60, TOPO, [e, 0, 220, 235]), ...cotasH(fundo - 60, fundo, [s1, s2]),
    texto(t.textos.exterior, f - 330, 130), texto(t.textos.interior, 560, 210),
    etiqueta(f + 4, 220, f - 102, 220), etiqueta(e / 2, 60, f - 102, 60), etiqueta(e / 2, -300, f - 102, -300), etiqueta(f + 4, -400, f - 102, -400), etiqueta(s1 - 115, S - 100, s1 - 115, S + 60),
    etiqueta(110, 130, 330, 130), etiqueta(228, 200, 330, 200), etiqueta(380, -12.5, 380, 100), etiqueta(470, -5, 470, 100), etiqueta(560, -45, 560, 100), etiqueta(650, xps + 30, 650, 100),
    etiqueta(110, S - v.sapataAltura / 2, 110, S + 60), etiqueta(500, brita - 75, 500, aterro - 45), etiqueta(600, xps - 2, 600, aterro - 45), etiqueta(700, aterro - 60, 700, aterro - 180), etiqueta(s2 - 60, base - 25, s2 + 70, base + 80),
  ])
}
