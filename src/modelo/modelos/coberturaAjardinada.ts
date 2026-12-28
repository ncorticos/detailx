// Modelo: cobertura ajardinada invertida, com platibanda isolada dos dois lados e faixa de brita. x = 0 na face exterior do tijolo, y = 0 no topo da laje.
import type { Textos } from '../../textos/pt'
import { area, cotasH, cotasV, etiqueta, laje, montar, parede, ret, rotura, texto, traco } from './pecasModelo'

/** Impermeabilização em duas camadas, e membrana drenante de pitões. */
const MEMBRANA = 8, DRENO = 20, FILTRO = 3, FAIXA = 300

export function modeloCoberturaAjardinada(v: { terra: number; isolamentoCobertura: number; isolamento: number; platibanda: number; balanco: number }, t: Textos['modelos']) {
  const e = -v.isolamento, f = e - 8, L = 920, LAJE = 200, base = -LAJE - 280, I = 212, M = 60 + MEMBRANA
  const xps = M + v.isolamentoCobertura, dreno = xps + FILTRO + DRENO, geo = dreno + FILTRO, topo = geo + v.terra
  /** Fim da faixa de brita; topo da alvenaria da platibanda e base da pedra. */
  const F = I + FAIXA, H = topo + v.platibanda, P = H + MEMBRANA + 20, x1 = f - v.balanco, x2 = I + v.balanco
  const plantas = [548, 640, 725, 815, 880].flatMap((x, i) => [[-14, 34], [0, 48], [13, 30]].map(([dx, h]) => traco([x, topo], [x + dx / 3, topo + (h + i % 2 * 6) / 2], [x + dx, topo + h + i % 2 * 6])))
  return montar(t.lista.coberturaAjardinada.nome, 10, [
    parede('Parede exterior', f, base, -LAJE, [['reboco-armado', 8], ['cortica', v.isolamento], ['tijolo', 220], ['reboco', 15]]),
    parede('Isolamento da platibanda', f, -LAJE, H, [['reboco-armado', 8], ['cortica', v.isolamento]]),
    laje('Laje', 0, L, 0, [['betao-armado', LAJE]]), laje('Teto', 235, L, -LAJE, [['reboco', 15]]),
    ret('tijolo', 0, 0, 150, H),
    laje('Cobertura', I, L, geo, [['geotextil', FILTRO], ['membrana-drenante', DRENO], ['geotextil', FILTRO], ['xps', v.isolamentoCobertura], ['membrana-betuminosa', MEMBRANA], ['betonilha', 60]]),
    laje('Terra', F + FILTRO, L, topo, [['terra-vegetal', v.terra]]), ret('brita', I, geo, F - 3, topo),
    // Perfil perfurado que segura a terra, com o filtro a subir por dentro
    ret('aluminio', F - 3, geo, F, topo + 15), ret('geotextil', F, geo, F + FILTRO, topo),
    ret('betonilha', 150, 0, I, 60), ret('membrana-betuminosa', 150, 60, I, M), ret('membrana-betuminosa', 150, M, 158, H), ret('membrana-betuminosa', f, H, I, H + MEMBRANA),
    ret('xps', 158, M, I, xps), ret('xps', 158, xps, 204, H), ret('geotextil', 204, xps, I, geo), ret('reboco-armado', 204, geo, I, H),
    ret('argamassa', f, H + MEMBRANA, I, P),
    // Pingadeira de 10 × 10 mm, a 20 mm de cada extremidade
    area('pedra-natural', [[x1, P], [x1 + 20, P], [x1 + 20, P + 10], [x1 + 30, P + 10], [x1 + 30, P], [x2 - 30, P], [x2 - 30, P + 10], [x2 - 20, P + 10], [x2 - 20, P], [x2, P], [x2, P + 32], [x1, P + 44]]),
    ...plantas, rotura([f, base], [235, base]), rotura([L, -LAJE - 15], [L, topo]),
    ...cotasV(L + 75, L, [-LAJE, 0, 60]), ...cotasV(L + 75, L, [M, xps]), ...cotasV(L + 75, L, [geo, topo]), ...cotasH(topo + 50, topo, [I, F]), ...cotasH(P + 96, P + 44, [x1, f]), ...cotasH(P + 96, P + 44, [I, x2]),
    texto(t.textos.exterior, f - 242, 0), texto(t.textos.interior, 560, -360),
    etiqueta(60, P + 22, 60, P + 146), etiqueta(f + 28, H + 18, f - 127, H - 30), etiqueta(f + 4, H - 120, f - 127, H - 120), etiqueta(e / 2, H - 210, f - 127, H - 210), etiqueta(75, H - 300, f - 127, H - 300),
    etiqueta(154, H - 45, 400, H - 5), etiqueta(181, H - 100, 400, H - 80),
    etiqueta(445, topo - 25, 445, topo + 135), etiqueta(F - 1.5, topo + 8, 525, topo + 135), etiqueta(600, topo - 30, 600, topo + 135), etiqueta(680, geo - 1.5, 680, topo + 135), etiqueta(770, geo - 13, 770, topo + 135), etiqueta(850, 30, 850, topo + 135),
    etiqueta(430, -100, 430, -330), etiqueta(227, -330, 340, -400),
  ])
}
