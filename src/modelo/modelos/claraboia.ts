// Modelo: claraboia fixa sobre murete, em cobertura plana invertida. x = 0 na face de dentro do murete de betão, y = 0 no topo da laje.
// O vidro duplo fica em baixo, junto ao lado quente, num aro de PVC cheio de isolamento; por cima, um segundo vidro só apara a chuva.
import type { Textos } from '../../textos/pt'
import { area, cotasH, cotasV, etiqueta, laje, montar, ret, rotura, texto } from './pecasModelo'

const MURETE = 150, INCLINACAO = 0.05
/** Altura do aro até ao vidro de cima, e do remate do isolamento do murete, a contar da base do aro. */
const ARO = 118, REMATE = 100
const meio = (v: number) => Math.round(v * 2) / 2

export function modeloClaraboia(v: { isolamentoCobertura: number; murete: number; isolamentoMurete: number }, t: Textos['modelos']) {
  const X = -750, R = 330, LAJE = 200, xps = 64 + v.isolamentoCobertura, geo = xps + 3, brita = geo + 50
  // A membrana sobe pelo betão, passa por cima dele e cola ao aro: a altura acima da brita é a do topo do murete
  const H = brita + v.murete - 4, b = H + 4, m = -MURETE - 4, i = m - v.isolamentoMurete, f = i - 8
  /** Face de cima do aro em `x`: o vidro de fora inclina para fora. */
  const y = (x: number, d: number) => meio(b + ARO + (x + MURETE) * INCLINACAO + d)
  const inclinado = (material: string, x1: number, x2: number, d1: number, d2: number) => area(material, [[x1, y(x1, d1)], [x2, y(x2, d1)], [x2, y(x2, d2)], [x1, y(x1, d2)]])
  /** Topo do isolamento do murete, com pendente para fora. */
  const topo = (x: number, d = 0) => meio(b + REMATE + (x - m) * INCLINACAO + d)
  const ate = (material: string, x1: number, x2: number, de: number) => area(material, [[x1, de], [x2, de], [x2, topo(x2)], [x1, topo(x1)]])
  return montar(t.lista.claraboia.nome, 10, [
    area('betao-armado', [[X, -LAJE], [0, -LAJE], [0, H], [-MURETE, H], [-MURETE, 0], [X, 0]]),
    laje('Teto', X, 0, -LAJE, [['reboco', 15]]), ret('reboco', 0, -LAJE - 15, 15, b - 8), ret('silicone', 0, b - 8, 15, b),
    laje('Cobertura', X, f, brita, [['brita', 50], ['geotextil', 3], ['xps', v.isolamentoCobertura], ['membrana-betuminosa', 4], ['betonilha', 60]]),
    ret('betonilha', f, 0, -MURETE, 60), ret('membrana-betuminosa', f, 60, -MURETE, 64), ret('membrana-betuminosa', m, 64, -MURETE, b + REMATE), ret('membrana-betuminosa', -MURETE, H, 0, b),
    ret('xps', f, 64, i, xps), ate('xps', i, m, 64), ret('geotextil', f, xps, i, geo), ate('reboco-armado', f, i, geo),
    // Aro: casca de PVC em L, cheia de isolamento, com a aba onde assenta o vidro duplo
    ret('pvc', -MURETE, b, 15, b + 6), ret('pvc', -MURETE, b + 6, -144, b + 110), ret('pvc', 9, b + 6, 15, b + 30), ret('pvc', -45, b + 24, 9, b + 30), ret('pvc', -51, b + 24, -45, b + 110),
    area('pvc', [[-MURETE, b + 110], [-45, b + 110], [-45, y(-45, 0)], [-MURETE, y(-MURETE, 0)]]),
    area('pir', [[-144, b + 6], [9, b + 6], [9, b + 24], [-51, b + 24], [-51, b + 110], [-144, b + 110]]),
    // Vidro duplo, com o de dentro laminado e intercalar que não é de metal
    ret('epdm', -38, b + 30, -22, b + 34), ret('epdm', -4, b + 30, 9, b + 34), ret('epdm', -45, b + 34, -40, b + 66),
    ret('vidro', -40, b + 34, R, b + 44), ret('vidro', -40, b + 60, R, b + 66), ret('silicone', -40, b + 44, -33, b + 60), ret('poliamida', -33, b + 44, -25, b + 60),
    // Vidro de fora: avança sobre o rufo
    inclinado('epdm', -140, -124, 0, 5), inclinado('epdm', -70, -54, 0, 5), inclinado('vidro', -182, R, 5, 13),
    // Rufo por cima do isolamento do murete: acaba por fora do aro
    area('aluminio', [[f - 12, topo(f - 12)], [m, topo(m)], [m, topo(m, 3)], [f - 12, topo(f - 12, 3)]]), ret('aluminio', f - 15, topo(f - 12) - 57, f - 12, topo(f - 12, 3)), ret('aluminio', m, topo(m), -MURETE, b + 114),
    rotura([X, -LAJE - 15], [X, brita]), rotura([R, b + 34], [R, y(R, 13)]),
    ...cotasV(X - 75, X, [-LAJE, 0, 60]), ...cotasV(X - 75, X, [64, xps]), ...cotasV(X - 75, X, [geo, brita]), ...cotasV(f - 130, f - 8, [brita, b]), ...cotasH(-LAJE - 75, -LAJE - 15, [-MURETE, 0]),
    texto(t.textos.exterior, -640, b + 100), texto(t.textos.interior, 130, 0),
    etiqueta(X + 60, brita - 25, X + 60, brita + 90), etiqueta(X + 120, geo - 1.5, X + 120, brita + 90), etiqueta(X + 180, xps - 30, X + 180, brita + 90), etiqueta(X + 240, 62, X + 240, brita + 90), etiqueta(X + 300, 30, X + 300, brita + 90),
    etiqueta(-400, -100, -400, -LAJE - 90), etiqueta(-340, -LAJE - 7, -340, -LAJE - 90),
    etiqueta(f + 4, b + 10, f - 60, b + 170), etiqueta(f + 20, topo(f + 20, 1.5), f - 10, b + 240), etiqueta(-132, y(-132, 2.5), -160, b + 240), etiqueta(-97, b + 114, -90, b + 240), etiqueta(200, y(200, 9), 200, b + 240),
    etiqueta(0, b + 15, 120, b - 60), etiqueta(-29, b + 52, 190, b - 60), etiqueta(-36.5, b + 52, 60, b - 120),
  ])
}
