// Modelo: parede entre quarto e duche, com pavimentos flutuantes. x = 0 na face do tijolo do lado do quarto, y = 0 no topo da laje.
import type { Textos } from '../../textos/pt'
import { cotasH, cotasV, etiqueta, laje, montar, parede, ret, rotura, texto } from './pecasModelo'

export function modeloBanho(v: { alvenaria: number; betonilha: number; laje: number }, t: Textos['modelos']) {
  const a = v.alvenaria, L = a + 640, X = -350, TOPO = 480
  const q1 = 5 + v.betonilha, q = q1 + 14
  // No duche a betonilha tem menos 10 mm, para o pavimento acabado ficar abaixo do quarto
  const bd = v.betonilha - 10, d1 = 5 + bd, d2 = d1 + 3, d3 = d2 + 5, d = d3 + 10
  const fora = a + 37
  return montar(t.lista.banho.nome, 10, [
    laje('Pavimento do quarto', X, -30, q, [['madeira', 14], ['betonilha', v.betonilha], ['banda-resiliente', 5], ['betao-armado', v.laje], ['reboco', 15]]),
    laje('Pavimento do duche', fora, L, d, [['ceramico', 10], ['cimento-cola', 5], ['membrana-pvc', 3], ['betonilha', bd], ['banda-resiliente', 5], ['betao-armado', v.laje], ['reboco', 15]]),
    ret('betao-armado', -30, -v.laje, fora, 0), ret('reboco', -30, -v.laje - 15, fora, -v.laje),
    ret('banda-resiliente', -30, 0, 0, 5), ret('banda-resiliente', -8, 5, 0, q), ret('betonilha', -30, 5, -8, q1), ret('madeira', -30, q1, -8, q), ret('madeira', -30, q, -15, q + 70),
    ret('tijolo', 0, 0, a, q), ret('banda-resiliente', a, 0, fora, 5), ret('banda-resiliente', a, 5, a + 8, d1), ret('betonilha', a + 8, 5, fora, d1),
    ret('reboco', a, d1, a + 15, q), ret('membrana-pvc', a + 15, d1, fora, d2), ret('membrana-pvc', a + 15, d2, a + 18, q), ret('cimento-cola', a + 18, d2, fora, d3), ret('cimento-cola', a + 18, d3, a + 23, q),
    ret('ceramico', a + 23, d3, a + 31, q), ret('silicone', a + 31, d3, fora, d),
    parede('Parede do duche', -15, q, TOPO, [['reboco', 15], ['tijolo', a], ['reboco', 15], ['membrana-pvc', 3], ['cimento-cola', 5], ['ceramico', 8]]),
    rotura([-15, TOPO], [a + 31, TOPO]), rotura([L, -v.laje - 15], [L, d]), rotura([X, -v.laje - 15], [X, q]),
    ...cotasH(TOPO + 60, TOPO, [0, a, a + 15]), ...cotasV(L + 70, L, [-v.laje, 0]), ...cotasV(L + 70, L, [5, d1]), ...cotasV(X - 100, X, [5, q1]),
    texto(t.textos.quarto, -330, 330), texto(t.textos.duche, a + 450, 380),
    etiqueta(a / 2, 400, -140, 400), etiqueta(-7, 310, -140, 310), etiqueta(-22, q + 40, -140, 220), etiqueta(-200, 2.5, -200, 220), etiqueta(-260, 5 + v.betonilha / 2, -260, 220),
    etiqueta(a + 16.5, 400, a + 190, 440), etiqueta(a + 20.5, 330, a + 190, 350), etiqueta(a + 27, 240, a + 190, 260), etiqueta(a + 34, d - 4, a + 150, 170), etiqueta(a + 370, -v.laje / 2, a + 370, -v.laje - 130),
  ])
}
