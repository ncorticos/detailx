// Modelo: peitoril de janela com caixilho alinhado com o isolamento. x = 0 na face exterior do tijolo, y = 0 no topo do tijolo.
import type { Textos } from '../../textos/pt'
import { area, cotasH, cotasV, etiqueta, montar, parede, ret, rotura, texto } from './pecasModelo'

export function modeloCaixilho(v: { isolamento: number; alvenaria: number; balanco: number }, t: Textos['modelos']) {
  const e = -v.isolamento, f = e - 8, a = v.alvenaria, i = a + 15, x1 = f - v.balanco
  /** Base do peitoril, com 5% de inclinação para fora. */
  const b = (x: number) => 10 + x * 0.05
  const TOPO = 330
  return montar(t.lista.caixilho.nome, 5, [
    parede('Parede exterior', f, -260, 0, [['reboco-armado', 8], ['cortica', v.isolamento], ['tijolo', a], ['reboco', 15]]),
    ret('xps', 0, 0, 70, 40), ret('argamassa', 70, 0, i, 15), ret('madeira', 70, 15, i + 30, 40),
    area('argamassa', [[f, 0], [0, 0], [0, b(0)], [f, b(f)]]),
    // Pingadeira de 10 × 10 mm, a 20 mm da extremidade
    area('pedra-natural', [[x1, b(x1)], [x1 + 20, b(x1 + 20)], [x1 + 20, b(x1 + 20) + 10], [x1 + 30, b(x1 + 30) + 10], [x1 + 30, b(x1 + 30)], [0, b(0)], [0, 40], [x1, b(x1) + 30]]),
    // Aro fixo
    ret('aluminio', 0, 40, 27, 92), ret('aluminio', 43, 40, 70, 92), ret('poliamida', 27, 46, 43, 51), ret('poliamida', 27, 79, 43, 84),
    // Folha
    ret('aluminio', 6, 97, 31, 150), ret('aluminio', 47, 97, 76, 150), ret('poliamida', 31, 101, 47, 106), ret('poliamida', 31, 113, 47, 118),
    ret('epdm', 10, 92, 20, 97), ret('epdm', 52, 92, 62, 97), ret('epdm', 21, 138, 25, 152), ret('epdm', 53, 138, 57, 152),
    ret('vidro', 25, 125, 31, TOPO), ret('vidro', 47, 125, 53, TOPO), ret('aluminio', 31, 125, 47, 133),
    ret('silicone', -7, 38.5, 0, 45),
    rotura([f, -260], [i, -260]), rotura([25, TOPO], [53, TOPO]),
    ...cotasH(-320, -260, [e, 0, a, i]), ...cotasH(-90, b(x1), [x1, f]), ...cotasV(i + 95, i + 30, [15, 40]),
    texto(t.textos.exterior, x1 - 200, 220), texto(t.textos.interior, a, 220),
    etiqueta(50, 270, 170, 270), etiqueta(13, 130, -110, 190), etiqueta(15, 94.5, -150, 145), etiqueta(35, 81.5, -190, 100), etiqueta(-4, 42, -215, 62),
    etiqueta(x1 + 60, b(x1) + 20, x1 - 92, 22), etiqueta(f + 28, b(f) / 2, x1 - 92, -20), etiqueta(f + 4, -120, x1 - 72, -120), etiqueta(e / 2, -190, x1 - 72, -190),
    etiqueta(35, 20, 35, -60), etiqueta(a / 2, -200, i + 105, -200), etiqueta(i - 8, -130, i + 105, -130), etiqueta(a - 20, 28, a - 20, 120),
  ])
}
