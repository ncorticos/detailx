// Ligações à volta dos vãos, em corte: caixilho no peitoril, caixa de estore e soleira de varanda.
// x = 0 na face exterior da fachada; y = 0 no topo da alvenaria, da laje ou da caixa. Caixilhos e estores são esquemáticos.
import type { Textos } from '../../textos/pt'
import type { Escala, Objeto } from '../tipos'
import { area, circulo, cotasV, etiqueta, laje, montar, ret, rotura, texto } from '../modelos/pecasModelo'
import { BETAO, ESQ, MADEIRA, cotasFachada, etiquetas } from './paredes'
import { ISOLAMENTO, ISOLAMENTO_CAIXA, ISOLAMENTO_FORA, LAJE, cotasPiso, fachada, muro, piso, soma, type Material } from './pavimentos'
import { alturaVerga } from '../verga'
import { chaoVaranda } from './varandas'
import type { Eixo, Escolha, NomeLigacao, TipoLigacao } from '.'

type Ponto = [x: number, y: number]
type Seta = [de: Ponto, ate: Ponto]
type Etiqueta = [materialId: string, x: number, y: number, bx: number, by: number]
const isolamentoDe = (e: Escolha) => (e.parede === 'dupla' ? ISOLAMENTO_CAIXA : e.parede === 'interior' ? ISOLAMENTO : ISOLAMENTO_FORA)
/** Vão que dá a verga de partida do catálogo, em mm. */
export const VAO_CATALOGO = 2000
/** Largura do aro. */
const ARO = 70, /** Com a folha, que avança para dentro. */ LARGO = 76

/** Caixilho com 70 mm de aro, encostado a `y`: para cima (`s` = 1) ou para baixo. `pontos` são os sítios a etiquetar. */
function caixilho(material: 'aluminio' | 'madeira' | 'pvc', x: number, y: number, s: 1 | -1, comprimento: number) {
  const r = (m: string, x1: number, y1: number, x2: number, y2: number) => ret(m, x + x1, Math.min(y + s * y1, y + s * y2), x + x2, Math.max(y + s * y1, y + s * y2)), m = material
  const perfis = m === 'aluminio' ? [
    r(m, 0, 0, 27, 52), r(m, 43, 0, 70, 52), r('poliamida', 27, 6, 43, 11), r('poliamida', 27, 39, 43, 44),
    r(m, 6, 57, 31, 85), r(m, 47, 57, 76, 85), r('poliamida', 31, 61, 47, 66), r('poliamida', 31, 73, 47, 78),
  ] : [r(m, 0, 0, 70, 52), r(m, 6, 57, 76, 85)]
  const pecas = [
    ...perfis, r(m, 6, 85, 21, 110), r(m, 57, 85, 76, 110), r('epdm', 10, 52, 20, 57), r('epdm', 52, 52, 62, 57), r('epdm', 21, 98, 25, 112), r('epdm', 53, 98, 57, 112),
    r('vidro', 25, 85, 31, comprimento), r('vidro', 47, 85, 53, comprimento), r('aluminio', 31, 85, 47, 93), rotura([x + 25, y + s * comprimento], [x + 53, y + s * comprimento]),
  ]
  const pontos: [string, number, number][] = [...(m === 'aluminio' ? [['poliamida', 35, 41.5] as [string, number, number]] : []), ['epdm', 15, 54.5], [m, 13, 95], ...(m === 'aluminio' ? [] : [['aluminio', 39, 89] as [string, number, number]])]
  return { pecas, pontos: pontos.map(([id, a, b]): [string, number, number] => [id, x + a, y + s * b]), vidro: [x + 50, y + s * (comprimento - 50)] as Ponto }
}
/** Junta tudo e etiqueta cada material uma só vez; as camadas da parede vão primeiro. */
function juntar(nome: NomeLigacao, escala: Escala, pecas: Objeto[], camadas: ReturnType<typeof fachada>['c'], topo: number, proprias: Etiqueta[], t: Textos) {
  const vistos = new Set<string>(), daParede = etiquetas(camadas, topo, vistos)
  return montar(t.catalogo.lista[nome].nome, escala, [...pecas, ...daParede, ...proprias.filter(([m]) => !vistos.has(m) && !!vistos.add(m)).map(([, x, y, bx, by]) => etiqueta(x, y, bx, by))])
}
const retangulo = (x1: number, y1: number, x2: number, y2: number): Ponto[] => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]

// Caixilho no peitoril, em corte, ou na ombreira, em planta. A ficha do Itecons serve também para a padieira

/** Ombreira em planta: o vão fica para cima e y = 0 é o fim da alvenaria. */
function desenharOmbreira(e: Escolha, t: Textos): ReturnType<TipoLigacao['desenhar']> {
  const a = fachada(e), { c, f, k, n, W, x1, x2 } = a, painel = e.parede === 'painel', aco = e.parede === 'aco', dupla = e.parede === 'dupla', dentro = e.parede === 'interior', toca = e.caixilho === 'contacto', base = -260
  const Y = painel ? 45 : aco ? 12 : 15, xf = painel ? Math.round((W - ARO) / 2) : aco ? f[2][0] : dupla ? f[3][0] - 10 : x1 + (dentro ? 40 : 30), q = xf + ARO, cx = caixilho(painel ? 'madeira' : aco ? 'pvc' : 'aluminio', xf, Y, 1, painel ? 230 : 285), fino = c[0][1], alto = painel ? 215 : 270
  // Até onde sobe cada camada, e o que forra a ombreira por fora, por baixo do aro e por dentro
  let sobe: (j: number) => number, forro: Objeto[], fora: number
  if (painel) { sobe = () => 0; forro = [ret(MADEIRA, 0, 0, W, Y)]; fora = Y }
  else if (aco) { fora = 48; sobe = (j) => [48, 40, 0, -2, 25][j]; forro = [ret('reboco-armado', f[1][0], 40, xf, 48), ret('aco', f[3][0], -2, f[3][1], 0), ret('osb', f[2][0], 0, f[n][0], 12), ret('gesso-cartonado', q, 12, f[n][0], 25)] }
  else if (dupla) { fora = 15; sobe = (j) => (j === 0 || j === n || (toca && j === 3) ? 15 : 0); forro = toca ? [ret('argamassa', x1, 0, f[3][0], 15), ret('argamassa', f[3][1], 0, x2, 15)] : [ret('argamassa', x1, 0, x2, 15)] }
  else if (dentro) { const s = toca ? 30 : 0; fora = 15; sobe = (j) => (j === 0 ? 15 : j === n ? s + 13 : j === n - 1 ? s : 0); forro = [ret('reboco', x1, 0, xf, 15), ret(toca ? 'xps' : 'argamassa', xf, 0, q, 15), ...(toca ? [ret('xps', q, 0, f[n - 1][0], s)] : []), ret('gesso-cartonado', q, s, f[n][0], s + 13)] }
  else { const s = toca ? 35 : 0; fora = s + fino; sobe = (j) => (j === 0 ? fora : j < k ? s : j === n ? 15 : 0); forro = [...(toca ? [ret('xps', x1, 0, xf, s)] : []), ret('reboco-armado', f[1][0], s, xf, fora), ret(toca ? 'xps' : 'argamassa', xf, 0, q, 15), ret('reboco', q, 0, f[n][0], 15)] }
  const L = -135, R = W + 130, junta = fora < Y ? Y - 7 : fora, desenho = juntar('vao', 5, [
    ...muro('Fachada', a, () => base, sobe), ...forro, ...cx.pecas, ret('silicone', xf - 6, junta, xf, junta + 6), rotura([0, base], [W, base]), ...cotasFachada(c, base, -1), texto(t.modelos.textos.exterior, painel ? -240 : -190, alto), texto(t.modelos.textos.interior, Math.max(W + 30, cx.vidro[0] + 130), alto),
  ], c, -50, [
    ...cx.pontos.slice().reverse().map(([m, x, y], i): Etiqueta => [m, x, y, L, Y + 175 - i * 42]), ['silicone', xf - 3, junta + 3, L, Y + 45], ['vidro', cx.vidro[0], cx.vidro[1], cx.vidro[0] + 110, cx.vidro[1]],
    ...(painel ? [[MADEIRA, W - 25, 22, R, 22] as Etiqueta] : aco ? [['aco', f[3][0] + 100, -1, R, 0] as Etiqueta] : []), ...(!painel && !aco && (dupla || !toca) ? [['argamassa', dupla ? x2 - 20 : xf + 60, 7.5, R, 7.5] as Etiqueta] : []), ...(toca && !dentro && !dupla && !aco && !painel ? [['xps', xf + 55, 7.5, R, 7.5] as Etiqueta] : []),
  ], t)
  const { bom } = vao.explicar(e)
  return { desenho, marca: { zona: retangulo(-14, -20, W + 14, Y + 62), setas: bom ? [[[W + 85, -20], [-75, Y + 25]]] : [[[W + 85, -25], [q - 10, 6]], [[xf + 10, 6], [-90, 6]]], corrente: -200, largura: W, aro: [xf, Y, xf + LARGO, Infinity] } }
}

const vao: TipoLigacao = {
  id: 'vao', grupo: 'vaos', pagina: 15, situacoes: 8,
  eixos: (e) => {
    const p: Eixo = ['parede', ['exterior', 'interior', 'dupla', 'painel', 'aco']], s: Eixo = ['sitio', ['peitoril', 'ombreira']]
    if (e.parede === 'aco') return [p, s, ['caixilho', e.sitio === 'ombreira' ? ['contacto'] : ['afastado', 'contacto']]]
    if (e.parede === 'painel') return [p, ['painel', ['madeira', 'cortica', 'lamelada']], s]
    return [p, s, ['caixilho', ['afastado', 'contacto']], isolamentoDe(e)]
  },
  ficha: (e) => {
    const n = e.caixilho === 'contacto' ? 1 : 0
    switch (e.parede) {
      case 'aco': return 588
      case 'painel': return 612
      case 'interior': return [386, 388][n]
      case 'dupla': return [465, 390][n]
      default: return [392, 393][n]
    }
  },
  desenhar: (e, t) => {
    if (e.sitio === 'ombreira') return desenharOmbreira(e, t)
    const a = fachada(e), { c, f, k, n, W, x1, x2 } = a, painel = e.parede === 'painel', aco = e.parede === 'aco', leve = painel || aco, base = -260, toca = e.caixilho === 'contacto', dentro = e.parede === 'interior', dupla = e.parede === 'dupla'
    // Altura do aro e do peitoril interior, e onde começa o caixilho
    const inteiro = aco && !toca, Y = inteiro ? 30 : leve ? 45 : 70, B = 45, xf = painel ? Math.round((W - ARO) / 2) : inteiro ? f[3][0] + 20 : aco ? f[1][0] + 20 : dupla ? f[3][0] - 10 : x1 + (dentro ? 40 : 30), q = xf + ARO, ate = dentro ? x2 : f[n][0]
    const cx = caixilho(painel ? 'madeira' : aco ? 'pvc' : 'aluminio', xf, Y, 1, 230), b = (x: number) => 40 - (xf - x) * 0.05, X = -50, tampo = painel ? 'mdf' : 'madeira'
    const sobe = (j: number) => (painel ? 0 : inteiro ? (j === 3 ? -2 : 0) : aco ? (j < 2 || j === n ? 45 : j === 3 ? -2 : 0) : j < k ? 30 : (dentro && j >= n - 1) || j === n ? B : dupla && toca && j === 3 ? Y : 0)
    const enchimento = painel ? [ret(MADEIRA, 0, 0, W, 45)] : aco ? [ret('aco', f[3][0], -2, f[3][1], 0), ...(inteiro ? [] : [ret('eps', f[2][0], 0, f[n][0], 45)])]
      : dentro && toca ? [ret('argamassa', x1, 0, x2, 15), ret('argamassa', x1, 15, xf, 30), ret('xps', xf, 15, q, Y), ret('xps', q, 15, x2, B)]
        : dupla && toca ? [ret('argamassa', x1, 0, xf, 30), ret('argamassa', xf, 0, f[3][0], Y), ret('argamassa', q, 0, ate, B)]
          : [ret(toca ? 'xps' : 'argamassa', x1, 0, xf, 30), ret(toca ? 'xps' : 'argamassa', xf, 0, q, Y), ret('argamassa', q, 0, ate, B)]
    // No aço leve sem contacto, uma só pedra atravessa a parede por baixo do caixilho
    const peitoril = inteiro ? [area('pedra-natural', [[X, 0], [X + 20, 0], [X + 20, 10], [X + 30, 10], [X + 30, 0], [W + 30, 0], [W + 30, 30], [xf, 30], [X, 26]]), ret('silicone', xf - 6, Y, xf, Y + 6)] : leve ? [area('aluminio', [[-30, 25], [-28, 25], [-28, 47], [xf, 53], [xf, 55], [-30, 49]])] : [
      area('argamassa', [[0, 30], [xf, 30], [xf, 40], [0, b(0)]]),
      // Pingadeira de 10 × 10 mm, a 20 mm da extremidade
      area('pedra-natural', [[X, b(X)], [X + 20, b(X + 20)], [X + 20, b(X + 20) + 10], [X + 30, b(X + 30) + 10], [X + 30, b(X + 30)], [xf, 40], [xf, Y], [X, b(X) + 30]]), ret('silicone', xf - 6, Y, xf, Y + 6),
    ]
    const L = -135, R = W + 130, pecas = [
      ...muro('Fachada', a, () => base, sobe), ...enchimento, ...peitoril, ...(inteiro ? [] : [ret(tampo, q, B, W + 30, Y + (leve ? 20 : 0))]), ...cx.pecas,
      rotura([0, base], [W, base]), ...cotasFachada(c, base, -1), texto(t.modelos.textos.exterior, -190, 270), texto(t.modelos.textos.interior, W + 30, 270),
    ]
    const desenho = juntar('vao', 5, pecas, c, -50, [
      ...cx.pontos.slice().reverse().map(([m, x, y], i): Etiqueta => [m, x, y, L, Y + 155 - i * 42]), ...(leve && !inteiro ? [] : [['silicone', xf - 3, Y + 3, L, Y + 29] as Etiqueta]), ['vidro', cx.vidro[0], cx.vidro[1], cx.vidro[0] + 110, cx.vidro[1]],
      ...(inteiro ? [['pedra-natural', -10, 15, L, 15] as Etiqueta] : leve ? [['aluminio', -29, 35, L, 35] as Etiqueta] : [['pedra-natural', X + 45, b(X + 45) + 12, L, 40] as Etiqueta]), ...(inteiro ? [] : [[tampo, W + 10, B + 8, R, Y + 35] as Etiqueta]), ...(toca && !leve && !dupla ? [['xps', xf + 55, 25, R, 57] as Etiqueta] : []), ...(leve ? [] : [['argamassa', q + 12, 7.5, R, 7.5] as Etiqueta]), ...(painel ? [[MADEIRA, W - 25, 22, R, 22] as Etiqueta] : []), ...(aco ? [['aco', f[3][0] + 100, -1, R, 0] as Etiqueta] : []),
    ], t)
    const { bom } = vao.explicar(e)
    return { desenho, marca: { zona: retangulo(-58, -20, W + 38, Y + 62), setas: bom ? [[[W + 85, -20], [-75, Y + 25]]] : [[[W + 85, -25], [q - 10, 15]], [[xf + 10, 15], [-90, 15]]], corrente: -200, largura: W, aro: [xf, Y, xf + LARGO, Infinity] } }
  },
  explicar: (e) => {
    if (e.parede === 'aco') return e.caixilho === 'afastado' ? { chave: 'vaoAcoPedra', bom: false } : { chave: 'vaoAco', bom: true }
    if (e.parede === 'painel') return { chave: 'vaoMadeira', bom: true }
    if (e.caixilho === 'contacto') return { chave: 'vaoContacto', bom: true }
    return { chave: e.parede === 'interior' ? 'vaoDentro' : e.parede === 'dupla' ? 'vaoDupla' : 'vaoFora', bom: false }
  },
  par: (e) => (e.parede === 'painel' || (e.parede === 'aco' && e.sitio === 'ombreira') ? null : [{ ...e, caixilho: 'afastado' }, { ...e, caixilho: 'contacto' }]),
}

// Caixa de estore por cima do vão

const caixaEstore: TipoLigacao = {
  id: 'caixaEstore', grupo: 'vaos', pagina: 17, situacoes: 7,
  eixos: (e) => {
    const p: Eixo = ['parede', ['exterior', 'interior', 'dupla', 'termico', 'aco']]
    return e.parede === 'termico' ? [p, ['bloco', ['isolado', 'simples']]] : e.parede === 'aco' ? [p] : e.parede === 'dupla' ? [p, isolamentoDe(e)] : [p, ['estore', ['lado', 'volta']], isolamentoDe(e)]
  },
  ficha: (e) => (e.parede === 'termico' ? (e.bloco === 'isolado' ? 533 : null) : e.parede === 'aco' ? 590 : e.parede === 'dupla' ? 546 : e.parede === 'interior' ? (e.estore === 'volta' ? 428 : 426) : e.estore === 'volta' ? 470 : 468),
  desenhar: (e, t) => {
    const a = fachada(e), { c, f, k, n, W, x1, x2 } = a, topo = 400, H = -270, fora = e.parede === 'exterior', dentro = e.parede === 'interior', aco = e.parede === 'aco', volta = e.estore === 'volta', FORRO = 60, h = alturaVerga(Number(e.vao ?? VAO_CATALOGO))
    // Casca da caixa: material, espessura, faces e topo
    const casca = aco ? 'osb' : fora || dentro ? BETAO : 'eps', g = aco ? 12 : fora || dentro ? 25 : 40, T = fora && volta ? -40 : 0
    const b1 = fora ? f[1][0] : aco ? f[3][0] : x1, b2 = fora ? x2 - FORRO : aco ? f[3][1] - 40 : x2, i1 = aco ? b1 : b1 + g, i2 = aco ? b2 : b2 - g, xf = fora ? b2 - 90 : dentro ? b1 + 45 : i1 + 28, fundo = volta ? H + 30 : H
    const r = Math.min(50, (i2 - i1) / 2 - 6), cx = (i1 + i2) / 2, cy = T - g - r - 8, desce = (j: number) => (j === 0 || j === n || (dentro && j > k) || (aco && j < 3) ? H : fora && j === k ? h : aco && j === 3 ? 2 : 0)
    const janela = caixilho(aco ? 'pvc' : 'aluminio', xf, H - 12, -1, 290), fim = H - 12 - 290
    const pecas = [
      ...muro('Fachada', a, desce, () => topo), ...(fora ? [ret(BETAO, x1, 0, x2, h)] : []), ...(aco ? [ret('aco', f[3][0], 0, f[3][1], 2)] : []),
      ret(casca, b1, T - g, aco ? f[3][1] : b2, T), ...(aco ? [ret('eps', b2, H, f[3][1], -g)] : [ret(casca, b1, H, i1, T - g), ret(casca, i2, fundo, b2, T - g)]),
      ...(fora ? [ret('xps', b2, H, x2, T), ...(volta ? [ret('xps', b1, T, x2, 0)] : [])] : []), ...(volta ? [ret('xps', xf, H, b2, fundo)] : []),
      ret('mdf', xf, H - 12, W, H), circulo(cx, cy, r), circulo(cx, cy, r / 2), ret('aluminio', xf - 14, fim, xf - 6, cy), ...janela.pecas,
      rotura([0, topo], [W, topo]), ...cotasFachada(c, topo), texto(t.modelos.textos.exterior, -330, 60), texto(t.modelos.textos.interior, W + 230, 60),
    ]
    const R = W + 130, desenho = juntar('caixaEstore', 10, pecas, c, topo - 25, [
      ...(fora ? [[BETAO, x1 + 75, h / 2, R, h / 2] as Etiqueta, ['xps', x2 - 30, -100, R, -100] as Etiqueta] : [[casca, b1 + g / 2, -40, ESQ, -40] as Etiqueta]), ...(aco ? [['aco', f[3][0] + 100, 1, R, 30] as Etiqueta, ['osb', b1 + 50, -6, ESQ, -40] as Etiqueta] : []), ...(volta ? [['xps', b2 - 10, H + 15, R, -200] as Etiqueta] : []),
      ['mdf', W - 6, H - 6, R, H - 6], ...janela.pontos.map(([m, x, y], i): Etiqueta => [m, x, y, ESQ, H - 55 - i * 60]), ['aluminio', xf - 10, H - 215, ESQ, H - 215], ['vidro', janela.vidro[0], janela.vidro[1], R, janela.vidro[1]],
    ], t)
    const { bom } = caixaEstore.explicar(e)
    return { desenho, marca: { zona: retangulo(-14, H - 26, W + 14, 14), setas: bom ? [[[W + 210, 40], [-150, -170]]] : [fora ? [[W + 200, 40], [cx, T - g - 15]] : [[W + 190, -400], [cx + 20, H + 45]], [[cx - 20, H + 70], [-190, H + 10]]] as Seta[], corrente: 330, largura: W, aro: [xf, -Infinity, xf + LARGO, H - 12], caixa: [i1, H, i2, T - g] } }
  },
  explicar: (e) => {
    if (e.parede === 'aco') return { chave: 'estoreAco', bom: false }
    if (e.parede === 'termico') return { chave: 'estoreBloco', bom: false }
    // A ficha 546 existe, mas o menu do catálogo não a mostra
    if (e.parede === 'dupla') return { chave: 'estoreDupla', bom: false }
    return e.estore === 'volta' ? { chave: 'estoreVolta', bom: true } : { chave: e.parede === 'interior' ? 'estoreTampa' : 'estoreTopo', bom: false }
  },
  par: (e) => (e.estore ? [{ ...e, estore: 'lado' }, { ...e, estore: 'volta' }] : null),
}

// Soleira de uma porta para a varanda

const soleira: TipoLigacao = {
  id: 'soleira', grupo: 'vaos', pagina: 16, situacoes: 3,
  eixos: (e) => [['parede', ['exterior', 'interior', 'dupla', 'betao']], ...(e.parede === 'betao' ? [] : [isolamentoDe(e)])],
  ficha: (e) => (e.parede === 'dupla' ? null : e.parede === 'betao' ? 452 : e.parede === 'interior' ? 433 : 449),
  desenhar: (e, t) => {
    const a = fachada(e), { c, f, W, x1 } = a, V = -440, fim = W + 620, h = LAJE, base = -600, enu = e.parede === 'betao', chao = chaoVaranda(), dentro = piso(), Y = soma(dentro), xf = e.parede === 'dupla' ? f[3][0] - 10 : x1 + 40, tv = soma(chao)
    const cx = caixilho('aluminio', xf, Y, 1, 290), X = (n: number) => V + 35 + n * 75, sobe = -h
    const pecas = [
      ...muro('Parede de baixo', a, () => base, () => sobe), laje('Laje', V, fim, 0, [[BETAO, h]]), laje('Por baixo da varanda', V, 0, -h, [[c[0][0]!, c[0][1]]]), laje('Teto', W, fim, -h, [['reboco', 15]]),
      laje('Chão da varanda', V, 0, tv, chao), laje('Pavimento', W, fim, Y, dentro), ret('argamassa', 0, 0, W, 44), area('pedra-natural', [[0, 44], [W, 44], [W, Y], [xf, Y], [0, Y - 4]]), ret('silicone', xf - 6, Y, xf, Y + 6), ...cx.pecas,
      rotura([0, base], [W, base]), rotura([V, -h - c[0][1]], [V, tv]), rotura([fim, -h - 15], [fim, Y]), ...cotasFachada(c, base, -1), ...cotasV(fim + 75, fim, [-h, ...cotasPiso(0)]),
      texto(t.modelos.textos.exterior, -400, 330), texto(t.modelos.textos.interior, W + 300, 330), texto(t.modelos.textos.exterior, -400, -430), texto(t.modelos.textos[enu ? 'naoUtil' : 'interior'], W + 270, -430),
    ]
    const meio = (l: Material[], n: number) => soma(l.slice(n)) - l[n][1] / 2, R = W + 130, desenho = juntar('soleira', 10, pecas, c, -h - 130, [
      [BETAO, W + 340, -h / 2, W + 340, -h - 130], ...chao.map(([m], n): Etiqueta => [m, X(n), meio(chao, n), X(n), tv + 110]), ...dentro.map(([m], n): Etiqueta => [m, W + 340 + n * 80, meio(dentro, n), W + 340 + n * 80, Y + 130]), ['reboco', W + 440, -h - 7.5, W + 440, -h - 130],
      ...cx.pontos.slice().reverse().map(([m, x, y], i): Etiqueta => [m, x, y, ESQ + 10, Y + 270 - i * 60]), ['vidro', cx.vidro[0], cx.vidro[1], R + 20, cx.vidro[1]],
      ['silicone', xf - 3, Y + 3, ESQ + 10, Y + 90], ['pedra-natural', W - 20, 60, R, 200], ['argamassa', W - 60, 20, R + 60, 145],
    ], t)
    return { desenho, marca: { zona: retangulo(-14, -h - 14, W + 14, Y + 66), setas: [[[W + 260, -130], [-260, -130]]], corrente: -480, largura: W, aro: [xf, Y, xf + LARGO, Infinity] } }
  },
  explicar: (e) => ({ chave: e.parede === 'betao' ? 'soleiraEnu' : e.parede === 'interior' ? 'soleiraDentro' : e.parede === 'dupla' ? 'soleiraDupla' : 'soleiraFora', bom: false }),
  par: () => null,
}

export const vaos: TipoLigacao[] = [vao, caixaEstore, soleira]
