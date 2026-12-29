// Modelos: guarda metálica nas escadas de madeira e de aço, em alçado e em corte pela fixação à perna. A guarda e o corrimão são os da escada de betão.
import type { Textos } from '../../textos/pt'
import type { Objeto } from '../tipos'
import { corrimaoCortado, meio } from './corrimao'
import { ALTURA_DEGRAUS, ALTURA_PATAMAR, guardaEmAlcado, PRUMO, TRAVESSA } from './guardaEscada'
import { vidroCortado, vidroEmAlcado } from './guardaEscadaVidro'
import * as madeira from './escadaMadeira'
import * as aco from './escadaMetalica'
import { area, cotasH, cotasV, etiqueta, laje, montar, ret, rotura, texto, traco } from './pecasModelo'

type T = Textos['modelos']
interface Alcado { alturaCorrimao: number; diametro: number; espelho: number; cobertor: number; prancha: number; perna: number; betonilha: number }
interface Corte { alturaCorrimao: number; prancha: number; perna: number; espelho: number; cobertor: number; vidro?: number }
const LAJE = 200

/** Lajes, perna e guarda. `fim` é onde a perna acaba, `bordo` a frente da laje de cima e `trave` a largura da peça de arranque. O pavimento de cima começa em `ultimo`, depois do último cobertor inteiro. */
function alcado(nome: string, v: Alcado, material: string, i: ReturnType<typeof madeira.inclinacao>, acima: number, fim: number, bordo: number, ultimo: number, [t1, t2]: [number, number], frente: (Z: number) => Objeto[], vidro = false, etiquetas: Objeto[] = []) {
  const { espelho: E, cobertor: C, betonilha: b } = v, U = 4 * C, Z = 5 * E, X = -C - 330, R = 6 * C, baixo = -b - 20, alto = Z - b - 20, G = meio(Math.max(2.4 * C, i.emBaixo(0) + 120)), FORA = -30
  const piso: [string, number][] = [['pedra-natural', 20], ['betonilha', b]], cima = (x: number) => Math.min(i.cima(x), Z), K = U - (acima * C) / E, y = meio(i.baixo(3 * C) + 25)
  return montar(nome, 20, [
    ret('betao-armado', X, baixo - LAJE, G, baixo), ret('betao-armado', U + bordo, alto - LAJE, R, alto), laje('Pavimento', X, t1, 0, piso), laje('Pavimento por baixo', t2, G, 0, piso), laje('Patamar', U + ultimo, R, Z, piso),
    area(material, ([[FORA, 0], [FORA, i.cima(FORA)], [K, Z], [U + fim, Z], [U + fim, i.baixo(U + fim)], [i.emBaixo(0), 0]] as [number, number][]).map(([px, py]) => [meio(px), meio(py)])),
    ...frente(Z), ...(vidro ? vidroEmAlcado(v, R, (x1, x2) => [x1, x1 < K && x2 > K ? K : (x1 + x2) / 2, x2].map((x) => [x, cima(x)])) : guardaEmAlcado(v, R, (_, x) => cima(x))),
    rotura([X, baixo - LAJE], [X, 0]), rotura([G, baixo - LAJE], [G, 0]), rotura([R, alto - LAJE], [R, Z + ALTURA_PATAMAR]),
    etiqueta(3 * C, y, 3 * C, 150), etiqueta(R - 320, alto - LAJE / 2, R - 320, Z - 460), ...etiquetas,
  ])
}

function madeiraEmAlcado(nome: string, v: Alcado, vidro = false) {
  const { espelho: E, cobertor: C, prancha: T, betonilha: b } = v, e = madeira.lanco({ ...v, laje: LAJE }, 0, 0), U = 4 * C, degraus = [0, 1, 2, 3]
  return alcado(nome, v, 'madeira-lamelada', e, madeira.ACIMA, madeira.TABUA, 100, C + madeira.TABUA, [madeira.TABUA, 100], (Z) => [
    ret('madeira-lamelada', madeira.TABUA, -b - 20, 100, E - T), ret('madeira-lamelada', U + madeira.TABUA, Z - b - 20 - LAJE, U + 100, Z - T), ret('madeira-lamelada', U + 100, Z - b - 20, U + C + madeira.TABUA, Z - T),
    ...degraus.map((j) => e.espelho(j)), e.espelho(4), ...degraus.map((j) => e.prancha(j)[0]), e.prancha(4)[0],
  ], vidro)
}
export const modeloMadeiraGuarda = (v: Alcado, t: T) => madeiraEmAlcado(t.lista.escadaMadeiraGuarda.nome, v)
export const modeloMadeiraGuardaVidro = (v: Alcado, t: T) => madeiraEmAlcado(t.lista.escadaMadeiraGuardaVidro.nome, v, true)

function metalicaEmAlcado(nome: string, v: Alcado & { chapa: number }, vidro = false) {
  const { cobertor: C, chapa: s, betonilha: b } = v, e = aco.lanco({ ...v, laje: LAJE }, 0, 0), U = 4 * C, TRAVE = s + 80, alto = e.chapa(0) - s, x = 3.5 * C
  return alcado(nome, v, 'aco', e, aco.ACIMA, 70, 80, C, [0, TRAVE], (Z) => [
    ret('aco', s, -b - 20, s + 6, alto), ret('aco', TRAVE - 6, -b - 20, TRAVE, alto), ret('aco', s + 6, -b - 20, TRAVE - 6, -b - 14), ret('aco', s + 6, alto - 6, TRAVE - 6, alto),
    ret('aco', U + 70, Z - b - 20 - LAJE, U + 80, e.chapa(4) - s), ret('madeira-lamelada', U + 80, Z - b - 20, U + C, e.chapa(4) - s), e.dobrada(0, 4, -b - 20, U + C), ...[0, 1, 2, 3].flatMap((j) => e.cobertor(j).slice(0, 2)), ...e.cobertor(4).slice(0, 2),
  ], vidro, [etiqueta(x, e.chapa(3) + 2.5, x, 150), etiqueta(U + 130, v.espelho * 5 - b - 12, U + 130, v.espelho * 5 - 460)])
}
export const modeloMetalicaGuarda = (v: Alcado & { chapa: number }, t: T) => metalicaEmAlcado(t.lista.escadaMetalicaGuarda.nome, v)
export const modeloMetalicaGuardaVidro = (v: Alcado & { chapa: number }, t: T) => metalicaEmAlcado(t.lista.escadaMetalicaGuardaVidro.nome, v, true)

/** Corte na perpendicular ao lanço, 40 mm atrás do focinho. x = 0 na face de fora da perna, y = 0 no cobertor. As alturas contam da linha dos focinhos, que ali já vai acima dele. */
function corte(nome: string, v: Corte, t: T, material: string, espessura: number, acima: number, encaixe: number, camadas: [string, number][], etiquetas: Objeto[]) {
  const { espelho: E, cobertor: C } = v, L = 480, r = 20, dentro = -35, fora = dentro - PRUMO, cx = dentro + 50 + r, F = meio((40 * E) / C), cy = F + v.alturaCorrimao - r, topo = F + ALTURA_DEGRAUS, e = espessura
  const cima = F + acima, base = meio(cima - v.perna * Math.hypot(1, E / C)), D = camadas.reduce((n, [, m]) => n + m, 0), braco = cy - r - 76
  /** Parafuso que atravessa a perna, com porca e anilha do lado de dentro, por baixo do cobertor. */
  const porca = (y: number) => [ret('aco-inox', e, y - 15, e + 4, y + 15), ret('aco-inox', e + 4, y - 10, e + 14, y + 10)], parafuso = (y: number) => [ret('aco-inox', -10, y - 6, e + 20, y + 6), ret('aco-inox', -20, y - 10, -10, y + 10), ...porca(y)]
  const guarda = v.vidro ? [...vidroCortado(v.vidro, dentro, F, -245, cx, cy, r, [-85, -165], e + 20), ...porca(-85), ...porca(-165)] : [
    ret('aco', -10, -190, 0, -60), ret('aco', dentro, -135, -10, -115), ...parafuso(-85), ...parafuso(-165),
    ret('aco', fora, -195, dentro, topo - TRAVESSA), ret('aco', fora - 5, topo - TRAVESSA, dentro + 5, topo),
    ...corrimaoCortado(dentro, cx, cy, r), ...cotasV(-250, fora - 10, [F, topo]), etiqueta(dentro - 20, 300, -160, 300), etiqueta(cx + 8, cy + 8, cx + 80, cy + 75), etiqueta(cx, braco, cx + 50, braco - 130),
  ]
  return montar(nome, 10, [
    ret(material, 0, base, e, cima), laje('Cobertor', e - encaixe, L, 0, camadas), ret('faixa-antiderrapante', e, -3, L, 0),
    ...guarda, rotura([L, -D], [L, 0]), traco([e + 15, F], [L, F]), texto(t.textos.focinhos, 190, F + 12),
    ...cotasV(cx + 135, cx + r + 10, [F, F + v.alturaCorrimao]), ...cotasH(cy + r + 35, cy + r + 8, [dentro, cx - r]),
    texto(t.textos.bomba, -560, 700), texto(t.textos.escada, 300, 560), texto(t.textos.perna.replace('{n}', String(v.perna)), e + 40, base + 10), texto(t.textos.perpendicular, e + 40, base - 26),
    etiqueta(e + 60, -1.5, e + 60, -D - 95), ...(v.vidro && material !== 'madeira-lamelada' ? [etiqueta(e / 2, base + 12, e / 2, base - 90)] : []), ...etiquetas,
  ])
}

const madeiraEmCorte = (nome: string, v: Corte, t: T) => corte(nome, v, t, 'madeira-lamelada', 60, madeira.ACIMA, 15, [['madeira', v.prancha]], [v.vidro ? etiqueta(30, -185, 30, -350) : etiqueta(30, -216, -160, -216)])
export const modeloMadeiraGuardaCorte = (v: Corte, t: T) => madeiraEmCorte(t.lista.escadaMadeiraGuardaCorte.nome, v, t)
export const modeloMadeiraGuardaVidroCorte = (v: Corte, t: T) => madeiraEmCorte(t.lista.escadaMadeiraGuardaVidroCorte.nome, v, t)

const metalicaEmCorte = (nome: string, v: Corte & { chapa: number }, t: T) => corte(nome, v, t, 'aco', 10, aco.ACIMA, 0, [['madeira', v.prancha], ['banda-resiliente', aco.BANDA], ['aco', v.chapa]], [etiqueta(140, -v.prancha - 2.5, 140, -v.prancha - v.chapa - 100)])
export const modeloMetalicaGuardaCorte = (v: Corte & { chapa: number }, t: T) => metalicaEmCorte(t.lista.escadaMetalicaGuardaCorte.nome, v, t)
export const modeloMetalicaGuardaVidroCorte = (v: Corte & { chapa: number }, t: T) => metalicaEmCorte(t.lista.escadaMetalicaGuardaVidroCorte.nome, v, t)
