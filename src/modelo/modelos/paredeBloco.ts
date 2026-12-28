// Modelos: parede de bloco térmico com ETICS e forro de gesso cartonado, e parede para espaço não útil forrada por dentro.
import type { Textos } from '../../textos/pt'
import { cotasH, etiqueta, montar, parede, ret, rotura, texto } from './pecasModelo'

/** Planta. x = 0 na face exterior do bloco e do pilar; o isolamento passa à frente dos dois. */
export function modeloParedeBloco(v: { isolamento: number }, t: Textos['modelos']) {
  const e = -v.isolamento, f = e - 8
  const bloco: [string, number][] = [['bloco-termico', 200], ['reboco', 10]]
  return montar(t.lista.paredeBloco.nome, 10, [
    parede('Isolamento contínuo', f, 0, 800, [['reboco-armado', 8], ['xps', v.isolamento]]),
    parede('Alvenaria', 0, 0, 250, bloco),
    parede('Alvenaria depois do pilar', 0, 550, 800, bloco),
    ret('betao-armado', 0, 250, 300, 550),
    parede('Forro interior', 310, 0, 800, [['gesso-cartonado', 12.5]]),
    rotura([f, 800], [323, 800]), rotura([f, 0], [323, 0]),
    ...cotasH(875, 800, [e, 0, 200, 310]),
    texto(t.textos.exterior, f - 200, 400), texto(t.textos.interior, 520, 660),
    etiqueta(f + 4, 700, f - 110, 700), etiqueta(e / 2, 610, f - 110, 610), etiqueta(100, 130, 420, 130), etiqueta(205, 210, 420, 210), etiqueta(150, 400, 420, 400), etiqueta(316, 500, 420, 500),
  ])
}

/** Corte horizontal de uma parede entre um espaço aquecido e um não útil, com a barreira de vapor do lado quente. */
export function modeloParedeNaoUtil(v: { isolamento: number; alvenaria: number }, t: Textos['modelos']) {
  const a = v.alvenaria + 30, b = a + v.isolamento, i = b + 13.5
  return montar(t.lista.paredeNaoUtil.nome, 10, [
    parede('Parede', 0, 0, 600, [['reboco', 15], ['tijolo', v.alvenaria], ['reboco', 15], ['la-mineral', v.isolamento], ['barreira-vapor', 1], ['gesso-cartonado', 12.5]]),
    rotura([0, 600], [i, 600]), rotura([0, 0], [i, 0]),
    ...cotasH(675, 600, [0, a, i]),
    texto(t.textos.naoUtil, -300, 300), texto(t.textos.interior, i + 340, 300),
    etiqueta(5, 500, -110, 500), etiqueta(v.alvenaria / 2 + 15, 420, -110, 420), etiqueta(a + v.isolamento / 2, 200, i + 120, 200), etiqueta(b + 0.5, 120, i + 120, 120), etiqueta(i - 5, 440, i + 120, 440),
  ])
}
