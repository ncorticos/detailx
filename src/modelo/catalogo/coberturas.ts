// Ligações entre fachada e cobertura, em corte: remate simples, laje que continua para fora e platibanda.
// x = 0 na face exterior da fachada; y = 0 no topo da laje. A pendente das coberturas planas não está desenhada.
import type { Textos } from '../../textos/pt'
import type { Objeto } from '../tipos'
import { area, cotasV, etiqueta, laje, montar, ret, rotura, texto } from '../modelos/pecasModelo'
import { BETAO, ESQ, MADEIRA, cotasFachada, etiquetas } from './paredes'
import { BASE, ISOLAMENTO, ISOLAMENTO_CAIXA, ISOLAMENTO_FORA, LAJE, VIGA, dobra, fachada, muro, perfil, soma, zonaDe, type Fachada, type Material } from './pavimentos'
import { naViga, viga } from './varandas'
import type { Eixo, Escolha, NomeLigacao, TipoLigacao } from '.'

/** Corte da laje do lado de fora, isolamento da cobertura, altura do teto falso e da platibanda. */
const V = -440, ISO = 100, FALSO = 400, P = 340, h = LAJE, FAIXA_BLOCO = 40
type Ponto = [x: number, y: number]
type Seta = [de: Ponto, ate: Ponto]
const COBERTURA = (e: Escolha): Eixo => ['cobertura', e.parede === 'interior' ? ['dentro', 'fora'] : ['fora', 'dentro']], VIGAS: Eixo = ['viga', ['com', 'sem']]
const isolamentoDe = (e: Escolha) => (e.parede === 'dupla' ? ISOLAMENTO_CAIXA : e.parede === 'interior' ? ISOLAMENTO : ISOLAMENTO_FORA)

/** Camadas por cima da laje, de cima para baixo, e as alturas: base, membrana, isolamento e topo. */
function porCima(fora: boolean, base: Material = ['betonilha', 60]) {
  const m = base[1] + 4, i = fora ? m + ISO : m
  return { camadas: [['brita', 50], ['geotextil', 3], ...(fora ? [['xps', ISO]] : []), ['membrana-betuminosa', 4], base] as Material[], b: base[1], m, i, R: i + 53, fora }
}
type Cima = ReturnType<typeof porCima>
const cotasCima = (x: number, c: Cima) => [...(c.fora ? cotasV(x + 75, x, [c.m, c.i]) : []), ...cotasV(x + 75, x, [c.i + 3, c.R])]
/** Teto: reboco, ou isolamento por baixo da laje. Com teto falso, o isolamento fica à vista por cima dele. */
const porBaixo = (dentro: boolean, falso = false): Material[] => (dentro ? [['xps', ISO], ...(falso ? [] : [['gesso-cartonado', 13] as Material])] : falso ? [] : [['reboco', 15]])
/** O isolamento do teto encosta ao da parede quando os dois são por dentro. */
const teto = (a: Fachada, e: Escolha, sob: Material[], fim: number) => sob.map(([m, esp], n) => laje('Teto', n === 0 && m === 'xps' && dobra(e) ? a.f[a.n][0] : a.W, fim, -h - soma(sob.slice(0, n)), [[m, esp]]))
/** Até onde sobe cada camada da parede, por dentro. */
const sobeDentro = (a: Fachada, e: Escolha, j: number) => (e.viga === 'com' && naViga(a, j) ? -VIGA : e.cobertura === 'dentro' && dobra(e) && j === a.n ? -h - ISO : -h)

interface Remate {
  nome: NomeLigacao; a: Fachada; pecas: Objeto[]; cima: Cima; sob: Material[]; estrutura?: string; falso?: boolean; comViga?: boolean
  /** Etiquetas próprias do remate, se o material ainda não tiver uma. */
  proprias?: [materialId: string, x: number, y: number, bx: number, by: number][]
  textos: [texto: 'exterior' | 'interior', x: number, y: number][]
}
/** Junta as roturas, as cotas, os textos e as etiquetas, que são iguais em todos. */
function rematar({ nome, a, pecas, cima, sob, estrutura = BETAO, falso, comViga, proprias = [], textos }: Remate, t: Textos) {
  const { W, c } = a, fim = W + 620, D = falso ? FALSO + 13 : h + soma(sob), vistos = new Set<string>(), novo = (m: string) => !vistos.has(m) && !!vistos.add(m), X = (n: number) => W + 310 + n * 70
  const meio = (l: Material[], n: number) => soma(l.slice(0, n)) + l[n][1] / 2, isolado = sob[0]?.[0] === 'xps'
  const daParede = etiquetas(c, -525, vistos), acima = cima.camadas.map(([m], n): [string, number] => [m, cima.R - meio(cima.camadas, n)]).filter(([m]) => novo(m))
  const abaixo = ([[estrutura, -h / 2], ...sob.map(([m], n) => [m, -h - meio(sob, n)]), ...(falso ? [['aco', -FALSO + 40, W + 232], ['gesso-cartonado', -FALSO - 6.5]] : [])] as [string, number, number?][]).filter(([m]) => novo(m))
  return montar(t.catalogo.lista[nome].nome, 10, [
    ...pecas, ...(falso ? [laje('Teto falso', W, fim, -FALSO, [['gesso-cartonado', 13]]), ret('aco', W + 230, -FALSO, W + 234, isolado ? -h - ISO : -h)] : []),
    rotura([0, BASE], [W, BASE]), rotura([fim, -D], [fim, cima.R]), ...cotasFachada(c, BASE, -1),
    ...cotasV(fim + 75, fim, [...(isolado ? [-h - ISO] : comViga ? [-VIGA] : []), -h, 0, cima.b]), ...cotasCima(fim, cima), ...textos.map(([x, p, q]) => texto(t.modelos.textos[x], p, q)),
    ...daParede, ...acima.map(([, y], n) => etiqueta(X(n), y, X(n), cima.R + 130)), ...abaixo.map(([, y, x], n) => etiqueta(x ?? X(n), y, x ?? X(n), -D - 130)),
    ...proprias.filter(([m]) => novo(m)).map(([, x, y, bx, by]) => etiqueta(x, y, bx, by)),
  ])
}
/** Por onde sai o calor: pela laje e pela fachada, ou pela parede e pelo topo da laje. */
const pelaFachada = (W: number): Seta[] => [[[W + 230, -h - 170], [W + 70, -110]], [[W - 10, -90], [-130, -90]]]
const peloTopo = ({ W, x1, x2 }: Fachada, ate: number): Seta[] => [[[W + 220, -h - 210], [x2 - 40, -h - 50]], [[(x1 + x2) / 2 - 20, -140], [(x1 + x2) / 2 - 20, ate]]]
const fraca = (W: number, ate: Ponto): Seta[] => [[[W + 200, -h - 220], ate]]

// Remate simples: a cobertura acaba na fachada

/** Camadas de uma cobertura inclinada, de cima para baixo, medidas na perpendicular. `y(x)` é a face de baixo. */
function inclinada(camadas: Material[], y: (x: number) => number, m: number, xs: (n: number) => [x1: number, x2: number]) {
  const k = Math.hypot(1, m), faces = camadas.map((_, n) => soma(camadas.slice(n)) * k)
  const base = (n: number) => (x: number) => y(x) + (faces[n + 1] ?? 0), topo = (n: number) => (x: number) => y(x) + faces[n]
  return { base, topo, meio: (n: number, x: number) => (base(n)(x) + topo(n)(x)) / 2, pecas: camadas.map(([id], n) => { const [a, b] = xs(n); return area(id, [[a, base(n)(a)], [b, base(n)(b)], [b, topo(n)(b)], [a, topo(n)(a)]]) }) }
}
/** Telha sobre ripas e contra-ripa. `topo` é a face de cima da estrutura; as alturas são na perpendicular. */
const TELHADO = 95
function telhado(topo: (x: number) => number, m: number, B: number, fim: number) {
  const k = Math.hypot(1, m), p = (x: number, z: number): Ponto => [x, topo(x) + z * k], inicio = B - 40, passo = 340, comprida = 400, sob = (a: number, x: number) => 60 + 20 * (1 - (x - a) / comprida), pecas: Objeto[] = [area('madeira', [p(B, 0), p(fim, 0), p(fim, 30), p(B, 30)])]
  for (let a = inicio; a < fim; a += passo) {
    const b = Math.min(a + comprida, fim), r = a + comprida - 20
    if (r + 40 <= fim) pecas.push(area('madeira', [p(r, 30), p(r + 40, 30), p(r + 40, 60), p(r, 60)]))
    pecas.push(area('telha', [p(a, sob(a, a)), p(b, sob(a, b)), p(b, sob(a, b) + 15), p(a, sob(a, a) + 15)]))
  }
  return { pecas, telha: (x: number) => p(x, sob(inicio + Math.floor((x - inicio) / passo) * passo, x) + 7.5)[1], ripa: (x: number) => p(x, 15)[1], cima: (x: number) => p(x, TELHADO)[1] }
}
/** Estrutura leve de aço com o teto isolado e um desvão por cima, debaixo da telha. */
function desenharDesvao(e: Escolha, t: Textos) {
  const a = fachada(e), { c, f, k: kr, W, x1 } = a, fim = W + 620, m = 0.3, B = -300, y = (x: number) => 60 + m * (x - x1), cob = inclinada([['eps', 60], ['osb', 12]], y, m, () => [B, fim]), telhas = telhado(cob.topo(0), m, B, fim)
  const vistos = new Set<string>(), daParede = etiquetas(c, -480, vistos), T = telhas.cima(fim) + 60, X = (n: number) => W + 340 + n * 75
  const desenho = montar(t.catalogo.lista.cobertura.nome, 10, [
    ...c.slice(0, kr).map(([id], j) => area(id!, [[f[j][0], BASE], [f[j][1], BASE], [f[j][1], y(f[j][1])], [f[j][0], y(f[j][0])]])), ...muro('Fachada', a, () => BASE, (j) => (j < kr ? BASE : -h)),
    laje('Teto', x1, fim, 0, [['la-mineral', h]]), perfil(x1, h), laje('Forro do desvão', x1, fim, 22, [['osb', 22]]), laje('Teto', W, fim, -h, [['gesso-cartonado', 13]]),
    ...cob.pecas, ...telhas.pecas, area('madeira', [[B - 20, y(B - 20)], [B, y(B)], [B, cob.topo(0)(B)], [B - 20, cob.topo(0)(B - 20)]]),
    rotura([0, BASE], [W, BASE]), rotura([fim, -h - 13], [fim, telhas.cima(fim) - 15]), ...cotasFachada(c, BASE, -1), ...cotasV(fim + 75, fim, [-h, 0]),
    texto(t.modelos.textos.exterior, -400, -560), texto(t.modelos.textos.exterior, W + 20, T), texto(t.modelos.textos.naoUtil, W + 330, 70), texto(t.modelos.textos.interior, W + 330, -560),
    ...daParede, etiqueta(x1 + 0.75, -140, ESQ, -140), etiqueta(X(0), telhas.telha(X(0)), X(0), T + 20), etiqueta(X(1), telhas.ripa(X(1)), X(1), T + 20),
  ])
  return { desenho, marca: { zona: zonaDe(W, -h - 27, telhas.cima(W) + 10), setas: [[[W + 200, -h - 200], [-190, -30]]] as Seta[], corrente: -640, largura: W } }
}
/** Cobertura inclinada de painéis de madeira, com beirado, ou de estrutura leve de aço, sem beirado. */
function desenharInclinada(e: Escolha, t: Textos) {
  const a = fachada(e), { c, f, W } = a, fim = W + 620, m = 0.2, aco = e.parede === 'aco', y = (x: number) => -h + m * (x - W), B = -280, telha = e.revestimento === 'telha'
  const comChapa: Material[] = aco ? [['membrana-betuminosa', 4], ['eps', 60], ['osb', 12], ['la-mineral', 140], ['gesso-cartonado', 13]]
    : e.painel === 'cortica' ? [['zinco', 3], ['madeira', 22], ['cortica', 160], ['madeira', 40]] : e.painel === 'lamelada' ? [['zinco', 3], ['osb', 12], ['la-mineral', 160], [MADEIRA, 100]] : [['zinco', 3], ['osb', 12], ['la-mineral', 200], ['osb', 12], ['madeira', 20]]
  const camadas = telha ? comChapa.slice(1) : comChapa, debaixo = telha ? 0 : 1
  // No aço leve, cada camada da parede encontra a mesma camada da cobertura
  const cob = inclinada(camadas, y, m, (n) => [aco ? (n === 0 ? 0 : n === 4 ? W : f[n][0]) : B, fim]), chapa = 2
  const ate = (j: number) => (aco ? cob.base(j === 0 ? 0 : j) : y), q = (j: number) => (x: number) => ate(j)(x) - (aco && j === 3 ? chapa : 0)
  const pecas = [
    ...c.map(([id], j) => area(id!, [[f[j][0], BASE], [f[j][1], BASE], [f[j][1], q(j)(f[j][1])], [f[j][0], q(j)(f[j][0])]])), ...cob.pecas,
    ...(aco ? [area('aco', [[f[3][0], q(3)(f[3][0])], [f[3][1], q(3)(f[3][1])], [f[3][1], ate(3)(f[3][1])], [f[3][0], ate(3)(f[3][0])]])] : [area(e.painel === 'lamelada' ? MADEIRA : 'madeira', [[B - 20, y(B - 20)], [B, y(B)], [B, cob.topo(debaixo)(B)], [B - 20, cob.topo(debaixo)(B - 20)]])]),
  ], telhas = telha ? telhado(cob.topo(0), m, B, fim) : null, cume = telhas?.cima ?? cob.topo(0)
  pecas.push(...(telhas?.pecas ?? []))
  const vistos = new Set<string>(), novo = (id: string) => !vistos.has(id) && !!vistos.add(id), T = cume(fim) + 60, X = (n: number) => W + 340 + n * 75
  const daParede = etiquetas(c, -480, vistos), novas = [...camadas.map(([id], n): [string, (x: number) => number] => [id, (x) => cob.meio(n, x)]), ...(telhas ? [['telha', telhas.telha], ['madeira', telhas.ripa]] as [string, (x: number) => number][] : [])].filter(([id]) => novo(id))
  const desenho = montar(t.catalogo.lista.cobertura.nome, 10, [
    ...pecas, rotura([0, BASE], [W, BASE]), rotura([fim, y(fim)], [fim, cume(fim)]), ...cotasFachada(c, BASE, -1),
    texto(t.modelos.textos.exterior, -400, -560), texto(t.modelos.textos.exterior, W + 20, T), texto(t.modelos.textos.interior, W + 330, -560),
    ...daParede, ...novas.map(([, em], k) => etiqueta(X(k), em(X(k)), X(k), T + 20)), ...(aco ? [etiqueta((f[3][0] + f[3][1]) / 2, ate(3)((f[3][0] + f[3][1]) / 2) - 1, ESQ, -400)] : []),
  ])
  return { desenho, marca: { zona: zonaDe(W, y(0) - 50, cume(W) + 20), setas: [[[W + 200, -h - 200], [-130, cume(-130) + 90]]] as Seta[], corrente: -640, largura: W } }
}

const cobertura: TipoLigacao = {
  id: 'cobertura', grupo: 'coberturas', pagina: 18, situacoes: 19,
  eixos: (e) => {
    const p: Eixo = ['parede', ['exterior', 'interior', 'dupla', 'termico', 'painel', 'aco']]
    if (e.parede === 'aco') return [p, ['desvao', ['sem', 'com']]]
    if (e.parede === 'painel') return [p, ['painel', ['madeira', 'cortica', 'lamelada']], ['revestimento', ['telha', 'chapa']]]
    if (e.parede === 'termico') return [p, COBERTURA(e)]
    return [p, COBERTURA(e), VIGAS, ...(e.parede !== 'dupla' ? [] : e.viga === 'com' ? [['faixa', ['fora', 'dentro']] as Eixo] : e.cobertura === 'fora' ? [['topo', ['sem', 'fora']] as Eixo] : []), isolamentoDe(e)]
  },
  ficha: (e) => {
    const fora = e.cobertura === 'fora', com = e.viga === 'com'
    switch (e.parede) {
      case 'aco': return 580
      case 'painel': return 610
      case 'termico': return fora ? 501 : 503
      case 'interior': return fora ? (com ? 357 : 280) : com ? 359 : 282
      case 'dupla': return com ? (e.faixa === 'fora' ? (fora ? 367 : 371) : fora ? 365 : 369) : fora ? (e.topo === 'fora' ? 294 : 290) : 291
      default: return fora ? (com ? 361 : 285) : com ? 363 : 287
    }
  },
  desenhar: (e, t) => {
    if (e.desvao === 'com') return desenharDesvao(e, t)
    if (e.parede === 'painel' || e.parede === 'aco') return desenharInclinada(e, t)
    const a = fachada(e), { f, k, W, x1, i } = a, fim = W + 620, fora = e.cobertura === 'fora', bloco = e.parede === 'termico', com = bloco || e.viga === 'com', cima = porCima(fora), { R } = cima, sob = porBaixo(!fora), x0 = f[0][1]
    const porFora = bloco || (com ? e.faixa === 'fora' : e.topo === 'fora'), ei = bloco ? FAIXA_BLOCO : i, b = porFora ? x1 + ei : x1, sobe = fora ? cima.i : cima.b, escolha = { ...e, viga: com ? 'com' : 'sem' }
    const pecas = [
      ...muro('Fachada', a, () => BASE, (j) => (j === 0 ? R : j < k ? sobe : sobeDentro(a, escolha, j))), laje('Laje', b, fim, 0, [[BETAO, h]]), ...(com ? viga(a, -VIGA, -h, bloco ? 'fora' : e.faixa, ei) : []), ...(porFora ? [ret('xps', x1, -h, b, sobe)] : []),
      laje('Proteção', x0, fim, R, [['brita', 50], ['geotextil', 3]]), ...(fora ? [laje('Cobertura', b, fim, cima.i, [['xps', ISO], ['membrana-betuminosa', 4], ['betonilha', 60]])] : [laje('Impermeabilização', x0, fim, cima.m, [['membrana-betuminosa', 4]]), laje('Betonilha', b, fim, cima.b, [['betonilha', 60]])]),
      ...teto(a, e, sob, fim), area('aluminio', [[-3, R - 60], [0, R - 60], [0, R], [x0, R], [x0, R + 3], [-3, R + 3]]),
    ]
    const { bom, chave } = cobertura.explicar(e)
    const desenho = rematar({ nome: 'cobertura', a, pecas, cima, sob, comViga: com, proprias: [['aluminio', -1.5, R - 30, ESQ, R - 30], ...(porFora ? [['xps', x1 + ei / 2, -60, ESQ, -60] as [string, number, number, number, number]] : [])], textos: [['exterior', -360, -400], ['exterior', W + 60, R + 90], ['interior', W + 330, -640]] }, t)
    return { desenho, marca: { zona: zonaDe(W, com ? -VIGA - 14 : -h - 14, R + 16), setas: bom ? fraca(W, [-120, 60]) : chave === 'cobCorta' || (e.parede === 'dupla' && fora) ? pelaFachada(W) : peloTopo(a, R + 110), corrente: -640, largura: W } }
  },
  explicar: (e) => {
    const fora = e.cobertura === 'fora'
    switch (e.parede) {
      case 'aco': return { chave: e.desvao === 'com' ? 'cobDesvao' : 'cobAco', bom: true }
      case 'painel': return { chave: 'cobMadeira', bom: true }
      case 'termico': return fora ? { chave: 'cobBloco', bom: true } : { chave: 'cobTrocada', bom: false }
      case 'interior': return fora ? { chave: 'cobCorta', bom: false } : { chave: 'cobDentro', bom: true }
      case 'dupla': return { chave: fora ? 'cobDupla' : 'cobDuplaDentro', bom: false }
      default: return fora ? { chave: 'cobLigada', bom: true } : { chave: 'cobTrocada', bom: false }
    }
  },
  par: (e) => (e.parede === 'interior' ? [{ ...e, cobertura: 'fora' }, { ...e, cobertura: 'dentro' }] : ['exterior', 'termico'].includes(e.parede!) ? [{ ...e, cobertura: 'dentro' }, { ...e, cobertura: 'fora' }] : null),
}

// A laje da cobertura continua para fora da fachada, em pala ou por cima de um espaço não útil

const coberturaContinua: TipoLigacao = {
  id: 'coberturaContinua', grupo: 'coberturas', pagina: 19, situacoes: 30,
  eixos: (e) => {
    const p: Eixo = ['parede', ['exterior', 'interior', 'dupla', 'termico']]
    if (e.parede === 'termico') return [p, COBERTURA(e)]
    return [p, COBERTURA(e), VIGAS, ...(e.parede === 'dupla' && e.viga === 'com' ? [['faixa', ['fora', 'dentro']] as Eixo] : []), ['teto', ['sem', 'com']], isolamentoDe(e)]
  },
  ficha: (e) => {
    const fora = e.cobertura === 'fora', n = (e.viga === 'com' ? 1 : 0) + (e.teto === 'com' ? 2 : 0)
    switch (e.parede) {
      case 'termico': return fora ? 512 : 514
      case 'interior': return (fora ? [302, 313, 321, 323] : [301, 315, 325, 327])[n]
      case 'dupla': return e.viga === 'sem' ? (fora ? [299, 345] : [300, 347])[n / 2] : (e.faixa === 'fora' ? (fora ? [339, 351] : [343, 355]) : fora ? [337, 349] : [341, 353])[(n - 1) / 2]
      default: return (fora ? [306, 317, 329, 333] : [307, 319, 331, 335])[n]
    }
  },
  desenhar: (e, t) => {
    const a = fachada(e), { W, x1, i } = a, fim = W + 620, fora = e.cobertura === 'fora', bloco = e.parede === 'termico', com = bloco || e.viga === 'com', falso = e.teto === 'com', cima = porCima(fora), { R } = cima, sob = porBaixo(!fora, falso), ei = bloco ? FAIXA_BLOCO : i
    const pecas = [
      ...muro('Fachada', a, () => BASE, (j) => sobeDentro(a, { ...e, viga: com ? 'com' : 'sem' }, j)), laje('Laje', V, fim, 0, [[BETAO, h]]), ...(com ? viga(a, -VIGA, -h, bloco ? 'fora' : e.faixa, ei) : []),
      laje('Cobertura', V, fim, R, cima.camadas), laje('Por baixo da pala', V, 0, -h, [['reboco', 15]]), ...teto(a, e, sob, fim), rotura([V, -h - 15], [V, R]),
    ]
    const { bom } = coberturaContinua.explicar(e)
    const desenho = rematar({ nome: 'coberturaContinua', a, pecas, cima, sob, falso, comViga: com, textos: [['exterior', -400, -400], ['exterior', -400, R + 90], ['interior', W + 330, -670]],
      proprias: [['reboco', -330, -h - 7.5, -330, -h - 120], ...(com && bloco ? [['xps', x1 + ei / 2, -430, ESQ, -430] as [string, number, number, number, number]] : [])] }, t)
    return { desenho, marca: { zona: zonaDe(W, com ? -VIGA - 14 : -h - 14, 14), setas: bom ? fraca(W, [-200, -90]) : fora ? [[[W + 260, -110], [-260, -110]]] : [[[W + 220, -h - 210], [a.x2 - 40, -h - 50]], [[x1 + 60, -110], [-260, -110]]], corrente: -640, largura: W } }
  },
  explicar: (e) => {
    const fora = e.cobertura === 'fora'
    switch (e.parede) {
      case 'interior': return fora ? { chave: 'palaCorta', bom: false } : { chave: 'cobDentro', bom: true }
      case 'dupla': return { chave: fora ? 'palaDupla' : 'palaTrocada', bom: false }
      default: return { chave: fora ? 'palaFora' : 'palaTrocada', bom: false }
    }
  },
  par: (e) => (e.parede === 'interior' ? [{ ...e, cobertura: 'fora' }, { ...e, cobertura: 'dentro' }] : null),
}

// Platibanda

/** Capeamento em pedra, com pingadeira de 10 × 10 mm a 20 mm de cada extremidade. */
const capeamento = (x1: number, x2: number, y: number) => area('pedra-natural', [[x1, y], [x1 + 20, y], [x1 + 20, y + 10], [x1 + 30, y + 10], [x1 + 30, y], [x2 - 30, y], [x2 - 30, y + 10], [x2 - 20, y + 10], [x2 - 20, y], [x2, y], [x2, y + 30], [x1, y + 42]])

const coberturaPlatibanda: TipoLigacao = {
  id: 'coberturaPlatibanda', grupo: 'coberturas', pagina: 254, situacoes: 18,
  eixos: (e) => {
    const p: Eixo = ['parede', ['exterior', 'interior', 'dupla', 'termico', 'painel', 'aco']], fora = e.cobertura === 'fora'
    if (e.parede === 'aco') return [p, ['platibanda', ['volta', 'fora']]]
    if (e.parede === 'painel') return [p, ['painel', ['poliuretano']]]
    if (e.parede === 'termico') return [p, COBERTURA(e)]
    return [p, COBERTURA(e), ...(e.parede === 'interior' || !fora ? [] : [['platibanda', e.parede === 'dupla' ? ['sem', 'fora', 'dentro', 'volta'] : ['fora', 'volta']] as Eixo]), ...(e.parede === 'dupla' ? [] : [VIGAS]), isolamentoDe(e)]
  },
  ficha: (e) => {
    const fora = e.cobertura === 'fora', com = e.viga === 'com'
    switch (e.parede) {
      case 'painel': case 'aco': return 578
      case 'termico': return fora ? 517 : 519
      case 'interior': return fora ? (com ? 373 : 256) : com ? 375 : 258
      case 'dupla': return fora ? ({ volta: 274, sem: 268, dentro: 270, fora: 272 } as Record<string, number>)[e.platibanda!] : 276
      default: return !fora ? (com ? 381 : 265) : e.platibanda === 'volta' ? (com ? 377 : 263) : com ? 379 : 261
    }
  },
  desenhar: (e, t) => {
    const a = fachada(e), { f, k, W, x1, i } = a, fim = W + 620, painel = e.parede === 'painel', aco = e.parede === 'aco', bloco = e.parede === 'termico', leve = painel || aco, fora = leve || e.cobertura === 'fora', com = e.viga === 'com'
    const modo = aco ? e.platibanda! : leve ? 'sem' : bloco ? 'fora' : e.parede === 'interior' ? (fora ? 'dentro' : 'sem') : (e.platibanda ?? 'sem'), volta = modo === 'volta', g = volta || modo === 'dentro' ? 60 : 0, iso = aco ? 'eps' : 'xps'
    const faixa = bloco || (e.parede === 'dupla' && (volta || modo === 'fora')), ei = bloco ? FAIXA_BLOCO : i, b = painel ? f[2][1] : faixa ? x1 + ei : x1, x2 = painel ? f[2][1] : a.x2 + (aco ? 12 : 0)
    // Face de dentro da platibanda depois do isolamento, e topo dela
    const xi = x2 + g, H = P + (volta ? g : 0), cima = porCima(fora, aco ? ['osb', 22] : undefined), { R } = cima, sob: Material[] = aco ? [['gesso-cartonado', 13]] : porBaixo(!fora), chao = aco ? 22 : 0
    const pecas = [
      ...muro('Fachada', a, () => BASE, (j) => (painel ? (j < 3 ? P : -h) : aco && j === 2 ? P : j < k ? H : sobeDentro(a, e, j))), laje('Laje', b, fim, 0, [[aco ? 'la-mineral' : BETAO, h]]), ...(aco ? [perfil(b, h)] : []), ...(com ? viga(a, -VIGA, -h, undefined, 0) : []),
      ...(painel ? [] : aco ? [ret('la-mineral', x1, chao, a.x2, P), ret('osb', a.x2, chao, x2, P)] : [ret(BETAO, b, 0, x2, P)]), ...(faixa ? [ret('xps', x1, -h, b, H)] : []),
      ...(g ? [ret(iso, x2, chao, xi, H)] : []), ...(volta ? [ret(iso, aco ? f[1][1] : b, P, x2, H)] : []),
      ...(aco ? [laje('Base', x1, fim, cima.b, [['osb', 22]])] : [laje('Betonilha', xi, fim, cima.b, [['betonilha', 60]])]), laje('Impermeabilização', xi, fim, cima.m, [['membrana-betuminosa', 4]]), ret('membrana-betuminosa', xi, cima.m, xi + 4, H),
      laje('Cobertura', xi + 4, fim, R, cima.camadas.slice(0, -2)), ret('reboco-armado', xi + 4, R, xi + 12, H), ...teto(a, e, sob, fim), ret('argamassa', 0, H, xi + 12, H + 20), capeamento(-40, xi + 52, H + 20),
    ]
    const { bom } = coberturaPlatibanda.explicar(e), xs = Math.max(W, xi + 12)
    const desenho = rematar({
      nome: 'coberturaPlatibanda', a, pecas, cima, sob, estrutura: aco ? 'la-mineral' : BETAO, comViga: com, textos: [['exterior', -360, -400], ['exterior', xs + 330, H + 130], ['interior', W + 330, -640]],
      proprias: [['pedra-natural', painel ? 80 : b + 40, H + 40, painel ? 80 : b + 40, H + 140], ['argamassa', 4, H + 10, ESQ, H + 10], ['reboco-armado', xi + 8, H - 40, xs + 130, H - 40], ...(faixa ? [['xps', x1 + ei / 2, 100, ESQ, 100] as [string, number, number, number, number]] : []), ...(aco ? [['aco', x1 + 0.75, -100, ESQ, -100] as [string, number, number, number, number]] : [])],
    }, t)
    const topo = H + 62, zona: Ponto[] = [[-54, (com ? -VIGA : -h) - 14], ...(com ? [[W + 14, -VIGA - 14], [W + 14, -h - 14]] as Ponto[] : []), [xs + 54, -h - 14], [xs + 54, topo + 14], [-54, topo + 14]]
    const meio = (b + x2) / 2 + 20
    return { desenho, marca: { zona, setas: bom ? fraca(W, [-130, 60]) : [[[W + 230, -h - 190], [W - 40, -h - 20]], ...(e.parede === 'interior' || e.parede === 'dupla' ? [[[x2 - 30, -110], [-140, -110]] as Seta] : []), ...(modo === 'dentro' || volta ? [] : [[[meio, 130], [xi + 170, 270]] as Seta])], corrente: -640, largura: W } }
  },
  explicar: (e) => {
    const fora = e.cobertura === 'fora'
    switch (e.parede) {
      case 'aco': return e.platibanda === 'fora' ? { chave: 'platAcoFora', bom: false } : { chave: 'platAco', bom: true }
      case 'painel': return { chave: 'platPainel', bom: true }
      case 'termico': return { chave: fora ? 'platFora' : 'platTrocada', bom: false }
      case 'interior': return fora ? { chave: 'platCorta', bom: false } : { chave: 'platDentro', bom: true }
      case 'dupla': return { chave: !fora ? 'platDuplaDentro' : e.platibanda === 'volta' ? 'platDuplaVolta' : 'platDupla', bom: false }
      default: return !fora ? { chave: 'platTrocada', bom: false } : e.platibanda === 'volta' ? { chave: 'platVolta', bom: true } : { chave: 'platFora', bom: false }
    }
  },
  par: (e) => (e.parede === 'aco' ? [{ ...e, platibanda: 'fora' }, { ...e, platibanda: 'volta' }] : e.parede === 'interior' ? [{ ...e, cobertura: 'fora' }, { ...e, cobertura: 'dentro' }] : e.parede === 'exterior' ? [e.cobertura === 'dentro' ? e : { ...e, platibanda: 'fora' }, { ...e, cobertura: 'fora', platibanda: 'volta' }] : null),
}

export const coberturas: TipoLigacao[] = [cobertura, coberturaContinua, coberturaPlatibanda]
