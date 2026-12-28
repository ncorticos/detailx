// Tramas geradas como linhas e pontos já recortados pelo contorno.
// Medidas em mm de papel; ancoradas à origem do modelo, para peças vizinhas ficarem contínuas.
import type { Ponto } from './tipos'

interface Familia { angulo: number; passo: number; desvio?: number; traco?: [cheio: number, vazio: number]; seguirEixo?: boolean }
interface Definicao { linhas?: Familia[]; pontos?: { malha: number; raios: number[] }[]; ziguezague?: boolean }

const definicoes = {
  vazio: {}, cheio: {},
  diagonal: { linhas: [{ angulo: 45, passo: 1.7 }] },
  'diagonal-densa': { linhas: [{ angulo: 45, passo: 1 }] },
  'diagonal-larga': { linhas: [{ angulo: 45, passo: 3 }] },
  cruzada: { linhas: [{ angulo: 45, passo: 1.4 }, { angulo: 135, passo: 1.4 }] },
  'cruzada-larga': { linhas: [{ angulo: 45, passo: 2.2 }, { angulo: 135, passo: 2.2 }] },
  'betao-armado': { linhas: [{ angulo: 45, passo: 4 }, { angulo: 45, passo: 4, desvio: 0.6 }], pontos: [{ malha: 3.6, raios: [0.18, 0.3] }] },
  brita: { pontos: [{ malha: 1.9, raios: [0.22, 0.35, 0.45] }] },
  'pontos-finos': { pontos: [{ malha: 0.95, raios: [0.08, 0.12] }] },
  'pontos-medios': { pontos: [{ malha: 1.5, raios: [0.09, 0.14] }] },
  'pontos-grossos': { pontos: [{ malha: 2.2, raios: [0.12, 0.24] }] },
  fibras: { linhas: [{ angulo: 0, passo: 0.6, seguirEixo: true }] },
  metal: { linhas: [{ angulo: 45, passo: 1.6 }, { angulo: 45, passo: 1.6, desvio: 0.4 }] },
  pedra: { linhas: [{ angulo: 30, passo: 3.2, traco: [5, 2] }, { angulo: 105, passo: 4.5, traco: [3, 3.4] }] },
  terreno: { linhas: [{ angulo: 45, passo: 5, traco: [4, 3] }, { angulo: 45, passo: 5, desvio: 0.8, traco: [4, 3] }, { angulo: 45, passo: 5, desvio: 1.6, traco: [4, 3] }] },
  vidro: { linhas: [{ angulo: 60, passo: 6, traco: [3, 3] }, { angulo: 60, passo: 6, desvio: 0.7, traco: [2, 4] }] },
  la: { ziguezague: true },
} satisfies Record<string, Definicao>
export type NomeTrama = keyof typeof definicoes
export const NOMES_TRAMAS = Object.keys(definicoes) as NomeTrama[]

export type Segmento = [x1: number, y1: number, x2: number, y2: number]
export interface PontoTrama { x: number; y: number; raio: number }
export interface Trama { segmentos: Segmento[]; pontos: PontoTrama[] }
const MAX_PONTOS = 12000

export function dentro(poligono: Ponto[], p: Ponto): boolean {
  let d = false
  for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
    const a = poligono[i], b = poligono[j]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) d = !d
  }
  return d
}

/** Ruído estável por célula: a mesma célula dá sempre os mesmos valores. */
const ruido = (i: number, j: number, k: number) => {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k + 1, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** Troços da reta normal·p = c que ficam dentro do polígono, medidos ao longo da direção. */
function cortes(pol: Ponto[], dir: Ponto, c: number): [number, number][] {
  const ts: number[] = []
  const lado = (p: Ponto) => -dir.y * p.x + dir.x * p.y - c
  for (let i = 0; i < pol.length; i++) {
    const a = pol[i], b = pol[(i + 1) % pol.length]
    const da = lado(a), db = lado(b)
    if (da < 0 === db < 0) continue
    const k = da / (da - db)
    ts.push((a.x + (b.x - a.x) * k) * dir.x + (a.y + (b.y - a.y) * k) * dir.y)
  }
  ts.sort((x, y) => x - y)
  const r: [number, number][] = []
  for (let i = 0; i + 1 < ts.length; i += 2) if (ts[i + 1] - ts[i] > 1e-6) r.push([ts[i], ts[i + 1]])
  return r
}

const direcao = (graus: number): Ponto => ({ x: Math.cos((graus * Math.PI) / 180), y: Math.sin((graus * Math.PI) / 180) })

/** `eixo` é o ângulo, em graus, da direção comprida da peça (fibras e lã seguem-na). */
export function gerarTrama(nome: NomeTrama, pol: Ponto[], escala: number, eixo = 0): Trama {
  const def: Definicao = definicoes[nome]
  const segmentos: Segmento[] = []
  const pontos: PontoTrama[] = []
  if (pol.length < 3) return { segmentos, pontos }
  const emReta = (dir: Ponto, c: number, de: number, ate: number): Segmento =>
    [dir.x * de - dir.y * c, dir.y * de + dir.x * c, dir.x * ate - dir.y * c, dir.y * ate + dir.x * c]

  for (const f of def.linhas ?? []) {
    const dir = direcao(f.angulo + (f.seguirEixo ? eixo : 0))
    const cs = pol.map((p) => -dir.y * p.x + dir.x * p.y)
    const passo = f.passo * escala, desvio = (f.desvio ?? 0) * escala
    for (let n = Math.ceil((Math.min(...cs) - desvio) / passo); n * passo + desvio < Math.max(...cs); n++) {
      const c = n * passo + desvio
      for (const [de, ate] of cortes(pol, dir, c)) {
        if (!f.traco) { segmentos.push(emReta(dir, c, de, ate)); continue }
        const cheio = f.traco[0] * escala, ciclo = cheio + f.traco[1] * escala
        const fase = (n & 1) * (ciclo / 2)
        for (let k = Math.floor((de - fase) / ciclo); k * ciclo + fase < ate; k++) {
          const i = Math.max(de, k * ciclo + fase), j = Math.min(ate, k * ciclo + fase + cheio)
          if (j - i > 1e-6) segmentos.push(emReta(dir, c, i, j))
        }
      }
    }
  }

  if (def.ziguezague) {
    const u = direcao(eixo)
    const us = pol.map((p) => p.x * u.x + p.y * u.y), vs = pol.map((p) => -p.x * u.y + p.y * u.x)
    const [u1, u2, v1, v2] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)]
    // Uma faixa por cada 9 mm de papel de espessura, para a lã não ficar esticada em peças largas
    const faixas = Math.max(1, Math.round((v2 - v1) / (9 * escala))), alt = (v2 - v1) / faixas
    const meio = Math.max(alt * 0.22, 0.7 * escala)
    for (let f = 0; f < faixas; f++) for (let n = Math.floor(u1 / meio); n * meio < u2; n++) {
      const sobe = (n & 1) === 0
      const [baixo, cima] = [v1 + f * alt, v1 + (f + 1) * alt]
      const a = [n * meio, sobe ? baixo : cima], b = [(n + 1) * meio, sobe ? cima : baixo]
      const p = { x: a[0] * u.x - a[1] * u.y, y: a[0] * u.y + a[1] * u.x }, q = { x: b[0] * u.x - b[1] * u.y, y: b[0] * u.y + b[1] * u.x }
      const l = Math.hypot(q.x - p.x, q.y - p.y), d = { x: (q.x - p.x) / l, y: (q.y - p.y) / l }
      const c = -d.y * p.x + d.x * p.y, t0 = p.x * d.x + p.y * d.y
      for (const [de, ate] of cortes(pol, d, c)) {
        const i = Math.max(de, t0), j = Math.min(ate, t0 + l)
        if (j - i > 1e-6) segmentos.push(emReta(d, c, i, j))
      }
    }
  }

  for (const [k, g] of (def.pontos ?? []).entries()) {
    const xs = pol.map((p) => p.x), ys = pol.map((p) => p.y)
    const [x1, x2, y1, y2] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    let malha = g.malha * escala
    while (((x2 - x1) / malha) * ((y2 - y1) / malha) > MAX_PONTOS) malha *= 1.5
    for (let i = Math.floor(x1 / malha); i * malha < x2; i++) for (let j = Math.floor(y1 / malha); j * malha < y2; j++) {
      const p = { x: (i + ruido(i, j, k)) * malha, y: (j + ruido(i, j, k + 7)) * malha }
      if (dentro(pol, p)) pontos.push({ ...p, raio: g.raios[Math.floor(ruido(i, j, k + 13) * g.raios.length)] * escala })
    }
  }
  return { segmentos, pontos }
}
