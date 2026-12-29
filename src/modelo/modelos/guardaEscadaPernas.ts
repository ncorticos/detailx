// Modelos: guarda metálica nas escadas de madeira e de aço, em alçado e em corte pela fixação à perna. A guarda e o corrimão são os da escada de betão.
import type { Textos } from '../../textos/pt'
import type { Objeto } from '../tipos'
import { corrimaoCortado, meio } from './corrimao'
import { ALTURA_DEGRAUS, ALTURA_PATAMAR, guardaEmAlcado, PRUMO, TRAVESSA } from './guardaEscada'
import * as madeira from './escadaMadeira'
import * as aco from './escadaMetalica'
import { area, cotasH, cotasV, etiqueta, laje, montar, ret, rotura, texto, traco } from './pecasModelo'

type T = Textos['modelos']
interface Alcado { alturaCorrimao: number; diametro: number; espelho: number; cobertor: number; prancha: number; perna: number; betonilha: number }
interface Corte { alturaCorrimao: number; prancha: number; perna: number; espelho: number; cobertor: number }
const LAJE = 200

/** Lajes, perna e guarda. `fim` é onde a perna acaba, `bordo` a frente da laje de cima e `trave` a largura da peça de arranque. */
function alcado(nome: string, v: Alcado, material: string, i: ReturnType<typeof madeira.inclinacao>, acima: number, fim: number, bordo: number, [t1, t2]: [number, number], frente: (Z: number) => Objeto[], etiquetas: Objeto[] = []) {
  const { espelho: E, cobertor: C, betonilha: b } = v, U = 4 * C, Z = 5 * E, X = -C - 330, R = 6 * C, baixo = -b - 20, alto = Z - b - 20, G = meio(Math.max(2.4 * C, i.emBaixo(0) + 120)), FORA = -30
  const piso: [string, number][] = [['pedra-natural', 20], ['betonilha', b]], cima = (x: number) => Math.min(i.cima(x), Z), y = meio(i.baixo(3 * C) + 25)
  return montar(nome, 20, [
    ret('betao-armado', X, baixo - LAJE, G, baixo), ret('betao-armado', U + bordo, alto - LAJE, R, alto), laje('Pavimento', X, t1, 0, piso), laje('Pavimento por baixo', t2, G, 0, piso), laje('Patamar', U + bordo, R, Z, piso),
    area(material, ([[FORA, 0], [FORA, i.cima(FORA)], [U - (acima * C) / E, Z], [U + fim, Z], [U + fim, i.baixo(U + fim)], [i.emBaixo(0), 0]] as [number, number][]).map(([px, py]) => [meio(px), meio(py)])),
    ...frente(Z), ...guardaEmAlcado(v, R, (_, x) => cima(x)),
    rotura([X, baixo - LAJE], [X, 0]), rotura([G, baixo - LAJE], [G, 0]), rotura([R, alto - LAJE], [R, Z + ALTURA_PATAMAR]),
    etiqueta(3 * C, y, 3 * C, 150), etiqueta(R - 430, alto - LAJE / 2, R - 430, Z - 460), ...etiquetas,
  ])
}

export function modeloMadeiraGuarda(v: Alcado, t: T) {
  const { espelho: E, cobertor: C, prancha: T, betonilha: b } = v, e = madeira.lanco({ ...v, laje: LAJE }, 0, 0), U = 4 * C, degraus = [0, 1, 2, 3]
  return alcado(t.lista.escadaMadeiraGuarda.nome, v, 'madeira-lamelada', e, madeira.ACIMA, madeira.TABUA, 100, [madeira.TABUA, 100], (Z) => [
    ret('madeira-lamelada', madeira.TABUA, -b - 20, 100, E - T), ret('madeira-lamelada', U + madeira.TABUA, Z - b - 20 - LAJE, U + 100, Z - T),
    ...degraus.map((j) => e.espelho(j)), e.espelho(4), ...degraus.map((j) => e.prancha(j)[0]), e.prancha(4, U + 100)[0],
  ])
}

export function modeloMetalicaGuarda(v: Alcado & { chapa: number }, t: T) {
  const { cobertor: C, chapa: s, betonilha: b } = v, e = aco.lanco({ ...v, laje: LAJE }, 0, 0), U = 4 * C, TRAVE = s + 80, alto = e.chapa(0) - s, x = 3.5 * C
  return alcado(t.lista.escadaMetalicaGuarda.nome, v, 'aco', e, aco.ACIMA, 70, 80, [0, TRAVE], (Z) => [
    ret('aco', s, -b - 20, s + 6, alto), ret('aco', TRAVE - 6, -b - 20, TRAVE, alto), ret('aco', s + 6, -b - 20, TRAVE - 6, -b - 14), ret('aco', s + 6, alto - 6, TRAVE - 6, alto),
    ret('aco', U + 70, Z - b - 20 - LAJE, U + 80, e.chapa(4) - s), e.dobrada(0, 4, -b - 20, U + 80), ...[0, 1, 2, 3].flatMap((j) => e.cobertor(j).slice(0, 2)), ...e.cobertor(4, U + 80).slice(0, 2),
  ], [etiqueta(x, e.chapa(3) + 2.5, x, 150)])
}

/** Corte na perpendicular ao lanço, 40 mm atrás do focinho. x = 0 na face de fora da perna, y = 0 no cobertor. As alturas contam da linha dos focinhos, que ali já vai acima dele. */
function corte(nome: string, v: Corte, t: T, material: string, espessura: number, acima: number, encaixe: number, camadas: [string, number][], etiquetas: Objeto[]) {
  const { espelho: E, cobertor: C } = v, L = 480, r = 20, dentro = -35, fora = dentro - PRUMO, cx = dentro + 50 + r, F = meio((40 * E) / C), cy = F + v.alturaCorrimao - r, topo = F + ALTURA_DEGRAUS, e = espessura
  const cima = F + acima, base = meio(cima - v.perna * Math.hypot(1, E / C)), D = camadas.reduce((n, [, m]) => n + m, 0), braco = cy - r - 76
  /** Parafuso que atravessa a perna, com porca e anilha do lado de dentro, por baixo do cobertor. */
  const parafuso = (y: number) => [ret('aco-inox', -10, y - 6, e + 20, y + 6), ret('aco-inox', -20, y - 10, -10, y + 10), ret('aco-inox', e, y - 15, e + 4, y + 15), ret('aco-inox', e + 4, y - 10, e + 14, y + 10)]
  return montar(nome, 10, [
    ret(material, 0, base, e, cima), laje('Cobertor', e - encaixe, L, 0, camadas), ret('faixa-antiderrapante', e, -3, L, 0),
    ret('aco', -10, -190, 0, -60), ret('aco', dentro, -135, -10, -115), ...parafuso(-85), ...parafuso(-165),
    ret('aco', fora, -195, dentro, topo - TRAVESSA), ret('aco', fora - 5, topo - TRAVESSA, dentro + 5, topo),
    ...corrimaoCortado(dentro, cx, cy, r), rotura([L, -D], [L, 0]), traco([e + 15, F], [L, F]), texto(t.textos.focinhos, 190, F + 12),
    ...cotasV(-250, fora - 10, [F, topo]), ...cotasV(cx + 135, cx + r + 10, [F, F + v.alturaCorrimao]), ...cotasH(cy + r + 35, cy + r + 8, [dentro, cx - r]),
    texto(t.textos.bomba, -560, 700), texto(t.textos.escada, 300, 560), texto(t.textos.perna.replace('{n}', String(v.perna)), e + 40, base + 10),
    etiqueta(dentro - 20, 300, -160, 300), etiqueta(cx + 8, cy + 8, cx + 80, cy + 75), etiqueta(cx, braco, cx + 50, braco - 130), etiqueta(e + 60, -1.5, e + 60, -D - 95), ...etiquetas,
  ])
}

export const modeloMadeiraGuardaCorte = (v: Corte, t: T) => corte(t.lista.escadaMadeiraGuardaCorte.nome, v, t, 'madeira-lamelada', 60, madeira.ACIMA, 15, [['madeira', v.prancha]], [etiqueta(30, -216, -160, -216)])

export const modeloMetalicaGuardaCorte = (v: Corte & { chapa: number }, t: T) => corte(t.lista.escadaMetalicaGuardaCorte.nome, v, t, 'aco', 10, aco.ACIMA, 0, [['madeira', v.prancha], ['banda-resiliente', aco.BANDA], ['aco', v.chapa]], [etiqueta(140, -v.prancha - 2.5, 140, -v.prancha - v.chapa - 100)])
