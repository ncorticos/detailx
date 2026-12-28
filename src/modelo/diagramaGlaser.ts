// Desenho do diagrama de Glaser em mm de papel: temperatura em cima, pressões de vapor em baixo, com as camadas atrás.
import type { Textos } from '../textos/pt'
import type { Condensacao, PontoGlaser } from './condensacao'
import { misturar, TINTA, type Forma } from './desenho'
import { larguraHelvetica } from './letras'
import type { Segmento } from './tramas'
import type { Ponto } from './tipos'

export type Eixo = 'real' | 'sd'
export const ALTURA_GLASER = 84
const AZUL = '#1d5fd1', VERMELHO = '#c42f1c', SUAVE = '#4c585c', GRELHA = '#c3cbce', NUMERO = '#174ca8'
const base = { layer: null, cor: TINTA }

/** Parte uma linha em traços que seguem pelos cantos. */
function tracejar(p: Ponto[], traco: number, falha: number): Segmento[] {
  const r: Segmento[] = []
  // Quanto falta para acabar o traço ou o intervalo em curso
  let resta = traco, cheio = true
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], c = Math.hypot(b.x - a.x, b.y - a.y), em = (d: number): [number, number] => [a.x + ((b.x - a.x) * d) / c, a.y + ((b.y - a.y) * d) / c]
    let d = 0
    while (c - d >= resta) { if (cheio) r.push([...em(d), ...em(d + resta)]); d += resta; cheio = !cheio; resta = cheio ? traco : falha }
    if (c - d > 1e-6 && cheio) r.push([...em(d), ...em(c)])
    resta -= c - d
  }
  return r
}

/** Cabe em `l` × `altura` a partir do canto superior esquerdo (0, 0). */
export function formasGlaser(c: Condensacao, l: number, eixo: Eixo, t: Textos, altura = ALTURA_GLASER): Forma[] {
  const x = t.relatorios.condensacao, E = 13, D = l - 1, formas: Forma[] = [], ultimo = c.pontos[c.pontos.length - 1], total = eixo === 'real' ? ultimo.x : ultimo.z
  const X = (q: PontoGlaser) => E + ((eixo === 'real' ? q.x : q.z) / total) * (D - E)
  const menos = ALTURA_GLASER - altura, T: [number, number] = [-11, -29 + menos * 0.3], P: [number, number] = [-39 + menos * 0.3, -77 + menos]
  const escrever = (px: number, y: number, texto: string, extra: { cor?: string; ancora?: 'inicio' | 'meio'; negrito?: boolean } = {}): Forma => ({ ...base, cor: SUAVE, ancora: 'inicio', ...extra, t: 'texto', x: px, y, texto, tamanho: 2.6 })
  const direita = (px: number, y: number, s: string) => escrever(px - larguraHelvetica(s, 2.6), y, s)
  const tMin = Math.min(0, Math.floor(Math.min(...c.pontos.map((q) => q.temperatura), c.clima!.temperatura) / 10) * 10), pMax = Math.ceil(Math.max(...c.pontos.map((q) => Math.max(q.saturacao, q.pressao))) / 500) * 500
  const Yt = (v: number) => T[1] + ((v - tMin) / (20 - tMin)) * (T[0] - T[1]), Yp = (v: number) => P[1] + (v / pMax) * (P[0] - P[1])

  // Camadas, com os números da tabela afastados uns dos outros
  const limites = c.camadas.map((_, i) => { const q = c.pontos.filter((p) => p.camada === i); return [X(q[0]), X(q[q.length - 1])] })
  c.camadas.forEach((k, i) => {
    const [a, b] = limites[i], cor = misturar(k.material?.cor ?? '#ffffff', '#ffffff', 0.5)
    for (const [cima, baixo] of [T, P]) formas.push({ ...base, cor, t: 'area', poligono: [{ x: a, y: baixo }, { x: b, y: baixo }, { x: b, y: cima }, { x: a, y: cima }] })
  })
  const lugar = limites.map(([a, b]) => (a + b) / 2), centro = [...lugar], passo = 4
  for (let i = 1; i < lugar.length; i++) lugar[i] = Math.max(lugar[i], lugar[i - 1] + passo)
  if (lugar[lugar.length - 1] > D - 1) lugar[lugar.length - 1] = D - 1
  for (let i = lugar.length - 2; i >= 0; i--) lugar[i] = Math.min(lugar[i], lugar[i + 1] - passo)
  const grelha: Segmento[] = [T, P].flatMap(([cima, baixo]) => [[E, cima, E, baixo], ...limites.map(([, b]) => [b, cima, b, baixo])] as Segmento[]), marcasT: number[] = []
  for (let v = tMin; v <= 20; v += 10) marcasT.push(v)
  const marcasP = Array.from({ length: pMax / 500 + 1 }, (_, i) => i * 500).filter((v) => pMax <= 3000 || v % 1000 === 0)
  grelha.push(...marcasT.map((v): Segmento => [E, Yt(v), D, Yt(v)]), ...marcasP.map((v): Segmento => [E, Yp(v), D, Yp(v)]))
  formas.push({ ...base, cor: GRELHA, t: 'tracos', espessura: 0.13, segmentos: grelha })
  formas.push(...marcasT.map((v) => direita(E - 1.5, Yt(v) - 0.9, String(v))), ...marcasP.map((v) => direita(E - 1.5, Yp(v) - 0.9, String(v))))
  formas.push({ ...base, cor: NUMERO, t: 'tracos', espessura: 0.13, segmentos: lugar.map((n, i): Segmento => [n, T[0] + 2, centro[i], T[0]]) }, ...lugar.map((n, i) => escrever(n, T[0] + 2.6, String(c.primeira + i + 1), { cor: NUMERO, ancora: 'meio', negrito: true })))

  // Zona onde o vapor passa da saturação, por troços seguidos
  const zonas: PontoGlaser[][] = []
  c.pontos.forEach((q, i) => { if (q.pressao <= q.saturacao + 0.5) return; const antes = c.pontos[i - 1]; if (antes && antes.pressao > antes.saturacao + 0.5) zonas[zonas.length - 1].push(q); else zonas.push([q]) })
  for (const z of zonas) {
    formas.push({ ...base, cor: '#eeb0a6', t: 'area', poligono: [...z.map((q) => ({ x: X(q), y: Yp(q.pressao) })), ...[...z].reverse().map((q) => ({ x: X(q), y: Yp(q.saturacao) }))] })
    const [a, b] = [X(z[0]), X(z[z.length - 1])], meio = (a + b) / 2, m = Math.max(0.5, (b - a) / 2)
    formas.push({ ...base, cor: VERMELHO, t: 'tracos', espessura: 0.9, segmentos: [[meio - m, P[1] - 1.4, meio + m, P[1] - 1.4]] })
  }
  const curva = (y: (q: PontoGlaser) => number) => c.pontos.map((q) => ({ x: X(q), y: y(q) }))
  formas.push({ ...base, t: 'polilinha', fechada: false, espessura: 0.45, pontos: curva((q) => Yt(q.temperatura)) }, { ...base, cor: AZUL, t: 'polilinha', fechada: false, espessura: 0.55, pontos: curva((q) => Yp(q.saturacao)) }, { ...base, cor: VERMELHO, t: 'tracos', espessura: 0.55, segmentos: tracejar(curva((q) => Yp(q.pressao)), 1.8, 1.3) })

  formas.push(escrever(E, -3.2, x.eixoTemperatura), escrever(E, P[0] + 4.5, x.eixoPressao))
  // Legenda, encostada à direita
  const y = P[0] + 5.4, a = D - larguraHelvetica(x.existe, 2.6), b = a - 13 - larguraHelvetica(x.maxima, 2.6)
  formas.push(escrever(b, y - 0.9, x.maxima), escrever(a, y - 0.9, x.existe), { ...base, cor: AZUL, t: 'tracos', espessura: 0.55, segmentos: [[b - 8, y, b - 1.5, y]] }, { ...base, cor: VERMELHO, t: 'tracos', espessura: 0.55, segmentos: tracejar([{ x: a - 8, y }, { x: a - 1.5, y }], 1.8, 0.55) })
  const baixo = P[1] - 5.2, dentro = t.modelos.textos.interior
  formas.push(escrever(E, baixo, t.modelos.textos.exterior), direita(D, baixo, dentro), escrever((E + D) / 2, baixo, eixo === 'real' ? x.eixoReal : x.eixoSd, { ancora: 'meio' }))
  return formas
}
