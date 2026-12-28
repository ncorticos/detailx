// Modelo: parede exterior com isolamento contínuo à frente do topo da laje. x = 0 na face exterior do tijolo, y = 0 no topo da laje.
import type { Textos } from '../../textos/pt'
import { cotasH, cotasV, etiqueta, laje, montar, parede, ret, rotura, texto } from './pecasModelo'

export function modeloParede(v: { isolamento: number; alvenaria: number; laje: number; betonilha: number }, t: Textos['modelos']) {
  const e = -v.isolamento, f = e - 8, i = v.alvenaria + 15, L = i + 577
  const base = -v.laje - 280, piso = v.betonilha + 14
  const camadas: [string, number][] = [['reboco-armado', 8], ['cortica', v.isolamento], ['tijolo', v.alvenaria], ['reboco', 15]]
  return montar(t.lista.parede.nome, 10, [
    parede('Parede inferior', f, base, -v.laje, camadas),
    parede('Isolamento no topo da laje', f, -v.laje, 0, camadas.slice(0, 2)),
    parede('Parede exterior', f, 0, 430, camadas),
    laje('Laje', 0, L, 0, [['betao-armado', v.laje]]),
    laje('Teto', i, L, -v.laje, [['reboco', 15]]),
    laje('Pavimento', i, L, piso, [['madeira', 14], ['betonilha', v.betonilha]]),
    ret('madeira', i, piso, i + 15, piso + 80),
    rotura([f, 430], [i, 430]), rotura([f, base], [i, base]), rotura([L, -v.laje - 15], [L, piso]),
    ...cotasH(490, 430, [e, 0, v.alvenaria, i]), ...cotasH(545, 490, [f, i]), ...cotasV(L + 73, L, [-v.laje, 0, v.betonilha]),
    texto(t.textos.exterior, f - 200, -v.laje / 2), texto(t.textos.interior, i + 325, 300), texto(t.textos.interior, i + 325, -v.laje - 160),
    etiqueta(f + 4, 370, f - 110, 370), etiqueta(e / 2, 290, f - 110, 290), etiqueta(v.alvenaria / 2, 210, f - 110, 210), etiqueta(i - 8, 330, i + 145, 330),
    etiqueta(i + 275, piso - 7, i + 275, piso + 140), etiqueta(i + 395, v.betonilha / 2, i + 395, piso + 140), etiqueta(i + 195, -v.laje / 2, i + 195, -v.laje - 130),
  ])
}
