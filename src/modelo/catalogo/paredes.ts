// Ligações entre paredes, em planta: cunhal, fachada com parede divisória e fachada com parede para espaço não útil.
// x = 0 na face exterior da fachada. No cunhal, as duas fachadas são iguais e simétricas em relação à diagonal.
import type { Textos } from '../../textos/pt'
import type { Objeto } from '../tipos'
import { area, cotasH, cotasV, etiqueta, laje, montar, parede, ret, rotura, texto } from '../modelos/pecasModelo'
import type { Eixo, Escolha, MarcaSituacao, TipoLigacao } from '.'

/** Camada da fachada, de fora para dentro; null é a caixa de ar. */
export type Camada = [materialId: string | null, espessura: number]
export const ESQ = -110, BETAO = 'betao-armado', MADEIRA = 'madeira-lamelada'
/** Peças de um fabricante, só nas espessuras em que as vende, com a de partida. */
export const PRODUTOS: Record<string, number> = { 'bloco-termoacustico': 315, 'bloco-termico': 250, 'tijolo-termico': 240 }
export const espessuraAlvenaria = (m: string) => PRODUTOS[m] ?? (m === 'tijolo' ? 150 : m === MADEIRA ? 100 : 200)
/** O bloco simples pode ser o genérico ou um dos produtos; o genérico parte de 250 mm. */
export const blocoDe = (e: Escolha): [material: string, espessura: number] => { const m = e.alvenaria && e.alvenaria in PRODUTOS ? e.alvenaria : 'bloco-leve'; return [m, PRODUTOS[m] ?? 250] }
/** Bloco térmico simples ou com isolamento incorporado, sem os rebocos. */
const bloco = (e: Escolha): Camada[] => (e.bloco === 'isolado' ? [['bloco-leve', 90], ['eps', 60], ['bloco-leve', 100]] : [[blocoDe(e)[0], Number(e.espessura) || blocoDe(e)[1]]])

export function camadasDe(e: Escolha): Camada[] {
  const i = Number(e.isolamento), m = e.alvenaria ?? 'tijolo', alvenaria: Camada = [m, Number(e.espessura) || espessuraAlvenaria(m)]
  switch (e.parede) {
    case 'exterior': return [['reboco-armado', 8], ['cortica', i], alvenaria, ['reboco', 15]]
    case 'interior': return [['reboco', 15], alvenaria, ['xps', i], ['gesso-cartonado', 13]]
    case 'dupla': return [['reboco', 15], ['tijolo', 150], ...(e.caixa === 'cheia' ? [] : [[null, e.caixa === 'vazia' ? 50 : 30] as Camada]), ...(e.caixa === 'vazia' ? [] : [['xps', i] as Camada]), ['tijolo', 110], ['reboco', 15]]
    case 'termico': return e.capoto === 'com' ? [['reboco-armado', 8], ['cortica', i], ...bloco(e), ['reboco', 15]] : [['reboco', 15], ...bloco(e), ['reboco', 15]]
    case 'betao': return [['reboco', 15], [BETAO, 200], ['reboco', 15]]
    case 'canhamo': return [['reboco', 15], ['bloco-canhamo', 250], ['reboco', 15]]
    case 'aco': return [['reboco-armado', 8], ['eps', 60], ['osb', 12], ['la-mineral', 140], ['gesso-cartonado', 13]]
    default: return ({
      madeira: [['madeira', 20], ['osb', 12], ['la-mineral', 140], ['osb', 12], ['gesso-cartonado', 13]],
      cortica: [['madeira', 40], ['cortica', 100], ['madeira', 40]],
      lamelada: [[MADEIRA, 160]],
      poliuretano: [['osb', 12], ['pir', 140], ['osb', 12], ['gesso-cartonado', 13]],
    } as Record<string, Camada[]>)[e.painel!]
  }
}
export const largura = (c: Camada[]) => c.reduce((s, q) => s + q[1], 0)
/** Faces de cada camada: início e fim. */
export const faces = (c: Camada[]) => c.map((_, i): [number, number] => [largura(c.slice(0, i)), largura(c.slice(0, i + 1))])
/** Troços de parede seguidos, entre caixas de ar. A lã fica à parte, porque só começa a seguir ao montante do cunhal. */
function trocos(c: Camada[]): { x: number; camadas: [string, number][] }[] {
  const f = faces(c), r: { x: number; camadas: [string, number][] }[] = []
  c.forEach(([m, e], i) => { if (m === null) return; if (i && c[i - 1][0] !== null && m !== 'la-mineral' && c[i - 1][0] !== 'la-mineral') r[r.length - 1].camadas.push([m, e]); else r.push({ x: f[i][0], camadas: [[m, e]] }) })
  return r
}
/** Uma etiqueta por material: as camadas de fora saem para a esquerda, as de dentro para a direita. */
export function etiquetas(c: Camada[], topo: number, vistos: Set<string>): Objeto[] {
  const f = faces(c), W = largura(c), y = [topo, topo]
  return c.flatMap(([m], i) => {
    if (m === null || vistos.has(m)) return []
    vistos.add(m)
    const x = (f[i][0] + f[i][1]) / 2, d = x > W / 2 ? 1 : 0, v = y[d]
    y[d] -= 75
    return [etiqueta(x, v, d ? W + 130 : ESQ, v)]
  })
}
/** Cotas da fachada, depois do acabamento exterior. As camadas finas mudam de nível, para o número caber à direita delas. `sentido` -1 põe-as por baixo. */
export function cotasFachada(c: Camada[], topo: number, sentido: 1 | -1 = 1): Objeto[] {
  const f = faces(c), i = c.length > 1 && c[0][1] < 20 ? 1 : 0
  let nivel = 0
  return f.slice(i).reverse().flatMap(([a, b], k) => cotasH(topo + sentido * (60 + (k && b - a < 38 ? 45 * ++nivel : 0)), topo, [a, b]))
}

export const BLOCO: Eixo = ['bloco', ['simples', 'isolado']]

// Cunhal

function eixosCunhal(e: Escolha): Eixo[] {
  const parede: Eixo = ['parede', ['exterior', 'interior', 'dupla', 'termico', 'canhamo', 'painel', 'aco']]
  switch (e.parede) {
    case 'dupla': return [parede, ['caixa', ['parcial', 'cheia', 'vazia']],
      ['pilar', e.caixa === 'vazia' ? ['face'] : e.caixa === 'cheia' ? ['face', 'continuo', 'fora', 'sem'] : ['face', 'faixa', 'dentro', 'continuo']], ...(e.caixa === 'vazia' ? [] : [['isolamento', ['30', '40', '50', '60'], '40'] as Eixo])]
    case 'painel': return [parede, ['painel', ['madeira', 'cortica', 'lamelada', 'poliuretano']]]
    case 'termico': return [parede, BLOCO, ...(e.bloco === 'isolado' ? [] : [['pilar', ['faixa', 'face']] as Eixo])]
    case 'canhamo': case 'aco': return [parede]
    default: return [parede, ['pilar', e.parede === 'interior' ? ['com', 'sem'] : ['com', 'sem', 'face']], ['alvenaria', ['tijolo', 'bloco-leve', 'bloco-betao', ...(e.pilar === 'sem' ? [BETAO, MADEIRA] : [])]], ['isolamento', ['40', '60', '80', '100'], e.parede === 'interior' ? '60' : '80']]
  }
}
function fichaCunhal(e: Escolha): number | null {
  switch (e.parede) {
    case 'exterior': return e.pilar === 'sem' ? 30 : e.pilar === 'com' && e.alvenaria !== 'bloco-leve' ? 35 : null
    case 'interior': return e.pilar === 'sem' ? 26 : 33
    case 'dupla': return e.caixa === 'vazia' ? 38 : e.caixa === 'cheia' ? { face: 43, continuo: 55, fora: 461, sem: 42 }[e.pilar!]! : { face: 45, faixa: 48, dentro: 50, continuo: 53 }[e.pilar!]!
    case 'termico': return e.pilar === 'face' ? null : 476
    case 'canhamo': return 631
    case 'aco': return 574
    default: return 576
  }
}
type Quadro = [materialId: string, x1: number, y1: number, x2: number, y2: number]
/** Peças do canto, até à altura `K`, onde começam as paredes correntes. `poste` é o pilar ou o montante do cunhal. */
function cantoDe(e: Escolha, c: Camada[]): { K: number; pecas: Quadro[]; poste?: [material: string, de: number, ate: number]; soltas?: Objeto[]; /** Início da lã na vertical e na horizontal. */ la?: [number, number] } {
  const f = faces(c), W = largura(c), n = c.length - 1, i = Number(e.isolamento)
  let K = W
  const esp = ([m, x1, y1, x2, y2]: Quadro): Quadro => [m, y1, x1, y2, x2]
  /** Camada em L, contínua no canto. */
  const L = (k: number): Quadro[] => { const [m] = c[k], [a, b] = f[k]; return m ? [[m, a, a, b, K], [m, b, a, K, b]] : [] }
  /** Camada que só começa em `de`, nos dois braços. */
  const braco = (k: number, de: number): Quadro[] => { const [m] = c[k], [a, b] = f[k], q: Quadro = [m!, a, de, b, K]; return m && de < K ? [q, esp(q)] : [] }
  const todas = (ks: number[], g: (k: number) => Quadro[]) => ks.flatMap(g), meio = c.map((_, k) => k).slice(1, n)
  if (e.parede === 'painel' && e.painel === 'lamelada') return { K, pecas: [[MADEIRA, 0, 0, W, W]] }
  if (e.parede === 'aco') {
    // Um montante em C no fim de cada braço
    const [a, b] = f[3], C = (g: (x: number, y: number) => [number, number]) => area('aco', ([[a, b], [a + 41, b], [a + 41, b + 1.5], [a + 1.5, b + 1.5], [a + 1.5, b + 138.5], [a + 41, b + 138.5], [a + 41, b + 140], [a, b + 140]] as [number, number][]).map(([u, v]) => g(u, v)))
    return { K, pecas: todas([0, 1, 2, 4], L), la: [a, b], soltas: [C((u, v) => [v - b + a, u - a + b]), C((u, v) => [u, v - b + a])] }
  }
  if (e.parede === 'painel') { const k = c.findIndex(([m]) => m === 'la-mineral' || m === 'cortica' || m === 'pir'); return { K, pecas: [...todas(c.map((_, j) => j).filter((j) => j !== k), L), ...(e.painel === 'madeira' ? [] : braco(k, f[k][1]))], poste: [MADEIRA, ...f[k]], ...(e.painel === 'madeira' ? { la: [f[k][1], f[k][1]] as [number, number] } : {}) } }
  if (e.bloco === 'isolado') {
    // O pilar fica do lado de fora, atrás de uma forra de bloco, e o isolamento do bloco passa por dentro dele
    const [m, iso] = [c[1][0]!, c[2][0]!], b1 = f[1][1], b2 = f[2][1], dentro = f[3][1], p1 = 45, p2 = dentro - 40, q = (x: string, x1: number, y1: number, x2: number, y2: number): Quadro[] => { const r: Quadro = [x, x1, y1, x2, y2]; return [r, esp(r)] }
    return { K, pecas: [...L(0), ...L(n), [m, 15, 15, p1, p2], [m, p1, 15, p2, p1], ...q(m, 15, p2, b1, K), [iso, b1, p2, dentro, dentro], [iso, p2, b1, dentro, p2], ...q(iso, b1, dentro, b2, K), ...q(m, b2, dentro, dentro, K)], poste: [BETAO, p1, p2] }
  }
  if (e.parede === 'termico' && e.pilar === 'faixa') {
    // O isolamento do pilar fica atrás de uma forra de bloco
    const [a, b] = f[1], m = c[1][0]!, r = a + 30, s = r + 40
    return { K, pecas: [...L(0), ...L(n), ...braco(1, b), [m, a, a, r, b], [m, r, a, b, r], ['xps', r, r, s, b], ['xps', s, r, b, s]], poste: [BETAO, s, b] }
  }
  if (e.parede === 'termico' || e.parede === 'canhamo') return { K, pecas: [...L(0), ...braco(1, f[1][1]), ...L(2)], poste: [e.parede === 'termico' ? BETAO : MADEIRA, ...f[1]] }
  if (e.pilar === 'sem') return { K, pecas: todas(c.map((_, k) => k), L) }
  if (e.parede !== 'dupla') {
    const k = c.findIndex(([m]) => m === e.alvenaria)
    if (e.pilar === 'com') return { K, pecas: [...todas(c.map((_, j) => j).filter((j) => j !== k), L), ...braco(k, f[k][1])], poste: [BETAO, ...f[k]] }
    return { K, pecas: [...L(0), ...L(3), ...braco(1, f[2][1]), ...braco(2, f[2][1])], poste: [BETAO, f[1][0], f[2][1]] }
  }
  // Parede dupla: 1 é o pano de fora; k o isolamento; n - 1 o pano de dentro
  const k = c.findIndex(([m]) => m === 'xps'), dentro = f[n - 1][1], [g1, i1] = f[k] ?? [0, 0]
  switch (e.pilar) {
    case 'face': return { K, pecas: [...L(0), ...L(n), ...todas(meio, (j) => braco(j, dentro))], poste: [BETAO, 15, dentro] }
    case 'faixa': return { K, pecas: [...L(0), ...L(n), ...todas(meio, (j) => braco(j, dentro)), ['xps', 15, 15, 15 + i, dentro], ['xps', 15 + i, 15, dentro, 15 + i]], poste: [BETAO, 15 + i, dentro] }
    case 'fora': return { K, pecas: [...L(0), ...L(n), ...L(k), ...L(n - 1), ...braco(1, f[1][1])], poste: [BETAO, ...f[1]] }
    case 'dentro': {
      const q: Quadro = ['xps', i1, i1, i1 + i, i1 + i]
      return { K, pecas: [...L(0), ...L(n), ...braco(1, i1), ...braco(k, i1), q, ['tijolo', i1, i1 + i, dentro, K], ['tijolo', dentro, i1, K, dentro], ['tijolo', i1 + i, i1, dentro, i1 + i]], poste: [BETAO, 15, i1] }
    }
    default: {
      // O isolamento dá a volta ao pilar, atrás de uma forra de tijolo, e liga ao da caixa de ar
      const r = 15 + 50, s = r + i, de = dentro + i
      K = de + 20
      const degrau: Quadro = ['xps', s, dentro, i1, de]
      return { K, pecas: [...L(0), ...L(n), ['tijolo', 15, 15, r, de], ['tijolo', r, 15, de, r], ['xps', r, r, s, de], ['xps', s, r, de, s], degrau, esp(degrau), ...braco(1, de), ...(g1 > f[1][1] || k > 1 ? braco(k, de) : []), ...braco(n - 1, dentro)], poste: [BETAO, s, dentro] }
    }
  }
}
function desenharCunhal(e: Escolha, t: Textos): ReturnType<TipoLigacao['desenhar']> {
  const c = camadasDe(e), W = largura(c), { K, pecas, poste, soltas = [], la } = cantoDe(e, c), fim = 900, vistos = new Set<string>()
  const desenho = montar(t.catalogo.lista.cunhal.nome, 10, [
    ...trocos(c).flatMap((p) => { const [v, h] = la && p.camadas[0][0] === 'la-mineral' ? la : [K, K]; return [parede('Fachada', p.x, v, fim, p.camadas), laje('Fachada', h, fim, p.x + p.camadas.reduce((s, q) => s + q[1], 0), [...p.camadas].reverse())] }),
    ...pecas.filter(([, x1, y1, x2, y2]) => x2 - x1 > 0.01 && y2 - y1 > 0.01).map((q) => ret(...q)), ...(poste ? [ret(poste[0], poste[1], poste[1], poste[2], poste[2])] : []), ...soltas,
    rotura([0, fim], [W, fim]), rotura([fim, 0], [fim, W]), ...cotasFachada(c, fim),
    texto(t.modelos.textos.exterior, -330, 40), texto(t.modelos.textos.interior, W + 250, W + 230),
    ...etiquetas(c, fim - 25, vistos),
    ...(poste && !vistos.has(poste[0]) ? [etiqueta(poste[1] + 25, poste[2] - 25, ESQ, poste[2] - 25)] : []),
    ...(e.parede === 'termico' && e.pilar === 'faixa' ? [etiqueta(65, 160, ESQ, 160)] : []),
    ...(soltas.length ? [etiqueta(150, W - 12.25, ESQ, W - 12.25)] : []),
  ])
  return { desenho, marca: { zona: [[-14, -14], [K + 14, -14], [K + 14, W + 14], ...(K > W ? [[W + 14, W + 14], [W + 14, K + 14]] as [number, number][] : []), [-14, K + 14]], setas: [[[W + 210, W + 210], [-85, -85]]], corrente: 780, largura: W } }
}
const cunhal: TipoLigacao = {
  id: 'cunhal', grupo: 'paredes', pagina: 5, situacoes: 17, eixos: eixosCunhal, ficha: fichaCunhal, desenhar: desenharCunhal,
  explicar: (e) => {
    if (e.parede === 'termico') return e.bloco === 'isolado' ? { chave: 'pilarPorDentro', bom: true } : e.pilar === 'faixa' ? { chave: 'pilarForrado', bom: true } : { chave: 'pilarTermico', bom: false }
    if (e.parede === 'canhamo') return { chave: 'pilarMadeira', bom: true }
    if (e.parede === 'painel') return { chave: e.painel === 'lamelada' ? 'cunhalLamelada' : 'cunhalPainel', bom: true }
    if (e.parede === 'aco') return { chave: 'cunhalAco', bom: true }
    if (e.pilar === 'face') return { chave: e.caixa === 'vazia' ? 'pilarSemIsolamento' : 'pilarFace', bom: false }
    if (e.pilar === 'faixa') return { chave: 'pilarFaixa', bom: false }
    return e.pilar === 'sem' ? { chave: 'cunhalSemPilar', bom: true } : { chave: e.parede === 'interior' || e.pilar === 'dentro' || e.pilar === 'fora' ? 'pilarPorDentro' : 'pilarContinuo', bom: true }
  },
  par: (e) => (e.parede === 'termico' && e.bloco !== 'isolado' ? [{ ...e, pilar: 'face' }, { ...e, pilar: 'faixa' }] : e.parede === 'exterior' ? [{ ...e, pilar: 'face' }, { ...e, pilar: 'com' }] : e.parede === 'dupla' && e.caixa !== 'vazia' ? [{ ...e, pilar: e.pilar === 'faixa' ? 'faixa' : 'face' }, { ...e, pilar: ['dentro', 'fora'].includes(e.pilar!) ? e.pilar : 'continuo' }] : null),
}

// Fachada com parede divisória

const divisoria: TipoLigacao = {
  id: 'divisoria', grupo: 'paredes', pagina: 7, situacoes: 4,
  eixos: (e) => e.parede === 'dupla' ? [['parede', ['exterior', 'interior', 'dupla']], ['divisoria', ['tijolo', 'leve']], ['isolamento', ['30', '40', '50', '60'], '40']] : [['parede', ['exterior', 'interior', 'dupla']], ['divisoria', ['tijolo', 'leve']], ['alvenaria', ['tijolo', BETAO]], ['isolamento', ['40', '60', '80', '100'], e.parede === 'interior' ? '60' : '80']],
  ficha: (e) => (e.parede === 'dupla' ? null : e.parede === 'interior' ? (e.divisoria === 'leve' ? 414 : 413) : e.divisoria === 'leve' ? 416 : 415),
  desenhar: (e, t) => {
    const c = camadasDe(e), W = largura(c), f = faces(c), leve = e.divisoria === 'leve', H = 450, fim = W + 560, vistos = new Set<string>()
    const camadas: [string, number][] = leve ? [['gesso-cartonado', 13], ['la-mineral', 70], ['gesso-cartonado', 13]] : [['reboco', 15], ['tijolo', 110], ['reboco', 15]], h = camadas.reduce((s, q) => s + q[1], 0) / 2
    // A divisória encosta à alvenaria e corta o que estiver por dentro dela. A leve encosta ao reboco.
    const corte = e.parede === 'interior' ? 2 : c.length - (leve ? 0 : 1), x = corte < c.length ? f[corte][0] : W, cheias = trocos(c.slice(0, corte)), cortadas = c.slice(corte) as [string, number][]
    const desenho = montar(t.catalogo.lista.divisoria.nome, 10, [
      ...cheias.map((p) => parede('Fachada', p.x, -H, H, p.camadas)), ...(cortadas.length ? [parede('Acabamento de cima', x, h, H, cortadas), parede('Acabamento de baixo', x, -H, -h, cortadas)] : []),
      laje('Divisória', x, fim, h, camadas), rotura([0, H], [W, H]), rotura([0, -H], [W, -H]), rotura([fim, -h], [fim, h]),
      ...cotasFachada(c, H), ...cotasV(fim + 75, fim, [-h, h]),
      texto(t.modelos.textos.exterior, -330, -150), texto(t.modelos.textos.interior, W + 300, 330), texto(t.modelos.textos.interior, W + 300, -330),
      ...etiquetas(c, H - 25, vistos),
      ...camadas.flatMap(([m], k) => { if (vistos.has(m)) return []; vistos.add(m); const X = W + 420 + k * 70; return [etiqueta(X, h - camadas.slice(0, k).reduce((s, q) => s + q[1], 0) - camadas[k][1] / 2, X, h + 110)] }),
    ])
    return { desenho, marca: { zona: [[-14, -h - 14], [W + 14, -h - 14], [W + 14, h + 14], [-14, h + 14]], setas: [[[W + 260, 0], [-160, 0]]], corrente: 260, largura: W } }
  },
  explicar: (e) => (e.parede === 'interior' ? { chave: 'divisoriaCorta', bom: false } : e.parede === 'dupla' ? { chave: 'divisoriaCaixa', bom: true } : { chave: 'divisoriaPassa', bom: true }),
  par: () => null,
}

// Fachada com parede para espaço não útil: o interior fica em cima à direita e o espaço não útil em baixo

const naoUtil: TipoLigacao = {
  id: 'naoUtil', grupo: 'paredes', pagina: 6, situacoes: 6,
  eixos: (e) => [['parede', ['exterior', 'interior', 'dupla']], ['separacao', e.parede === 'dupla' ? ['fora', 'dupla'] : ['fora', 'dentro']], ['isolamento', e.parede === 'dupla' ? ['30', '40', '50', '60'] : ['40', '60', '80', '100'], e.parede === 'dupla' ? '40' : '60']],
  ficha: (e) => ({ exterior: { fora: 405, dentro: 404 }, interior: { fora: 400, dentro: 399 }, dupla: { fora: 409, dupla: 401 } } as Record<string, Record<string, number>>)[e.parede!][e.separacao!],
  desenhar: (e, t) => {
    const c = camadasDe({ ...e, caixa: 'parcial' }), W = largura(c), f = faces(c), i = Number(e.isolamento), H = 720, B = -480, fim = W + 560, vistos = new Set<string>()
    const fora = e.separacao === 'fora', dupla = e.separacao === 'dupla', k = c.findIndex(([m]) => m === (dupla ? 'tijolo' : e.alvenaria ?? 'tijolo')), s = f[k][0], sob = fora ? i + 8 : 15
    // Parede de separação, de cima (interior) para baixo (espaço não útil); y = 0 na face de baixo do tijolo
    const cima: Camada[] = fora ? [['reboco', 15], ['tijolo', 150]] : dupla ? [['reboco', 15], ['tijolo', 110], ['xps', i], [null, 30], ['tijolo', 110]] : [['gesso-cartonado', 13], ['xps', i], ['tijolo', 150]]
    const baixo: [string, number][] = fora ? [['cortica', i], ['reboco-armado', 8]] : [['reboco', 15]], T = largura(cima), y = (n: number) => T - largura(cima.slice(0, n))
    // As camadas de dentro da fachada assentam na separação; se o isolamento for contínuo, dobram com ela
    const apoio = c.map((_, n) => { const dobra = !fora && e.parede !== 'exterior' ? c.length - 1 - n : -1; return n <= k ? 0 : dobra >= 0 && cima[dobra] ? y(dobra + 1) : fora && n < c.length - 1 ? T - 15 : fora ? T - 15 : T })
    const exteriores = c.slice(0, k) as [string, number][], X0 = fora || e.parede === 'exterior' ? (e.parede === 'exterior' ? f[k][1] : W) : W
    const desenho = montar(t.catalogo.lista.naoUtil.nome, 10, [
      parede('Acabamento exterior', 0, B, H, exteriores),
      ...trocos(c.slice(k)).map((p) => parede('Fachada', s + p.x, T, H, p.camadas)),
      ret('tijolo', s, 0, f[k][1], T), ...c.flatMap(([m], n) => (n > k && m && apoio[n] < T && X0 >= f[n][1] ? [ret(m, f[n][0], apoio[n], f[n][1], T)] : [])),
      // Separação corrente e o que a liga à fachada
      ...trocos(cima).map((p) => laje('Separação', X0, fim, T - p.x, p.camadas)), laje('Acabamento do espaço não útil', X0, fim, 0, baixo),
      ...cima.flatMap(([m], n) => { const n2 = c.length - 1 - n, de = fora || e.parede === 'exterior' ? f[k][1] : m === 'tijolo' && n === cima.length - 1 ? f[k][1] : f[n2][1]; return m && de < X0 && (m === 'tijolo' || !fora) ? [ret(m, de, y(n + 1), X0, y(n))] : [] }),
      ...baixo.flatMap(([m, esp], n) => (s + 110 < X0 ? [ret(m, s + 110, -largura(baixo.slice(0, n)) - esp, X0, -largura(baixo.slice(0, n)))] : [])),
      ret('tijolo', s, -sob, s + 110, 0), parede('Parede do espaço não útil', s, B, -sob, [['tijolo', 110], ['reboco', 15]]),
      rotura([0, H], [W, H]), rotura([0, B], [s + 125, B]), rotura([fim, -largura(baixo)], [fim, T]),
      ...cotasFachada(c, H), ...cotasV(fim + 75, fim, [...(fora ? [-i] : []), ...cima.map((_, n) => y(cima.length - n))]),
      texto(t.modelos.textos.exterior, -330, -150), texto(t.modelos.textos.interior, W + 250, T + 260), texto(t.modelos.textos.naoUtil, W + 180, -330),
      ...etiquetas(c, H - 25, vistos),
      ...cima.flatMap(([m, esp], n) => { if (!m || vistos.has(m)) return []; vistos.add(m); const X = W + 390 + n * 75; return [etiqueta(X, y(n) - esp / 2, X, T + 110)] }),
      ...baixo.flatMap(([m, esp], n) => { if (vistos.has(m)) return []; vistos.add(m); const X = W + 380 + n * 80; return [etiqueta(X, -largura(baixo.slice(0, n)) - esp / 2, X, -largura(baixo) - 110)] }),
    ])
    const bom = !fora && e.parede !== 'exterior', setas: MarcaSituacao['setas'] = e.parede === 'exterior' ? [[[W + 210, T + 210], [s + 80, 70]], [[s + 55, -100], [s + 300, -250]]] : [bom ? [[W + 210, T + 210], [-150, -60]] : [[W + 210, T + 100], [-150, -20]]]
    return { desenho, marca: { zona: [[-14, -sob - 14], [W + 14, -sob - 14], [W + 14, T + 14], [-14, T + 14]], setas, corrente: 560, largura: W } }
  },
  explicar: (e) => (e.parede === 'exterior' ? { chave: e.separacao === 'fora' ? 'naoUtilFora' : 'naoUtilDentro', bom: false } : e.separacao === 'fora' ? { chave: 'naoUtilTrocado', bom: false } : { chave: 'naoUtilContinuo', bom: true }),
  par: (e) => (e.parede === 'exterior' ? null : [{ ...e, separacao: 'fora' }, { ...e, separacao: e.parede === 'dupla' ? 'dupla' : 'dentro' }]),
}

export const paredes: TipoLigacao[] = [cunhal, divisoria, naoUtil]
