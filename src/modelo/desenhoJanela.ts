// Corte e planta da janela com a parede à volta, as proteções, as palas e os ângulos que dão a sombra. Em mm de papel, com a origem no canto superior esquerdo.
import { alturaVerga } from './verga'
import type { Textos } from '../textos/pt'
import { formasMaterial, TINTA, type Forma } from './desenho'
import { material, type Material } from './materiais'
import { decimal } from './relatorio'
import { angulos, dispositivos, type Dispositivo } from './sol'
import type { EscolhaJanela, Ponto } from './tipos'

export interface CamadaParede { material: Material | null; espessura: number }
/** Parede de exemplo, quando o detalhe não tem uma linha de cálculo numa parede. */
export const PAREDE_EXEMPLO: CamadaParede[] = ([['reboco-armado', 8], ['cortica', 80], ['tijolo', 220], ['reboco', 15]] as const).map(([id, espessura]) => ({ material: material(id, []), espessura }))
const AZUL = '#1d5fd1', SUAVE = '#4c585c', base = { layer: null, cor: TINTA }, LETRA = 2.7
const CORES = { clara: '#c9a24b', media: '#a5782d', escura: '#6b4a1b' }
/** Espessuras em mm: pala, aro, vidro duplo, peitoris e balanço do peitoril de pedra. */
const PALA = 150, ARO = 70, VIDRO = 28, PEDRA = 30, MADEIRA = 25, BALANCO = 40

export function formasSombra(j: EscolhaJanela, parede: CamadaParede[], l: number, alturaMax: number, aoLado: boolean, t: Textos): { formas: Forma[]; altura: number } {
  const x = t.relatorios.janelas.desenho, T = parede.reduce((s, c) => s + c.espessura, 0), H = j.altura, L = j.largura, recuo = Math.min(j.recuo ?? 0, Math.max(0, T - ARO)), pala = j.pala ?? 0, acima = j.acima ?? 0, esq = j.esquerda ?? 0, dir = j.direita ?? 0
  const verga = alturaVerga(L), cima = Math.max(pala ? acima + PALA + 60 : 0, 320, verga + 120) - 20, baixo = 220, lado = 250, frente = Math.max(esq, dir), TITULO = 6, VAO = 8
  // Quadros em mm de papel: os nomes e os números pedem espaço fixo, a construção pede o da escala
  const medidas = (k: number) => {
    const esquerda = Math.max(18, pala * k + 1, (BALANCO + 10) * k), corte = { l: esquerda + T * k + 15, a: TITULO + (cima + H + baixo) * k + 7 }, planta = { l: Math.max(L * k + 2 * lado * k + 3, 52), a: TITULO + 10 + (frente + T) * k + 8 }
    return { esquerda, corte, planta, l: aoLado ? corte.l + VAO + planta.l : Math.max(corte.l, planta.l), a: aoLado ? Math.max(corte.a, planta.a) : corte.a + VAO + planta.a }
  }
  let k = 0.12
  while (k > 0.005 && (medidas(k).l > l || medidas(k).a > alturaMax)) k *= 0.98
  const m = medidas(k), formas: Forma[] = [], ang = angulos(j), lista = dispositivos(j)
  // Corte: x para dentro a partir da face de fora, y para cima a partir do fundo do vão
  const ox = aoLado ? (l - m.l) / 2 : (l - m.corte.l) / 2, C = (p: Ponto): Ponto => ({ x: ox + m.esquerda + p.x * k, y: -TITULO - 1 - (cima + H - p.y) * k })
  // Planta: x ao longo da janela, y para dentro; o exterior fica em cima
  const px = aoLado ? ox + m.corte.l + VAO : (l - m.planta.l) / 2, py = aoLado ? 0 : -m.corte.a - VAO, P = (p: Ponto): Ponto => ({ x: px + (m.planta.l - L * k) / 2 + p.x * k, y: py - TITULO - 10 - (p.y + frente) * k })
  type Q = (p: Ponto) => Ponto
  const area = (q: Q, pontos: [number, number][], m: Material | string, eixo = 0, espessura = 0.18) => {
    const poligono = pontos.map(([a, b]) => q({ x: a, y: b }))
    if (typeof m === 'string') formas.push({ ...base, cor: m, t: 'area', poligono }); else formas.push(...formasMaterial(m, poligono, 1, eixo, base))
    formas.push({ ...base, t: 'polilinha', pontos: poligono, fechada: true, espessura })
  }
  const ret = (q: Q, x1: number, y1: number, x2: number, y2: number, m: Material | string, eixo = 0, espessura = 0.18) => { if (x2 - x1 > 0.01 && y2 - y1 > 0.01) area(q, [[x1, y1], [x2, y1], [x2, y2], [x1, y2]], m, eixo, espessura) }
  const traco = (q: Q, pontos: [number, number][], cor = TINTA, espessura = 0.18) => { const p = pontos.map(([a, b]) => q({ x: a, y: b })); formas.push({ ...base, cor, t: 'tracos', espessura, segmentos: p.slice(1).map((b, i) => [p[i].x, p[i].y, b.x, b.y]) }) }
  /** Tracejado, para os ângulos não se confundirem com a construção. */
  const tracejado = (a: Ponto, b: Ponto) => { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.floor(d / 2.4), v = { x: (b.x - a.x) / (d || 1), y: (b.y - a.y) / (d || 1) }; formas.push({ ...base, cor: AZUL, t: 'tracos', espessura: 0.2, segmentos: [...Array.from({ length: n }, (_, i): [number, number, number, number] => [a.x + v.x * i * 2.4, a.y + v.y * i * 2.4, a.x + v.x * (i * 2.4 + 1.5), a.y + v.y * (i * 2.4 + 1.5)]), [a.x + v.x * n * 2.4, a.y + v.y * n * 2.4, b.x, b.y]] }) }
  const texto = (p: Ponto, s: string, cor = TINTA, ancora: 'inicio' | 'meio' = 'meio', negrito = false) => formas.push({ ...base, cor, t: 'texto', x: p.x, y: p.y, tamanho: LETRA, texto: s, ancora, ...(negrito ? { negrito } : {}) })
  const cheio = (m: Material | null) => m ?? '#ffffff', pedra = material('pedra-natural', []), madeira = material('madeira', []), betao = material('betao-armado', [])
  // A verga ocupa a camada mais espessa, que é a que carrega
  const resistente = parede.reduce((a, c, i) => (c.espessura > parede[a].espessura ? i : a), 0), xs = parede.reduce<number[]>((a, c) => [...a, a[a.length - 1] + c.espessura], [0])

  texto({ x: ox, y: -3 }, x.corte, TINTA, 'inicio', true); texto({ x: px, y: py - 3 }, j.virada ? `${x.planta} ${t.relatorios.janelas.viradas[j.virada].toLowerCase()}` : x.plantaSo, TINTA, 'inicio', true)
  parede.forEach((c, i) => {
    const [a, b] = [xs[i], xs[i + 1]], q = cheio(c.material)
    ret(C, a, -baixo, b, b <= recuo ? -PEDRA : -MADEIRA, q, 90)
    if (i === resistente && c.espessura >= 80) { ret(C, a, H, b, H + verga, betao, 90); ret(C, a, H + verga, b, H + cima, q, 90) } else ret(C, a, H, b, H + cima, q, 90)
    ret(P, -lado, a, 0, b, q); ret(P, L, a, L + lado, b, q)
  })
  for (const y of [-baixo, H + cima]) traco(C, [[-25, y], [T * 0.42, y], [T * 0.46, y + 25], [T * 0.54, y - 25], [T * 0.58, y], [T + 25, y]])
  for (const q of [-lado, L + lado]) traco(P, [[q, -25], [q, T * 0.42], [q + 25, T * 0.46], [q - 25, T * 0.54], [q, T * 0.58], [q, T + 25]])
  // Peitoris: o de fora é de pedra, inclinado, com pingadeira de 10 × 10 mm a 20 mm da extremidade
  const s = (v: number) => (v - recuo) * 0.05, X = -BALANCO
  if (recuo > 0) area(C, [[X, s(X) - PEDRA], [X + 20, s(X + 20) - PEDRA], [X + 20, s(X + 20) - PEDRA + 10], [X + 30, s(X + 30) - PEDRA + 10], [X + 30, s(X + 30) - PEDRA], [recuo, -PEDRA], [recuo, 0], [X, s(X)]], pedra)
  ret(C, recuo, -MADEIRA, T + 30, 0, madeira)
  // Palas e varandas: só o volume que faz sombra
  if (pala) ret(C, -pala, H + acima, 0, H + acima + PALA, '#cfd5d6', 0, 0.3)
  if (esq) ret(P, -PALA, -esq, 0, 0, '#cfd5d6', 0, 0.3)
  if (dir) ret(P, L, -dir, L + PALA, 0, '#cfd5d6', 0, 0.3)
  // Aro e vidro
  const aro = '#e4e8e9', vidro = '#cfe8ea', v1 = recuo + (ARO - VIDRO) / 2
  ret(C, recuo, 0, recuo + ARO, j.aro, aro, 0, 0.25); ret(C, recuo, H - j.aro, recuo + ARO, H, aro, 0, 0.25); ret(C, v1, j.aro, v1 + VIDRO, H - j.aro, vidro)
  const w = (L - (j.vidros + 1) * j.aro) / j.vidros
  for (let i = 0; i <= j.vidros; i++) { const a = i * (w + j.aro); ret(P, a, recuo, a + j.aro, recuo + ARO, aro, 0, 0.25); if (i < j.vidros) ret(P, a + j.aro, v1, a + j.aro + w, v1 + VIDRO, vidro) }
  const lugar = (d: Dispositivo) => (d.posicao === 'fora' ? recuo - 22 : d.posicao === 'entre' ? v1 + VIDRO / 2 : recuo + ARO + 28)
  for (const d of lista) {
    const cor = CORES[d.cor ?? 'clara'], q = lugar(d), inteira = /cortina|lona|persiana|portadaOpaca/.test(d.tipo), a = d.posicao === 'entre' ? j.aro : 6, b = H - a
    if (inteira) traco(C, [[q, a], [q, b]], cor, 0.9)
    else { const de = C({ x: q, y: b }), ate = C({ x: q, y: a }), n = Math.floor((de.y - ate.y) / 1.7); formas.push({ ...base, cor, t: 'tracos', espessura: 0.45, segmentos: Array.from({ length: n }, (_, i) => [de.x - 0.8, de.y - 0.4 - i * 1.7, de.x + 0.8, de.y - 1.4 - i * 1.7]) }) }
    traco(P, d.posicao === 'entre' ? [[j.aro, q], [L - j.aro, q]] : [[6, q], [L - 6, q]], cor, inteira ? 0.9 : 0.5)
  }
  // Ângulos, medidos do meio do vidro
  const grau = (v: number) => `${decimal(v, 0)}°`, c0 = C({ x: recuo, y: H / 2 }), p0 = P({ x: L / 2, y: recuo })
  if (ang.cima) {
    const ponta = C(pala ? { x: -pala, y: H + acima } : { x: 0, y: H }), topo = C({ x: recuo, y: pala ? H + acima : H })
    tracejado(c0, ponta); tracejado(c0, topo)
    if (pala) { const h = (ang.cima * Math.PI) / 360, sobe = 7 / Math.tan(h), cabe = sobe < topo.y - c0.y - 2; texto(cabe ? { x: c0.x - 7, y: c0.y + sobe - 1 } : { x: c0.x - 9, y: c0.y - 3.5 }, grau(ang.cima), AZUL) }
    else texto({ x: C({ x: 0, y: 0 }).x - 4, y: topo.y - 6 }, grau(ang.cima), AZUL)
  }
  for (const [avanco, angulo, borda, sinal] of [[esq, ang.esquerda, 0, -1], [dir, ang.direita, L, 1]] as const) {
    if (!angulo) continue
    tracejado(p0, P({ x: borda, y: -avanco }))
    if (avanco) { const h = (angulo * Math.PI) / 360, R = Math.max(9, 2.6 / Math.sin(h)); texto({ x: p0.x + sinal * R * Math.cos(h), y: p0.y + R * Math.sin(h) - 0.9 }, grau(angulo), AZUL) }
    else texto({ x: p0.x + sinal * (L * k) / 4, y: P({ x: 0, y: 0 }).y + 1.6 }, grau(angulo), AZUL)
  }
  const nomes = t.modelos.textos, yc = C({ x: 0, y: -baixo }).y - 5
  texto({ x: C({ x: 0, y: 0 }).x - 15, y: yc }, nomes.exterior, SUAVE, 'inicio'); texto({ x: C({ x: T, y: 0 }).x + 2, y: yc }, nomes.interior, SUAVE, 'inicio')
  texto({ x: p0.x, y: py - TITULO - 3.5 }, nomes.exterior, SUAVE); texto({ x: p0.x, y: P({ x: 0, y: T }).y - 5 }, nomes.interior, SUAVE)
  return { formas, altura: m.a }
}
