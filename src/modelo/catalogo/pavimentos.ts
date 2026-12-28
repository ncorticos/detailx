// Ligações entre fachada e pavimento, em corte: térreo, sobre o exterior, intermédio, recuado e sobre espaço não útil.
// x = 0 na face exterior da fachada; y = 0 no topo da laje ou da estrutura do pavimento.
import type { Textos } from '../../textos/pt'
import type { Objeto } from '../tipos'
import { area, cotasV, etiqueta, laje, montar, parede, ret, rotura, texto } from '../modelos/pecasModelo'
import { BETAO, BLOCO, ESQ, MADEIRA, PRODUTOS, camadasDe, cotasFachada, etiquetas, faces, largura } from './paredes'
import type { Eixo, Escolha, MarcaSituacao, NomeLigacao, TipoLigacao } from '.'

export type Material = [materialId: string, espessura: number]
type P = [x: number, y: number]
export const TOPO = 450, LAJE = 200, VIGA = 500, BASE = -780
export const soma = (c: Material[]) => c.reduce((s, q) => s + q[1], 0)
export const ISOLAMENTO: Eixo = ['isolamento', ['40', '60', '80', '100'], '60'], ISOLAMENTO_FORA: Eixo = ['isolamento', ['40', '60', '80', '100'], '80'], ISOLAMENTO_CAIXA: Eixo = ['isolamento', ['30', '40', '50', '60'], '40']
const isolamentoDe = (e: Escolha) => (e.parede === 'dupla' ? ISOLAMENTO_CAIXA : e.parede === 'interior' ? ISOLAMENTO : ISOLAMENTO_FORA)

/** Fachada: camadas, faces, primeira camada resistente (`k`) e faces dela. Na parede dupla, `x2` é a face de dentro do pano interior. */
export function fachada(e: Escolha) {
  const c = camadasDe({ caixa: 'parcial', ...e, isolamento: e.isolamento ?? '60' }), f = faces(c), n = c.length - 1
  const k = c.findIndex(([m]) => ['tijolo', 'tijolo-macico', 'bloco-betao', 'bloco-leve', 'pedra', ...Object.keys(PRODUTOS), BETAO, 'la-mineral', 'pir', MADEIRA].includes(m!) || (e.parede === 'painel' && m === 'cortica'))
  return { c, f, n, k, W: largura(c), x1: f[k][0], x2: e.parede === 'dupla' || e.bloco === 'isolado' ? f[n - 1][1] : f[k][1], i: Number(e.isolamento ?? 60) }
}
export type Fachada = ReturnType<typeof fachada>
/** Camadas da fachada, cada uma entre as suas alturas; as que têm as mesmas ficam no mesmo elemento. */
export function muro(nome: string, { c, f }: Fachada, de: (j: number) => number, ate: (j: number) => number): Objeto[] {
  const r: { x: number; y1: number; y2: number; camadas: Material[]; fim: number }[] = []
  c.forEach(([m, esp], j) => {
    const y1 = de(j), y2 = ate(j), u = r[r.length - 1]
    if (m === null || y2 - y1 < 0.01) return
    if (u && u.fim === j && u.y1 === y1 && u.y2 === y2) { u.camadas.push([m, esp]); u.fim++ } else r.push({ x: f[j][0], y1, y2, camadas: [[m, esp]], fim: j + 1 })
  })
  return r.map((q) => parede(nome, q.x, q.y1, q.y2, q.camadas))
}
/** Perfil em C na ponta de um pavimento de aço leve. */
export const perfil = (x: number, h: number) => area('aco', [[x, -h], [x + 50, -h], [x + 50, 1.5 - h], [x + 1.5, 1.5 - h], [x + 1.5, -1.5], [x + 50, -1.5], [x + 50, 0], [x, 0]])

interface Corte {
  nome: NomeLigacao; a: Fachada; pecas: Objeto[]
  /** Camadas por cima e por baixo da estrutura, de cima para baixo. */
  piso: Material[]; sob: Material[]; estrutura: string; h: number
  /** Onde começa o isolamento do piso, se dobrar com o da parede. */
  xi?: number
  /** Etiquetas à esquerda e em baixo, se o material ainda não tiver uma. */
  esquerda?: [materialId: string, x: number, y: number, ate?: number][]; baixo?: [materialId: string, y: number, x?: number][]
  cotas: number[]; textos: [texto: keyof Textos['modelos']['textos'], x: number, y: number][]; semParede?: boolean; semRodape?: boolean; fundo?: number
  /** Chão da varanda, do lado de fora: vai do corte, em `x`, até à parede. */
  varanda?: { camadas: Material[]; x: number; ate: number; cotas?: number[]; /** Até onde desce a linha de rotura, se não for como do lado de dentro. */ fundo?: number }
}
/** Junta o piso, as roturas, as cotas, os textos e as etiquetas, que são iguais em todos. */
export function acabar(o: Corte, t: Textos) {
  const { W, c } = o.a, fim = W + 620, T = soma(o.piso), D = o.h + soma(o.sob), vistos = new Set<string>(), novo = (m: string) => !vistos.has(m) && !!vistos.add(m), y = (l: Material[], n: number) => soma(l.slice(0, n)) + l[n][1] / 2
  const iso = o.xi !== undefined ? o.piso[o.piso.length - 1] : null, corrente = iso ? o.piso.slice(0, -1) : o.piso, X = (n: number) => W + 340 + n * 80, x0 = o.semParede ? -500 : W
  const paredes = o.semParede ? etiquetas(c, -o.h - 230, vistos) : etiquetas(c, TOPO - 25, vistos)
  const acima = o.piso.map(([m], n): [string, number] => [m, T - y(o.piso, n)]).filter(([m]) => novo(m)), abaixo = ([[o.estrutura, -o.h / 2], ...o.sob.map(([m], n) => [m, -o.h - y(o.sob, n)]), ...(o.baixo ?? [])] as [string, number, number?][])
  const v = o.varanda, tv = v ? soma(v.camadas) : 0, naVaranda = (v?.camadas ?? []).map(([m], n): [string, number] => [m, tv - y(v!.camadas, n)]).filter(([m]) => novo(m))
  const esquerda = (o.esquerda ?? []).filter(([m]) => novo(m)), emBaixo = abaixo.filter(([m]) => novo(m))
  return montar(t.catalogo.lista[o.nome].nome, 10, [
    ...o.pecas, laje('Pavimento', x0, fim, T, corrente), ...(iso ? [laje('Isolamento do pavimento', o.xi!, fim, iso[1], [iso])] : []), ...(o.semParede || o.semRodape ? [] : [ret('madeira', W, T, W + 15, T + 80)]),
    ...(o.semParede ? [rotura([-500, -D], [-500, T])] : [rotura([0, TOPO], [W, TOPO]), ...cotasFachada(c, TOPO)]), rotura([fim, -(o.fundo ?? D)], [fim, T]),
    ...cotasV(fim + 75, fim, o.cotas), ...o.textos.map(([x, a, b]) => texto(t.modelos.textos[x], a, b)),
    ...paredes, ...acima.map(([, v], n) => etiqueta(X(n), v, X(n), T + 130)), ...emBaixo.map(([, v, x], n) => etiqueta(x ?? X(n), v, x ?? X(n), -(o.fundo ?? D) - 130)),
    ...esquerda.map(([, x, y, ate = y]) => etiqueta(x, y, ESQ, ate)),
    ...(v ? [laje('Chão da varanda', v.x, v.ate, tv, v.camadas), rotura([v.x, -(v.fundo ?? o.fundo ?? D)], [v.x, tv]), ...(v.cotas?.length ? cotasV(v.x - 75, v.x, v.cotas) : []), ...naVaranda.map(([, q], n) => etiqueta(v.x + 35 + n * 75, q, v.x + 35 + n * 75, tv + 110))] : []),
  ])
}
export const zonaDe = (W: number, y1: number, y2: number): P[] => [[-14, y1], [W + 14, y1], [W + 14, y2], [-14, y2]]
/** Piso corrente sobre laje de betão, com isolamento por baixo da betonilha ou não. */
export const piso = (isolamento = 0): Material[] => [['madeira', 14], ['betonilha', 60], ...(isolamento ? [['xps', isolamento] as Material] : [])]
export const cotasPiso = (i: number) => (i ? [0, i, i + 60] : [0, 60])
/** O isolamento da parede é por dentro e encontra o do piso: o acabamento só começa por cima dele. */
export const dobra = (e: Escolha) => e.parede === 'interior' || e.parede === 'aco'

// Pavimento térreo

const terreo: TipoLigacao = {
  id: 'terreo', grupo: 'pavimentos', pagina: 14, situacoes: 4,
  eixos: (e) => {
    const p: Eixo = ['parede', ['exterior', 'interior', 'dupla', 'painel', 'aco']]
    if (e.parede === 'painel') return [p, ['painel', ['madeira', 'cortica', 'lamelada', 'poliuretano']]]
    return [p, ['chao', e.parede === 'aco' ? ['sob', 'sem'] : e.parede === 'interior' || e.parede === 'dupla' ? ['sobre', 'sem'] : ['sem', 'sobre', 'volta']], ...(e.parede === 'aco' ? [] : [isolamentoDe(e)])]
  },
  ficha: (e) => (e.parede === 'aco' || e.painel === 'poliuretano' ? 584 : e.parede === 'painel' ? 614 : e.parede === 'interior' ? (e.chao === 'sobre' ? 431 : null) : e.parede === 'exterior' && e.chao === 'sem' ? 446 : null),
  desenhar: (e, t) => {
    const a = fachada(e), { f, k, n, W, x1, x2, i } = a, fim = W + 620, chao = -120, h = 150, pir = e.painel === 'poliuretano', madeira = e.parede === 'painel' && !pir, aco = e.parede === 'aco'
    const sobre = e.chao === 'sobre' || madeira, sob = pir || e.chao === 'sob', dobrado = dobra(e) && sobre
    // Laje de fundação com o isolamento à volta, ou laje térrea com sapata corrida
    const s1 = pir ? f[1][0] + 60 : madeira ? 0 : aco ? f[1][1] : x1, s2 = madeira || aco ? s1 + 200 : x2, fundo = -h - (sob ? 60 : 0) - (madeira ? 0 : 150)
    const desce = (j: number) => (madeira || pir || j >= k || (aco && j === 2) ? 0 : aco && j === 1 ? -500 : chao)
    const pecas = [
      ...muro('Fachada', a, (j) => (dobrado && j === n ? i : desce(j)), () => TOPO),
      ...(pir ? [laje('Laje', s1, fim, 0, [[BETAO, h]]), ret('xps', f[1][0], -h - 60, s1, 0), laje('Isolamento por baixo da laje', s1, fim, -h, [['xps', 60]]), ret('brita', f[1][0], fundo, fim, -h - 60)]
        : [laje('Laje', s2, fim, 0, [[BETAO, h]]), ret(BETAO, s1, -500, s2, 0), ...(sob ? [laje('Isolamento por baixo da laje', s2, fim, -h, [['xps', 60]])] : []), ...(madeira ? [] : [ret('brita', s2, fundo, fim, -h - (sob ? 60 : 0))])]),
      ...(e.chao === 'volta' ? [ret('xps', f[1][0], -500, x1, chao)] : []),
      // Uma só peça, para não se ver a junta entre bocados de terreno
      pir ? area('terreno', [[-420, chao], [f[1][0], chao], [f[1][0], fundo], [fim, fundo], [fim, fundo - 120], [-420, fundo - 120]])
        : ((x) => area('terreno', [[-420, chao], [x, chao], [x, -500], [s2, -500], [s2, fundo], [fim, fundo], [fim, -620], [-420, -620]]))(aco || e.chao === 'volta' ? f[1][0] : s1),
    ]
    const iso = sobre ? (madeira ? 60 : i) : 0, desenho = acabar({
      nome: 'terreo', a, pecas, piso: madeira ? [['madeira', 22], ['xps', 60]] : piso(iso), sob: sob ? [['xps', 60]] : [], estrutura: BETAO, h, xi: sobre ? (dobrado ? f[n][0] : W) : undefined,
      baixo: [...(madeira ? [] : [['brita', fundo + 75] as [string, number]]), ['terreno', fundo - 60]], esquerda: e.chao === 'volta' ? [['xps', (f[1][0] + x1) / 2, -400]] : [], fundo: pir ? -fundo + 120 : 620, cotas: [...(sob ? [-h - 60] : []), -h, ...(madeira ? [0, 60] : cotasPiso(iso))],
      textos: [['exterior', -330, 60], ['interior', W + 300, 330]],
    }, t)
    return { desenho, marca: { zona: zonaDe(W, pir ? -h - 74 : -h - 14, 14), setas: [[[W + 110, 260], [-90, -80]]], corrente: 300, largura: W } }
  },
  explicar: (e) => (e.painel === 'poliuretano' ? { chave: 'terreoLaje', bom: true } : e.parede === 'painel' ? { chave: 'terreoMadeira', bom: true } : e.parede === 'aco' ? (e.chao === 'sob' ? { chave: 'terreoVolta', bom: true } : { chave: 'terreoSem', bom: false })
    : e.chao === 'sem' ? { chave: 'terreoSem', bom: false } : e.parede === 'interior' ? { chave: 'terreoDentro', bom: true } : e.parede === 'dupla' ? { chave: 'terreoDupla', bom: false } : e.chao === 'volta' ? { chave: 'terreoVolta', bom: true } : { chave: 'terreoCorta', bom: false }),
  par: (e) => (e.parede === 'interior' ? [{ ...e, chao: 'sem' }, { ...e, chao: 'sobre' }] : e.parede === 'exterior' ? [{ ...e, chao: e.chao === 'sobre' ? 'sobre' : 'sem' }, { ...e, chao: 'volta' }] : e.parede === 'aco' ? [{ ...e, chao: 'sem' }, { ...e, chao: 'sob' }] : null),
}

// Pavimento sobre o exterior

const sobreExterior: TipoLigacao = {
  id: 'sobreExterior', grupo: 'pavimentos', pagina: 8, situacoes: 8,
  eixos: (e) => {
    const p: Eixo = ['parede', ['exterior', 'interior', 'dupla', 'painel', 'aco']]
    return e.parede === 'painel' || e.parede === 'aco' ? [p] : [p, ['pavimento', e.parede === 'interior' ? ['dentro', 'fora'] : ['fora', 'dentro']], isolamentoDe(e)]
  },
  ficha: (e) => (e.parede === 'painel' ? 625 : e.parede === 'aco' ? 594 : ({ exterior: { fora: 94, dentro: 96 }, interior: { fora: 89, dentro: 91 }, dupla: { fora: 99, dentro: 101 } } as Record<string, Record<string, number>>)[e.parede!][e.pavimento!]),
  desenhar: (e, t) => {
    const madeira = e.parede === 'painel', a = fachada(madeira ? { ...e, painel: 'madeira' } : e), { f, k, n, W, x1, i } = a, fim = W + 620, aco = e.parede === 'aco', dentro = e.pavimento === 'dentro'
    const h = madeira ? 140 : LAJE, estrutura = madeira || aco ? 'la-mineral' : BETAO, dobrado = dobra(e) && dentro
    const sob: Material[] = madeira ? [['osb', 12], ['madeira', 20]] : aco ? [['osb', 12], ['eps', 60], ['reboco-armado', 8]] : dentro ? [['reboco', 15]] : [['cortica', i], ['reboco-armado', 8]]
    // As camadas de fora dobram por baixo: a última desce até ao fundo e cada uma encontra a sua
    const desce = (j: number) => -h - soma(sob.slice(0, Math.max(0, sob.length - j)))
    const pecas = [
      ...muro('Fachada', a, (j) => (j < k ? desce(j) : dobrado && j === n ? i : 0), () => TOPO),
      ...(madeira ? [ret(MADEIRA, x1, -h, x1 + 140, 0), laje('Estrutura', x1 + 140, fim, 0, [[estrutura, h]])] : [laje('Laje', x1, fim, 0, [[estrutura, h]])]), ...(aco ? [perfil(x1, h)] : []),
      ...sob.map(([m, esp], s) => laje('Por baixo da laje', f[Math.min(sob.length - 1 - s, k - 1)][1], fim, -h - soma(sob.slice(0, s)), [[m, esp]])),
    ]
    const desenho = acabar({
      nome: 'sobreExterior', a, pecas, piso: madeira || aco ? [['madeira', 14], ['osb', 22]] : piso(dentro ? i : 0), sob, estrutura, h, xi: dentro ? (dobrado ? f[n][0] : W) : undefined,
      esquerda: madeira ? [[MADEIRA, x1 + 70, -40]] : aco ? [['aco', x1 + 0.75, -40]] : [], cotas: [...(dentro || madeira ? [] : aco ? [-h - 72] : [-h - i]), -h, ...(madeira || aco ? [0, 36] : cotasPiso(dentro ? i : 0))],
      textos: [['exterior', -330, 60], ['interior', W + 300, 330], ['exterior', W + 60, -h - 330]],
    }, t)
    return { desenho, marca: { zona: zonaDe(W, desce(0) - 14, 14), setas: [[[W + 210, 260], [-110, -h - 120]]], corrente: 300, largura: W } }
  },
  explicar: (e) => {
    if (e.parede === 'painel') return { chave: 'pisoMadeira', bom: true }
    if (e.parede === 'aco') return { chave: 'pisoAco', bom: true }
    if (e.parede === 'dupla') return { chave: 'pisoDupla', bom: false }
    return (e.parede === 'exterior') === (e.pavimento === 'fora') ? { chave: e.parede === 'exterior' ? 'pisoVolta' : 'pisoDentro', bom: true } : { chave: 'pisoTrocado', bom: false }
  },
  par: (e) => (e.parede === 'exterior' ? [{ ...e, pavimento: 'dentro' }, { ...e, pavimento: 'fora' }] : e.parede === 'interior' ? [{ ...e, pavimento: 'fora' }, { ...e, pavimento: 'dentro' }] : null),
}

// Pavimento intermédio

const intermedio: TipoLigacao = {
  id: 'intermedio', grupo: 'pavimentos', pagina: 9, situacoes: 22,
  eixos: (e) => {
    const p: Eixo = ['parede', ['exterior', 'interior', 'dupla', 'termico', 'painel', 'aco']], viga: Eixo = ['viga', ['com', 'sem']], teto: Eixo = ['teto', ['sem', 'com']]
    switch (e.parede) {
      case 'painel': return [p, ['painel', ['madeira', 'cortica', 'lamelada', 'poliuretano']]]
      case 'aco': return [p]
      case 'termico': return [p, viga, BLOCO, ['capoto', ['sem', 'com']], ...(e.capoto === 'com' ? [ISOLAMENTO] : [])]
      case 'interior': return [p, viga, teto, ISOLAMENTO]
      case 'dupla': return [p, viga, ['topo', e.viga === 'com' ? ['fora', 'dentro', 'sem'] : ['sem', 'fora']], teto, ISOLAMENTO_CAIXA]
      default: return [p, viga, ['topo', ['continuo', 'sem']], teto, ISOLAMENTO_FORA]
    }
  },
  ficha: (e) => {
    const n = (e.viga === 'com' ? 2 : 0) + (e.teto === 'com' ? 1 : 0)
    switch (e.parede) {
      case 'painel': return e.painel === 'poliuretano' ? 582 : 608
      case 'aco': return 582
      case 'termico': return e.capoto === 'com' ? (e.bloco === 'isolado' ? (e.viga === 'com' ? 537 : 535) : null) : e.viga === 'com' ? 484 : 480
      case 'interior': return [104, 115, 109, 113][n]
      case 'dupla': return e.viga === 'com' ? (e.topo === 'fora' ? [125, 129] : e.topo === 'dentro' ? [124, 128] : [null, null])[n - 2] : (e.topo === 'fora' ? [123, 127] : [122, 126])[n]
      default: return e.topo === 'sem' ? null : [107, 117, 111, 118][n]
    }
  },
  desenhar: (e, t) => {
    const a = fachada(e), { f, k, W, x1, x2, i } = a, fim = W + 620, pir = e.painel === 'poliuretano', madeira = e.parede === 'painel' && !pir, aco = e.parede === 'aco', viga = e.viga === 'com', h = LAJE, H = viga ? VIGA : h
    const estrutura = madeira ? MADEIRA : aco ? 'la-mineral' : BETAO, falso = e.teto === 'com'
    // Faixa de isolamento no topo da laje: material, início e fim
    const faixa: [string, number, number] | null = e.topo === 'fora' ? ['xps', x1, x1 + i] : e.parede === 'termico' ? ['xps', x1, x1 + 40] : madeira ? (e.painel === 'lamelada' ? ['la-mineral', 60, 100] : [e.painel === 'cortica' ? 'cortica' : 'la-mineral', x1, x1 + 40]) : null
    const s1 = faixa ? faixa[2] : pir ? f[2][1] : e.topo === 'sem' ? f[0][1] : x1, passa = (j: number) => j < k && !(e.topo === 'sem' && j > 0) || (pir && j < 3), v2 = e.topo === 'dentro' ? x2 - i : x2
    // Atrás da viga continuam as camadas que lhe ficam por dentro
    const atras = (j: number) => f[j][0] >= x2 - 0.01
    const sob: Material[] = madeira || falso ? [] : aco ? [['gesso-cartonado', 13]] : [['reboco', 15]]
    const pecas = [
      ...muro('Fachada de cima', a, (j) => (passa(j) ? -H : 0), () => TOPO), ...muro('Fachada de baixo', a, () => BASE, (j) => (passa(j) ? -H : atras(j) ? -h : -H)),
      laje('Laje', s1, fim, 0, [[estrutura, h]]), ...(viga ? [ret(BETAO, s1, -VIGA, v2, -h)] : []), ...(e.topo === 'dentro' ? [ret('xps', v2, -VIGA, x2, -h)] : []),
      ...(faixa ? [ret(faixa[0], faixa[1], -H, faixa[2], 0)] : []), ...(e.painel === 'lamelada' ? [ret(MADEIRA, 0, -h, 60, 0)] : []), ...(aco ? [perfil(s1, h)] : []),
      ...(sob.length ? [laje('Teto', W, fim, -h, sob)] : []), ...(falso ? [laje('Teto falso', W, fim, -400, [['gesso-cartonado', 13]]), ret('aco', W + 150, -400, W + 154, -h)] : []),
      rotura([0, BASE], [W, BASE]),
    ]
    const desenho = acabar({
      nome: 'intermedio', a, pecas, piso: madeira ? [['madeira', 22], ['la-mineral', 60], ['osb', 22]] : aco ? [['madeira', 14], ['osb', 22]] : piso(), sob, estrutura, h, fundo: falso ? 413 : undefined,
      esquerda: [...(faixa ? [[faixa[0], (faixa[1] + faixa[2]) / 2, -40] as [string, number, number]] : []), ...(aco ? [['aco', s1 + 0.75, -40] as [string, number, number]] : [])],
      baixo: falso ? [['aco', -300, W + 152], ['gesso-cartonado', -406.5]] : [], cotas: [...(viga ? [-VIGA] : []), -h, 0, ...(madeira ? [22, 82] : aco ? [36] : [60])],
      textos: [['exterior', -330, 60], ['interior', W + 300, 330], ['interior', W + 100, -640]],
    }, t)
    return { desenho, marca: { zona: zonaDe(W, -H - 14, 14), setas: [[[W + 260, -130], [-160, -130]]], corrente: 300, largura: W } }
  },
  explicar: (e) => {
    switch (e.parede) {
      case 'painel': return { chave: e.painel === 'poliuretano' ? 'lajePainel' : 'pisoMadeira', bom: true }
      case 'aco': return { chave: 'pisoAco', bom: true }
      case 'termico': return { chave: 'lajeBloco', bom: true }
      case 'interior': return { chave: 'lajeCorta', bom: false }
      case 'dupla': return { chave: e.topo === 'fora' ? 'lajeFaixa' : e.topo === 'dentro' ? 'vigaDentro' : 'lajeSem', bom: false }
      default: return e.topo === 'sem' ? { chave: 'lajeSem', bom: false } : { chave: 'lajeContinua', bom: true }
    }
  },
  par: (e) => (e.parede === 'exterior' ? [{ ...e, topo: 'sem' }, { ...e, topo: 'continuo' }] : null),
}

// Piso que avança para o exterior: a parede só existe no piso de baixo

const recuado: TipoLigacao = {
  id: 'recuado', grupo: 'pavimentos', pagina: 598, situacoes: 1,
  eixos: (e) => [['parede', ['aco', 'exterior', 'dupla']], ...(e.parede === 'aco' || !e.parede ? [] : [['pavimento', ['fora', 'sem']] as Eixo, isolamentoDe(e)])],
  ficha: (e) => (e.parede === 'aco' ? 599 : null),
  desenhar: (e, t) => {
    const a = fachada(e), { f, k, W, x1, i } = a, fim = W + 620, aco = e.parede === 'aco', dupla = e.parede === 'dupla', h = LAJE, sem = e.pavimento === 'sem'
    const fora: Material[] = aco ? [['osb', 12], ['eps', 60], ['reboco-armado', 8]] : sem ? [dupla ? ['reboco', 15] : ['reboco-armado', 8]] : [['cortica', i], ['reboco-armado', 8]], dentro: Material[] = aco ? [['gesso-cartonado', 13]] : [['reboco', 15]], n = fora.length
    const sobe = (j: number) => (sem ? -h - (j ? 0 : fora[0][1]) : -h - soma(fora.slice(0, n - j)))
    const pecas = [
      ...muro('Fachada', a, () => BASE, (j) => (j < k ? sobe(j) : -h)), laje('Laje', -500, fim, 0, [[aco ? 'la-mineral' : BETAO, h]]), ...(aco ? [perfil(x1, h)] : []),
      ...fora.map(([m, esp], s) => laje('Por baixo da laje', -500, f[Math.min(n - 1 - s, k - 1)][1], -h - soma(fora.slice(0, s)), [[m, esp]])), laje('Teto', W, fim, -h, dentro), rotura([0, BASE], [W, BASE]),
    ]
    const desenho = acabar({
      nome: 'recuado', a, pecas, piso: aco ? [['madeira', 14], ['osb', 22]] : piso(), sob: dentro, estrutura: aco ? 'la-mineral' : BETAO, h, semParede: true,
      cotas: [-h, 0, aco ? 36 : 60], textos: [['interior', W + 100, 330], ['exterior', -400, -h - 420], ['interior', W + 300, -h - 420]],
    }, t)
    if (aco) desenho.objetos.push(etiqueta(x1 + 0.75, -60, x1 + 0.75, 170))
    // Na parede dupla, o que está por baixo da laje não se repete na parede
    if (dupla && !sem) desenho.objetos.push(...fora.map(([, esp], s) => { const y = -h - soma(fora.slice(0, s)) - esp / 2, x = -330 + s * 75; return etiqueta(x, y, x, -h - soma(fora) - 110) }))
    return { desenho, marca: { zona: zonaDe(W, -h - soma(fora) - 14, 14), setas: [[[W + 60, 230], [-220, -h - 260]]], corrente: -650, largura: W } }
  },
  explicar: (e) => (e.pavimento === 'sem' ? { chave: 'recuadoSem', bom: false } : e.parede === 'dupla' ? { chave: 'recuadoDupla', bom: false } : { chave: 'recuadoVolta', bom: true }),
  par: (e) => (e.parede === 'exterior' ? [{ ...e, pavimento: 'sem' }, { ...e, pavimento: 'fora' }] : null),
}

// Pavimento sobre espaço não útil

const sobreNaoUtil: TipoLigacao = {
  id: 'sobreNaoUtil', grupo: 'pavimentos', pagina: 10, situacoes: 15,
  eixos: (e) => {
    const p: Eixo = ['parede', ['exterior', 'interior', 'dupla', 'termico', 'aco']], laje_: Eixo = ['pavimento', ['fora', 'dentro']]
    switch (e.parede) {
      case 'aco': return [p]
      case 'termico': return [p, ['pavimento', ['fora', 'dentro', 'sem']], BLOCO, ['capoto', ['sem', 'com']], ...(e.pavimento === 'sem' && e.capoto === 'sem' ? [] : [ISOLAMENTO])]
      case 'interior': return [p, ['pavimento', ['dentro', 'fora']], ISOLAMENTO]
      case 'dupla': return [p, laje_, ['baixo', ['betao', 'forra']], ISOLAMENTO_CAIXA]
      default: return [p, ['descida', ['continuo', 'para']], e.descida === 'para' ? laje_ : ['pavimento', ['fora', 'dentro', 'dobra']], ISOLAMENTO_FORA]
    }
  },
  ficha: (e) => {
    const q = (o: Record<string, number>) => o[e.pavimento!] ?? null
    switch (e.parede) {
      case 'aco': return 586
      case 'termico': return e.capoto === 'com' && e.bloco !== 'isolado' ? null : q(e.capoto === 'com' ? { fora: 539, dentro: 541, sem: 543 } : { fora: 489, dentro: 491, sem: 529 })
      case 'interior': return q({ fora: 141, dentro: 139 })
      case 'dupla': return q({ fora: 157, dentro: 154 })
      default: return q(e.descida === 'para' ? { fora: 146, dentro: 144 } : { fora: 151, dentro: 149 })
    }
  },
  desenhar: (e, t) => {
    const a = fachada(e), { f, k, n, W, x1, x2, i } = a, fim = W + 620, aco = e.parede === 'aco', bloco = e.parede === 'termico', para = e.descida === 'para', h = LAJE, dentro = aco || e.pavimento === 'dentro', dobrado = dobra(e) && dentro, desceIsolamento = e.pavimento === 'dobra'
    const s1 = bloco ? x1 + 40 : aco ? f[1][1] : para ? f[0][1] : x1, forra = e.baixo === 'forra' ? f[n - 1][0] : null
    /** Face da parede de baixo do lado do espaço não útil. */
    const xb = bloco ? W : x2, passa = (j: number) => (aco ? j < 2 : j < k && !(para && j > 0))
    const sob: Material[] = e.pavimento === 'fora' || desceIsolamento ? [['cortica', i], ['reboco-armado', 8]] : bloco ? [['reboco', 15]] : [], xs = desceIsolamento ? xb + i : xb
    const pecas = [
      ...muro('Fachada de cima', a, (j) => (passa(j) ? -h : dobrado && j === n ? i : 0), () => TOPO), ...muro('Fachada de baixo', a, () => BASE, (j) => (passa(j) || bloco ? -h : BASE)),
      laje('Laje', s1, fim, 0, [[BETAO, h]]), ...(bloco ? [ret('xps', x1, -h, s1, 0)] : [ret(BETAO, s1, BASE, forra ?? xb, -h)]), ...(forra ? [ret('tijolo', forra, BASE, xb, -h)] : []),
      ...(desceIsolamento ? [ret('cortica', xb, -580, xs, -h), ret('reboco-armado', xs, -580, xs + 8, -h - i - 8), laje('Isolamento do teto', xs, fim, -h, sob)] : sob.length ? [laje('Teto', xs, fim, -h, sob)] : []),
      rotura([0, BASE], [xb, BASE]),
    ]
    const desenho = acabar({
      nome: 'sobreNaoUtil', a, pecas, piso: piso(dentro ? i : 0), sob, estrutura: BETAO, h, xi: dentro ? (dobrado ? f[n][0] : W) : undefined, esquerda: bloco ? [['xps', x1 + 20, -40]] : [],
      cotas: [...(sob[0]?.[0] === 'cortica' ? [-h - i] : []), -h, ...cotasPiso(dentro ? i : 0)], textos: [['exterior', -330, 60], ['interior', W + 300, 330], ['naoUtil', W + 130, -640]],
    }, t)
    const bom = sobreNaoUtil.explicar(e).bom, setas: MarcaSituacao['setas'] = bom && !bloco && !desceIsolamento ? [[[W + 210, 260], [-110, -160]]] : [[[W + 210, 260], [s1 + 90, -110]], [[(s1 + xb) / 2, -h - 60], [W + 160, -h - 250]]]
    return { desenho, marca: { zona: zonaDe(W, -h - soma(sob) - 14, 14), setas, corrente: 300, largura: W } }
  },
  explicar: (e) => {
    switch (e.parede) {
      case 'aco': return { chave: 'enuAco', bom: true }
      case 'termico': return e.pavimento === 'sem' ? { chave: 'enuSem', bom: false } : { chave: 'enuBloco', bom: true }
      case 'interior': return e.pavimento === 'dentro' ? { chave: 'enuDentro', bom: true } : { chave: 'pisoTrocado', bom: false }
      case 'dupla': return { chave: 'enuDupla', bom: false }
      default: return e.pavimento === 'dobra' ? { chave: 'enuDobra', bom: true } : e.descida === 'para' ? { chave: 'enuPara', bom: false } : { chave: e.pavimento === 'fora' ? 'enuFora' : 'enuCorta', bom: false }
    }
  },
  par: (e) => (e.parede === 'interior' ? [{ ...e, pavimento: 'fora' }, { ...e, pavimento: 'dentro' }] : e.parede === 'exterior' && e.descida !== 'para' ? [{ ...e, pavimento: e.pavimento === 'dentro' ? 'dentro' : 'fora' }, { ...e, pavimento: 'dobra' }] : e.parede === 'termico' ? [{ ...e, pavimento: 'sem', isolamento: undefined }, { ...e, pavimento: e.pavimento === 'dentro' ? 'dentro' : 'fora' }] : null),
}

export const pavimentos: TipoLigacao[] = [terreo, sobreExterior, intermedio, recuado, sobreNaoUtil]
