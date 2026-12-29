// Modelo: claraboia fixa sobre murete, em cobertura plana invertida. x = 0 na face de dentro do murete de betão, y = 0 no topo da laje.
import type { Textos } from '../../textos/pt'
import { area, cotasH, cotasV, etiqueta, laje, montar, ret, rotura, texto } from './pecasModelo'

const MURETE = 150, BASE = 40, ARO = 50, INCLINACAO = 0.05
const meio = (v: number) => Math.round(v * 2) / 2

export function modeloClaraboia(v: { isolamentoCobertura: number; murete: number; isolamentoMurete: number }, t: Textos['modelos']) {
  const X = -750, R = 330, LAJE = 200, xps = 64 + v.isolamentoCobertura, geo = xps + 3, brita = geo + 50
  // A membrana sobe pelo betão e passa por cima dele: a altura acima da brita é a dela
  const H = brita + v.murete - 4, aro = H + 4 + BASE, m = -MURETE - 4, i = m - v.isolamentoMurete, f = i - 8
  /** Altura do vidro em `x`: a claraboia inclina para fora. */
  const y = (x: number, d: number) => meio(aro + ARO + (x + MURETE) * INCLINACAO + d)
  const inclinado = (material: string, x1: number, x2: number, d1: number, d2: number) => area(material, [[x1, y(x1, d1)], [x2, y(x2, d1)], [x2, y(x2, d2)], [x1, y(x1, d2)]])
  const perfil = (x1: number, x2: number) => area('aluminio', [[x1, aro], [x2, aro], [x2, y(x2, 0)], [x1, y(x1, 0)]])
  return montar(t.lista.claraboia.nome, 10, [
    area('betao-armado', [[X, -LAJE], [0, -LAJE], [0, H], [-MURETE, H], [-MURETE, 0], [X, 0]]),
    laje('Teto', X, 0, -LAJE, [['reboco', 15]]), ret('reboco', 0, -LAJE - 15, 15, aro),
    laje('Cobertura', X, f, brita, [['brita', 50], ['geotextil', 3], ['xps', v.isolamentoCobertura], ['membrana-betuminosa', 4], ['betonilha', 60]]),
    ret('betonilha', f, 0, -MURETE, 60), ret('membrana-betuminosa', f, 60, -MURETE, 64), ret('membrana-betuminosa', m, 64, -MURETE, H + 4), ret('membrana-betuminosa', -MURETE, H, 0, H + 4),
    ret('xps', f, 64, i, xps), ret('xps', i, 64, m, aro), ret('geotextil', f, xps, i, geo), ret('reboco-armado', f, geo, i, aro),
    // Calço isolante entre o betão e o aro
    ret('xps', m, H + 4, 0, aro),
    // Aro com corte térmico
    perfil(-MURETE, -110), perfil(-86, -46), ret('poliamida', -110, aro + 8, -86, aro + 13), ret('poliamida', -110, aro + 36, -86, aro + 41),
    inclinado('epdm', -140, -120, 0, 5), inclinado('epdm', -76, -56, 0, 5),
    // Vidro de dentro laminado; o de fora avança e deita a água para lá do aro
    inclinado('vidro', -143, R, 5, 15), inclinado('vidro', -178, R, 31, 39), inclinado('aluminio', -135, -127, 15, 31), inclinado('silicone', -143, -135, 15, 31),
    // Chapa que tapa o topo do isolamento e da membrana
    ret('aluminio', f - 15, aro - 60, f - 12, aro + 3), ret('aluminio', f - 12, aro, -MURETE - 3, aro + 3), ret('aluminio', -MURETE - 3, aro, -MURETE, aro + 35),
    // Remate por dentro
    ret('aluminio', -46, aro, 15, aro + 3),
    rotura([X, -LAJE - 15], [X, brita]), rotura([R, y(R, 5)], [R, y(R, 39)]),
    ...cotasV(X - 75, X, [-LAJE, 0, 60]), ...cotasV(X - 75, X, [64, xps]), ...cotasV(X - 75, X, [geo, brita]), ...cotasV(f - 130, f - 8, [brita, H + 4]), ...cotasH(-LAJE - 75, -LAJE - 15, [-MURETE, 0]),
    texto(t.textos.exterior, -640, aro + 60), texto(t.textos.interior, 130, 0),
    etiqueta(X + 60, brita - 25, X + 60, brita + 90), etiqueta(X + 120, geo - 1.5, X + 120, brita + 90), etiqueta(X + 180, xps - 30, X + 180, brita + 90), etiqueta(X + 240, 62, X + 240, brita + 90), etiqueta(X + 300, 30, X + 300, brita + 90),
    etiqueta(-400, -100, -400, -LAJE - 90), etiqueta(-340, -LAJE - 7, -340, -LAJE - 90),
    etiqueta(f + 4, aro - 80, f - 60, aro + 90), etiqueta(-139, y(-139, 23), -200, aro + 170), etiqueta(-130, y(-130, 2.5), -140, aro + 170), etiqueta(-100, aro + 38.5, -80, aro + 170), etiqueta(-60, aro + 25, 130, aro - 50), etiqueta(200, y(200, 35), 200, aro + 170),
  ])
}
