// Modelos: guarda de varanda em vidro com prumos de aço, fixada por cima da laje ou à face da frente. x = 0 no bordo da laje, y = 0 no topo do betão.
import type { Textos } from '../../textos/pt'
import type { Objeto } from '../tipos'
import { cotasV, etiqueta, laje, montar, ret, rotura, texto } from './pecasModelo'

type T = Textos['modelos']
/** Altura da guarda acima do pavimento acabado, a do projeto da norma (prNP 4491:2009, 3.1.1). */
export const ALTURA_GUARDA = 1100
const PRUMO = 50, CORRIMAO = 30, L = 600, FORA = -150

/** Prumo, corrimão e vidro laminado preso por grampos. `p` é a face de dentro do prumo e `base` o pé dele. */
const guarda = (p: number, base: number, piso: number): Objeto[] => {
  const topo = piso + ALTURA_GUARDA, grampo = (y: number) => [
    ret('aco-inox', p, y, p + 20, y + 50), ret('epdm', p + 20, y, p + 25, y + 50), ret('epdm', p + 42, y, p + 47, y + 50), ret('aco-inox', p + 47, y, p + 53, y + 50), ret('aco-inox', p + 20, y + 20, p + 47, y + 30)]
  return [ret('aco', p - PRUMO, base, p, topo - CORRIMAO), ret('aco', p - PRUMO - 5, topo - CORRIMAO, p + 5, topo), ret('vidro', p + 25, piso + 50, p + 42, topo - 50), ...grampo(piso + 220), ...grampo(piso + 850)]
}
/** Laje com pingadeira na face de baixo, e o que os dois modelos têm em comum. */
const varanda = (h: number, piso: number, p: number, cota: number, t: T): Objeto[] => [
  laje('Laje', 30, L, 0, [['betao-armado', h]]), ret('betao-armado', 0, -h, 20, 0), ret('betao-armado', 20, -h + 10, 30, 0),
  rotura([L, -h], [L, piso]),
  ...cotasV(cota, p - PRUMO, [piso, piso + ALTURA_GUARDA]), ...cotasV(L + 75, L, [-h, 0]), ...cotasV(L + 75, L, [4, piso - 15]),
  texto(t.textos.exterior, -400, piso + 620), texto(t.textos.varanda, 440, piso + 620),
  etiqueta(p - 25, piso + 700, p + 250, piso + 700), etiqueta(p + 33, piso + 580, p + 250, piso + 580), etiqueta(p + 44.5, piso + 260, p + 250, piso + 350), etiqueta(p + 50, piso + 235, p + 250, piso + 235),
  etiqueta(290, piso - 5, 290, piso + 110), etiqueta(370, piso - 12.5, 370, piso + 110), etiqueta(450, piso - 45, 450, piso + 110), etiqueta(530, 2, 530, piso + 110), etiqueta(400, -h / 2, 400, -h - 70),
]
const pavimento = (betonilha: number): [string, number][] => [['ceramico', 10], ['cimento-cola', 5], ['betonilha', betonilha], ['membrana-betuminosa', 4]]
/** Perfil que remata o pavimento e afasta a água da face da laje. */
const remate = (piso: number) => [ret('aluminio', -3, -25, 0, piso), ret('aluminio', 0, 4, 60, 7)]

export function modeloGuardaFrente(v: { laje: number; betonilha: number }, t: T) {
  const h = v.laje, piso = v.betonilha + 19, p = -17, chumbador = (y: number) => ret('aco-inox', p - PRUMO - 12, y - 5, 90, y + 5)
  return montar(t.lista.guardaFrente.nome, 10, [
    laje('Pavimento', 0, L, piso, pavimento(v.betonilha)), ...varanda(h, piso, p, -215, t), ...remate(piso),
    // Chapa contra a face da laje: a impermeabilização não é furada
    ret('epdm', -5, -h + 15, 0, -35), ret('aco', p, -h + 15, -5, -35), ...guarda(p, -h + 15, piso), chumbador(-60), chumbador(-h + 40),
    etiqueta(-1.5, 25, FORA - 20, 25),
  ])
}

export function modeloGuardaTopo(v: { laje: number; betonilha: number }, t: T) {
  const h = v.laje, piso = v.betonilha + 19, tosco = piso - 15, p = 125, q = p - PRUMO, gola = piso + 100
  // Maciço de argamassa que envolve a chapa de base; a membrana passa por cima dele e sobe pelo prumo
  const m1 = 20, m2 = 180, m = 34, M = m + 4, chumbador = (x: number) => ret('aco-inox', x - 5, -80, x + 5, 32)
  return montar(t.lista.guardaTopo.nome, 10, [
    laje('Pavimento', m2 + 4, L, piso, pavimento(v.betonilha)), ...varanda(h, piso, p, -105, t),
    ret('membrana-betuminosa', 0, 0, m1, 4), ret('betonilha', 0, 4, m1 - 4, tosco), ret('betonilha', m1 - 4, M, q - 4, tosco), ret('betonilha', p + 4, M, m2 + 4, tosco),
    ret('cimento-cola', 0, tosco, q - 12, tosco + 5), ret('ceramico', 0, tosco + 5, q - 12, piso), ret('cimento-cola', p + 12, tosco, m2 + 4, tosco + 5), ret('ceramico', p + 12, tosco + 5, m2 + 4, piso),
    ...remate(piso).slice(0, 1), ret('aluminio', 0, 4, m1 - 4, 7),
    ret('argamassa', m1, 0, m2, m), ret('aco', 35, 10, 165, 20), chumbador(50), chumbador(150), ...guarda(p, 20, piso),
    ret('membrana-betuminosa', m1 - 4, 4, m1, M), ret('membrana-betuminosa', m1, m, q - 4, M), ret('membrana-betuminosa', q - 4, m, q, gola),
    ret('membrana-betuminosa', m2, 4, m2 + 4, M), ret('membrana-betuminosa', p + 4, m, m2, M), ret('membrana-betuminosa', p, m, p + 4, gola),
    ret('aco-inox', q - 8, gola - 15, q - 4, gola - 5), ret('aco-inox', p + 4, gola - 15, p + 8, gola - 5), ret('silicone', q - 12, tosco, q - 4, piso), ret('silicone', p + 4, tosco, p + 12, piso),
    etiqueta(-1.5, -10, FORA - 20, -55), etiqueta(q - 8, piso - 5, FORA - 20, 25), etiqueta(173, 15, 230, -h - 70),
  ])
}
