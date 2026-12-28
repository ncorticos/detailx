// Modelo: cobertura invertida com platibanda isolada dos dois lados. x = 0 na face exterior do tijolo, y = 0 no topo da laje.
import type { Textos } from '../../textos/pt'
import { area, cotasH, cotasV, etiqueta, laje, montar, parede, ret, rotura, texto } from './pecasModelo'

export function modeloCobertura(v: { isolamentoCobertura: number; isolamento: number; platibanda: number; balanco: number }, t: Textos['modelos']) {
  const e = -v.isolamento, f = e - 8, L = 850, LAJE = 200, base = -LAJE - 280
  const xps = 64 + v.isolamentoCobertura, geo = xps + 3, brita = geo + 50
  /** Topo da alvenaria da platibanda e base da pedra. */
  const H = brita + v.platibanda, P = H + 24
  const x1 = f - v.balanco, x2 = 212 + v.balanco
  return montar(t.lista.cobertura.nome, 10, [
    parede('Parede exterior', f, base, -LAJE, [['reboco-armado', 8], ['cortica', v.isolamento], ['tijolo', 220], ['reboco', 15]]),
    parede('Isolamento da platibanda', f, -LAJE, H, [['reboco-armado', 8], ['cortica', v.isolamento]]),
    laje('Laje', 0, L, 0, [['betao-armado', LAJE]]), laje('Teto', 235, L, -LAJE, [['reboco', 15]]),
    ret('tijolo', 0, 0, 150, H),
    laje('Cobertura', 212, L, brita, [['brita', 50], ['geotextil', 3], ['xps', v.isolamentoCobertura], ['membrana-betuminosa', 4], ['betonilha', 60]]),
    ret('betonilha', 150, 0, 212, 60), ret('membrana-betuminosa', 150, 60, 212, 64), ret('membrana-betuminosa', 150, 64, 154, H), ret('membrana-betuminosa', f, H, 212, H + 4),
    ret('xps', 154, 64, 212, xps), ret('xps', 154, xps, 204, H), ret('geotextil', 204, xps, 212, geo), ret('reboco-armado', 204, geo, 212, H),
    ret('argamassa', f, H + 4, 212, P),
    // Pingadeira de 10 × 10 mm, a 20 mm de cada extremidade
    area('pedra-natural', [[x1, P], [x1 + 20, P], [x1 + 20, P + 10], [x1 + 30, P + 10], [x1 + 30, P], [x2 - 30, P], [x2 - 30, P + 10], [x2 - 20, P + 10], [x2 - 20, P], [x2, P], [x2, P + 32], [x1, P + 44]]),
    rotura([f, base], [235, base]), rotura([L, -LAJE - 15], [L, brita]),
    ...cotasV(L + 75, L, [-LAJE, 0, 60]), ...cotasV(L + 75, L, [64, xps]), ...cotasV(L + 75, L, [geo, brita]), ...cotasH(P + 96, P + 44, [x1, f]), ...cotasH(P + 96, P + 44, [212, x2]),
    texto(t.textos.exterior, f - 242, 0), texto(t.textos.interior, 560, -360),
    etiqueta(60, P + 22, 60, P + 146), etiqueta(f + 28, H + 14, f - 127, H - 30), etiqueta(f + 4, H - 120, f - 127, H - 120), etiqueta(e / 2, H - 210, f - 127, H - 210), etiqueta(75, H - 300, f - 127, H - 300),
    etiqueta(152, H - 70, 400, H - 30), etiqueta(180, H - 120, 400, H - 100),
    etiqueta(480, brita - 25, 480, brita + 73), etiqueta(590, geo - 1.5, 590, brita + 73), etiqueta(700, 30, 700, brita + 73), etiqueta(430, -100, 430, -330), etiqueta(227, -330, 340, -400),
  ])
}
