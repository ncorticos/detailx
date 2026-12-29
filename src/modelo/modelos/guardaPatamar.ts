// Modelos: guarda do patamar da escada, de aço ou de vidro, presa à frente da laje. x = 0 na frente do betão, y = 0 no topo da laje.
import type { Textos } from '../../textos/pt'
import { corrimaoCortado } from './corrimao'
import { pavimento } from './escada'
import { ALTURA_PATAMAR, PRUMO, TRAVESSA } from './guardaEscada'
import { vidroCortado } from './guardaEscadaVidro'
import { cotasH, cotasV, etiqueta, laje, montar, ret, rotura, texto } from './pecasModelo'

type T = Textos['modelos']
export interface MedidasPatamar { alturaCorrimao: number; laje: number; betonilha: number; vidro?: number }

export function modeloGuardaPatamar({ alturaCorrimao: H, laje: l, betonilha: b, vidro }: MedidasPatamar, t: T) {
  const L = 580, r = 20, dentro = -35, fora = dentro - PRUMO, cx = dentro + 50 + r, piso = b + 30, cy = piso + H - r, topo = piso + ALTURA_PATAMAR, yb = cy - r - 76, borda = vidro ? 50 : 60, ys = [-borda, borda - l]
  const chumbador = (y: number) => [ret('aco-inox', -12, y - 6, 110, y + 6), ret('aco-inox', -22, y - 10, -12, y + 10)]
  const guarda = vidro ? vidroCortado(vidro, dentro, piso, -l - 30, cx, cy, r, ys, 110, ALTURA_PATAMAR) : [
    ret('aco', -12, 30 - l, 0, -30), ret('aco', dentro, -l / 2 - 10, -12, -l / 2 + 10), ...ys.flatMap(chumbador),
    ret('aco', fora, 10 - l, dentro, topo - TRAVESSA), ret('aco', fora - 5, topo - TRAVESSA, dentro + 5, topo), ...corrimaoCortado(dentro, cx, cy, r),
    ...cotasV(-250, fora - 10, [piso, topo]), etiqueta(dentro - 20, piso + 300, -160, piso + 300), etiqueta(cx + 8, cy + 8, cx + 80, cy + 75), etiqueta(cx, yb, cx + 50, yb - 130),
  ]
  return montar(t.lista[vidro ? 'escadaGuardaPatamarVidro' : 'escadaGuardaPatamar'].nome, 10, [
    laje('Laje', 0, L, 0, [['betao-armado', l], ['reboco', 15]]), ret('reboco', -15, -l - 15, 0, 0),
    laje('Pavimento', 0, L, piso, pavimento(b)),
    // A pedra faz a testa da betonilha; a banda passa por baixo dela e separa-a do reboco
    ret('pedra-natural', -25, piso - 20, 0, piso), ret('pedra-natural', -15, 5, 0, piso - 20), ret('banda-resiliente', -15, 0, 0, 5),
    ...guarda, rotura([L, -l - 15], [L, piso]),
    ...cotasV(cx + 135, cx + r + 10, [piso, piso + H]), ...cotasH(cy + r + 35, cy + r + 8, [dentro, cx - r]), ...cotasV(L + 75, L, [-l, 0]), ...cotasV(L + 75, L, [5, piso - 25]),
    texto(t.textos.bomba, -560, piso + 700), texto(t.textos.patamar, 300, piso + 560),
    etiqueta(220, piso - 10, 220, piso + 110), etiqueta(280, piso - 22.5, 280, piso + 110), etiqueta(340, 5 + b / 2, 340, piso + 110), etiqueta(400, 2.5, 400, piso + 110),
    etiqueta(460, -l / 2, 460, piso + 110), etiqueta(520, -l - 7, 520, piso + 110),
  ])
}
