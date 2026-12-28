// Modelo: fachada ventilada com placas de pedra, no encontro com a laje. x = 0 na face exterior do tijolo, y = 0 no topo da laje.
import type { Textos } from '../../textos/pt'
import { cotasH, cotasV, etiqueta, laje, montar, parede, ret, rotura, texto } from './pecasModelo'

const PEDRA = 30, JUNTA = 8

export function modeloVentilada(v: { isolamento: number; caixaAr: number; alvenaria: number; laje: number }, t: Textos['modelos']) {
  const e = -v.isolamento, d = e - v.caixaAr, f = d - PEDRA, i = v.alvenaria + 15, L = i + 577, base = -v.laje - 280, piso = 74, m = (d + f) / 2
  // A junta das placas fica a meio da laje, onde a ancoragem encontra betão
  const j = -v.laje / 2, ESQ = f - 110
  const tosco: [string, number][] = [['tijolo', v.alvenaria], ['reboco', 15]]
  return montar(t.lista.ventilada.nome, 10, [
    parede('Placa de baixo', f, base, j - JUNTA / 2, [['pedra-natural', PEDRA]]), parede('Placa de cima', f, j + JUNTA / 2, 430, [['pedra-natural', PEDRA]]),
    parede('Isolamento', e, base, 430, [['la-mineral', v.isolamento]]),
    parede('Parede inferior', 0, base, -v.laje, tosco), parede('Parede exterior', 0, 0, 430, tosco),
    laje('Laje', 0, L, 0, [['betao-armado', v.laje]]), laje('Teto', i, L, -v.laje, [['reboco', 15]]),
    laje('Pavimento', i, L, piso, [['madeira', 14], ['betonilha', 60]]), ret('madeira', i, piso, i + 15, piso + 80),
    // Ancoragem: base com calço de corte térmico, bucha na laje, braço até à junta e espigão nas duas placas
    ret('poliamida', -5, j - 2, 0, j + 58), ret('aco-inox', -10, j - 2, -5, j + 58), ret('aco-inox', -10, j + 25, 70, j + 35), ret('aco-inox', m - 6, j - 2, -10, j + 2), ret('aco-inox', m - 2.5, j - 30, m + 2.5, j + 30),
    rotura([f, 430], [i, 430]), rotura([f, base], [i, base]), rotura([L, -v.laje - 15], [L, piso]),
    ...cotasH(490, 430, [d, e, 0, v.alvenaria, i]), ...cotasH(545, 490, [f, d]), ...cotasV(L + 73, L, [-v.laje, 0, 60]),
    texto(t.textos.exterior, f - 200, -v.laje - 160), texto(t.textos.interior, i + 325, 300), texto(t.textos.interior, i + 325, -v.laje - 160),
    etiqueta(m, 370, ESQ, 370), etiqueta(e / 2, 290, ESQ, 290), etiqueta(v.alvenaria / 2, 210, ESQ, 210), etiqueta(i - 8, 330, i + 145, 330),
    etiqueta((d + e) / 2, j, ESQ, j), etiqueta(-2.5, j + 50, ESQ, j + 90),
    etiqueta(i + 275, piso - 7, i + 275, piso + 140), etiqueta(i + 395, 30, i + 395, piso + 140), etiqueta(i + 195, j, i + 195, -v.laje - 130),
  ])
}
