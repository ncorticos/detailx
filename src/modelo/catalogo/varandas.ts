// Ligações entre fachada e varanda, em corte: varanda no ar, sobre espaço interior e sobre espaço não útil.
// x = 0 na face exterior da fachada; y = 0 no topo da laje, que continua para a varanda.
import { laje, ret, rotura } from '../modelos/pecasModelo'
import { BASE, ISOLAMENTO, ISOLAMENTO_CAIXA, ISOLAMENTO_FORA, LAJE, TOPO, VIGA, acabar, cotasPiso, dobra, fachada, muro, piso, soma, zonaDe, type Fachada, type Material } from './pavimentos'
import { BETAO } from './paredes'
import type { Eixo, Escolha, TipoLigacao } from '.'

/** Onde se corta a varanda e altura da viga invertida acima da laje. */
const V = -440, INVERTIDA = 200, FALSO = 400, h = LAJE
const isolamentoDe = (e: Escolha) => (e.parede === 'dupla' ? ISOLAMENTO_CAIXA : e.parede === 'interior' ? ISOLAMENTO : ISOLAMENTO_FORA)
const TETO: Eixo = ['teto', ['sem', 'com']], FAIXA: Eixo = ['faixa', ['fora', 'dentro']]
/** Chão da varanda, com ou sem isolamento por baixo da membrana. */
export const chaoVaranda = (isolamento = 0): Material[] => [['ceramico', 10], ['cimento-cola', 5], ['betonilha', 31], ['membrana-betuminosa', 4], ...(isolamento ? [['xps', isolamento] as Material] : [])]
/** A camada está no lugar da viga. */
export const naViga = ({ f, x1, x2 }: Fachada, j: number) => f[j][0] >= x1 - 0.01 && f[j][1] <= x2 + 0.01
/** Parede por cima da laje: o acabamento de fora começa no chão da varanda e a alvenaria por cima da viga invertida. */
const cima = (a: Fachada, e: Escolha, chao: number, piso = 0) => muro('Fachada de cima', a, (j) => (j === 0 ? chao : naViga(a, j) && e.viga === 'invertida' ? INVERTIDA : j === a.n ? piso : 0), () => TOPO)
/** Viga e a faixa de isolamento dela, se tiver. */
export function viga({ x1, x2 }: Fachada, y1: number, y2: number, faixa: string | undefined, i: number) {
  const b1 = faixa === 'fora' ? x1 + i : x1, b2 = faixa === 'dentro' ? x2 - i : x2
  return [ret(BETAO, b1, y1, b2, y2), ...(faixa === 'fora' ? [ret('xps', x1, y1, b1, y2)] : faixa === 'dentro' ? [ret('xps', b2, y1, x2, y2)] : [])]
}
const tetoFalso = (x1: number, x2: number, tirante: number) => [laje('Teto falso', x1, x2, -FALSO, [['gesso-cartonado', 13]]), ret('aco', tirante, -FALSO, tirante + 4, -h)]

// Varanda no ar: por cima e por baixo é exterior

const fachadaVaranda: TipoLigacao = {
  id: 'fachadaVaranda', grupo: 'varandas', pagina: 12, situacoes: 22,
  eixos: (e) => {
    const p: Eixo = ['parede', ['exterior', 'interior', 'dupla', 'termico']], v: Eixo = ['viga', ['com', 'invertida', 'sem']]
    switch (e.parede) {
      case 'termico': return [p, ['viga', ['com', 'sem']]]
      case 'interior': return [p, v, TETO, ISOLAMENTO]
      case 'dupla': return [p, v, ...(e.viga === 'sem' ? [] : [FAIXA]), TETO, ISOLAMENTO_CAIXA]
      default: return [p, ['corte', ['sem', 'com']], v, TETO, ISOLAMENTO_FORA]
    }
  },
  ficha: (e) => {
    const n = e.teto === 'com' ? 1 : 0, q = (o: Record<string, (number | null)[]>) => o[e.viga!][n]
    switch (e.parede) {
      case 'termico': return e.viga === 'com' ? 497 : 494
      case 'interior': return q({ com: [174, 176], invertida: [211, 213], sem: [173, 175] })
      case 'dupla': return q(e.faixa === 'dentro' ? { com: [184, 187], invertida: [219, null] } : { com: [185, 188], invertida: [221, null], sem: [183, 186] })
      default: return e.corte === 'com' ? null : q({ com: [179, 181], invertida: [215, 217], sem: [178, 180] })
    }
  },
  desenhar: (e, t) => {
    const a = fachada(e), { c, f, W, x1, i } = a, fim = W + 620, chao = chaoVaranda(), corte = e.corte === 'com', falso = e.teto === 'com', com = e.viga === 'com', sob: Material[] = falso ? [] : [['reboco', 15]]
    const faixa = e.parede === 'termico' && com ? 'fora' : e.faixa, ei = e.parede === 'termico' ? 40 : i
    const pecas = [
      ...cima(a, e, soma(chao)), ...muro('Fachada de baixo', a, () => BASE, (j) => (com && naViga(a, j) ? -VIGA : -h)),
      ...(corte ? [laje('Laje da varanda', V, f[1][0], 0, [[BETAO, h]]), ret('eps', f[1][0], -h, x1, 0), laje('Laje', x1, fim, 0, [[BETAO, h]])] : [laje('Laje', V, fim, 0, [[BETAO, h]])]),
      ...(com ? viga(a, -VIGA, -h, faixa, ei) : e.viga === 'invertida' ? viga(a, 0, INVERTIDA, faixa, ei) : []),
      laje('Por baixo da varanda', V, 0, -h, [c[0] as Material]), ...(falso ? tetoFalso(W, fim, W + 150) : [laje('Teto', W, fim, -h, sob)]), rotura([0, BASE], [W, BASE]),
    ]
    const desenho = acabar({
      nome: 'fachadaVaranda', a, pecas, piso: piso(), sob, estrutura: BETAO, h, fundo: falso ? FALSO + 13 : undefined, varanda: { camadas: chao, x: V, ate: f[0][1], fundo: h + c[0][1] },
      esquerda: [...(corte ? [['eps', f[1][0] + i / 2, -170, -h - 140] as [string, number, number, number]] : []), ...(e.parede === 'termico' && com ? [['xps', x1 + 20, -440] as [string, number, number]] : [])],
      baixo: falso ? [['aco', -300, W + 152], ['gesso-cartonado', -FALSO - 6.5]] : [], cotas: [...(com ? [-VIGA] : []), -h, ...cotasPiso(0)],
      textos: [['exterior', -400, 330], ['interior', W + 300, 330], ['exterior', -400, -480], ['interior', W + 100, -640]],
    }, t)
    return { desenho, marca: { zona: zonaDe(W, com ? -VIGA - 14 : -h - 14, e.viga === 'invertida' ? INVERTIDA + 14 : 14), setas: [[[W + 260, -130], [-260, -130]]], corrente: 300, largura: W } }
  },
  explicar: (e) => {
    switch (e.parede) {
      case 'termico': return { chave: 'varandaBloco', bom: false }
      case 'interior': return { chave: 'varandaDentro', bom: false }
      case 'dupla': return { chave: e.viga === 'sem' ? 'varandaDupla' : 'varandaFaixa', bom: false }
      default: return e.corte === 'com' ? { chave: 'varandaCorte', bom: true } : { chave: 'varandaCorta', bom: false }
    }
  },
  par: (e) => (e.parede === 'exterior' ? [{ ...e, corte: 'sem' }, { ...e, corte: 'com' }] : null),
}

// Varanda por cima de um espaço interior: a parede só existe no piso de cima

const varandaInterior: TipoLigacao = {
  id: 'varandaInterior', grupo: 'varandas', pagina: 13, situacoes: 15,
  eixos: (e) => {
    const p: Eixo = ['parede', ['exterior', 'interior', 'dupla', 'painel']], v: Eixo = ['viga', ['sem', 'invertida']]
    if (e.parede === 'painel') return [p, ['painel', ['poliuretano']]]
    return [p, ...(e.parede === 'exterior' ? [['varanda', ['sobre', 'sem']] as Eixo] : []), v, ...(e.parede === 'dupla' && e.viga === 'invertida' ? [FAIXA] : []), TETO, isolamentoDe(e)]
  },
  ficha: (e) => {
    const n = (e.viga === 'invertida' ? 2 : 0) + (e.teto === 'com' ? 1 : 0)
    switch (e.parede) {
      case 'painel': return 604
      case 'interior': return [226, 233, 229, 234][n]
      case 'dupla': return e.faixa === 'dentro' ? [231, 238][n - 2] : [228, 237, 232, 239][n]
      default: return e.varanda === 'sem' ? null : [227, 235, 230, 236][n]
    }
  },
  desenhar: (e, t) => {
    const a = fachada(e), { f, W, i } = a, fim = W + 620, painel = e.parede === 'painel', falso = e.teto === 'com', isolada = !painel && e.varanda !== 'sem', chao = chaoVaranda(isolada ? i : 0), alto = soma(chao)
    // No painel, o isolamento está por cima do teto falso, dos dois lados da parede
    const la = (x1: number, x2: number) => laje('Teto falso', x1, x2, -FALSO + 60, [['la-mineral', 60], ['gesso-cartonado', 13]]), tirante = (x: number) => ret('aco', x, -FALSO + 60, x + 4, -h)
    const pecas = [
      ...cima(a, e, alto), laje('Laje', V, fim, 0, [[BETAO, h]]), ...(e.viga === 'invertida' ? viga(a, 0, INVERTIDA, e.faixa, i) : []),
      ...(painel ? [...muro('Parede de baixo', a, () => BASE, () => -h), la(V, 0), la(W, fim), tirante(-270), tirante(W + 150), rotura([0, BASE], [W, BASE])]
        : falso ? [...tetoFalso(V, fim, W + 150), ret('aco', -270, -FALSO, -266, -h)] : [laje('Teto', V, fim, -h, [['reboco', 15]])]),
    ]
    const desenho = acabar({
      nome: 'varandaInterior', a, pecas, piso: piso(), sob: painel || falso ? [] : [['reboco', 15]], estrutura: BETAO, h, fundo: painel || falso ? FALSO + 13 : undefined, varanda: { camadas: chao, x: V, ate: f[0][1], cotas: isolada ? [0, i] : [] },
      baixo: painel ? [['aco', -270, W + 152], ['la-mineral', -370]] : falso ? [['aco', -300, W + 152], ['gesso-cartonado', -FALSO - 6.5]] : [], cotas: [-h, ...cotasPiso(0)],
      textos: [['exterior', -400, 330], ['interior', W + 300, 330], ['interior', -400, painel || falso ? -580 : -h - 230], ...(painel ? [['interior', W + 100, -640] as ['interior', number, number]] : [])],
    }, t)
    return { desenho, marca: { zona: zonaDe(W, -h - 14, e.viga === 'invertida' ? INVERTIDA + 14 : 14), setas: [[[W + 180, -110], [-120, 215]]], corrente: 300, largura: W } }
  },
  explicar: (e) => {
    switch (e.parede) {
      case 'painel': return { chave: 'varandaPainel', bom: false }
      case 'interior': return { chave: 'varandaSobeDentro', bom: false }
      case 'dupla': return { chave: 'varandaSobeDupla', bom: false }
      default: return e.varanda === 'sem' ? { chave: 'varandaSem', bom: false } : { chave: 'varandaLigada', bom: true }
    }
  },
  par: (e) => (e.parede === 'exterior' ? [{ ...e, varanda: 'sem' }, { ...e, varanda: 'sobre' }] : null),
}

// Varanda por cima de um espaço não útil

const varandaNaoUtil: TipoLigacao = {
  id: 'varandaNaoUtil', grupo: 'varandas', pagina: 11, situacoes: 9,
  eixos: (e) => {
    const p: Eixo = ['parede', ['exterior', 'interior', 'dupla']], v: Eixo = ['viga', ['sem', 'invertida']]
    if (e.parede === 'dupla') return [p, v, ...(e.viga === 'invertida' ? [FAIXA] : []), ISOLAMENTO_CAIXA]
    return [p, v, ['pavimento', ['dentro', 'sem']], ...(e.parede === 'exterior' && e.viga === 'sem' && e.pavimento === 'dentro' ? [['sob', ['enu', 'fora']] as Eixo] : []), isolamentoDe(e)]
  },
  ficha: (e) => {
    const inv = e.viga === 'invertida'
    if (e.parede === 'dupla') return !inv ? 167 : e.faixa === 'dentro' ? 170 : 171
    if (e.parede === 'interior') return e.pavimento === 'sem' ? null : inv ? 165 : 163
    return e.sob === 'fora' ? 456 : inv ? (e.pavimento === 'sem' ? null : 169) : e.pavimento === 'sem' ? 438 : 168
  },
  desenhar: (e, t) => {
    const a = fachada(e), { f, n, W, x1, x2, i } = a, fim = W + 620, chao = chaoVaranda(), isolado = e.pavimento !== 'sem', dobrado = dobra(e) && isolado, comParede = e.sob === 'fora'
    const pecas = [
      ...cima(a, e, soma(chao), dobrado ? i : 0), laje('Laje', V, fim, 0, [[BETAO, h]]), ...(e.viga === 'invertida' ? viga(a, 0, INVERTIDA, e.faixa, i) : []),
      // Em 456, a parede de baixo separa o exterior do espaço não útil e não tem isolamento
      ...(comParede ? [ret('reboco', x1 - 15, BASE, x1, -h), ret(a.c[a.k][0]!, x1, BASE, x2, -h), ret('reboco', x2, BASE, W, -h), laje('Por baixo da varanda', V, x1 - 15, -h, [['reboco', 15]]), laje('Teto', W, fim, -h, [['reboco', 15]]), rotura([x1 - 15, BASE], [W, BASE])]
        : [laje('Teto', V, fim, -h, [['reboco', 15]])]),
    ]
    const desenho = acabar({
      nome: 'varandaNaoUtil', a, pecas, piso: piso(isolado ? i : 0), sob: [['reboco', 15]], estrutura: BETAO, h, xi: isolado ? (dobrado ? f[n][0] : W) : undefined, varanda: { camadas: chao, x: V, ate: f[0][1] }, cotas: [-h, ...cotasPiso(isolado ? i : 0)],
      textos: [['exterior', -400, 330], ['interior', W + 300, 385], ...(comParede ? [['exterior', -400, -480], ['naoUtil', W + 130, -640]] as ['exterior' | 'naoUtil', number, number][] : [['naoUtil', -400, -h - 230] as ['naoUtil', number, number]])],
    }, t)
    const bom = varandaNaoUtil.explicar(e).bom
    return { desenho, marca: { zona: zonaDe(W, -h - 29, e.viga === 'invertida' ? INVERTIDA + 14 : 14), setas: bom ? [[[W + 210, 260], [-200, -h - 90]]] : [[[W + 210, 260], [x1 + 90, -80]], [[x1 + 40, -110], [-260, -110]]], corrente: 300, largura: W } }
  },
  explicar: (e) => (e.pavimento === 'sem' ? { chave: 'enuSem', bom: false } : e.parede === 'interior' ? { chave: 'enuDentro', bom: true } : { chave: e.parede === 'dupla' ? 'varandaEnuDupla' : 'varandaEnu', bom: false }),
  par: (e) => (e.parede === 'interior' ? [{ ...e, pavimento: 'sem' }, { ...e, pavimento: 'dentro' }] : null),
}

export const varandas: TipoLigacao[] = [fachadaVaranda, varandaInterior, varandaNaoUtil]
