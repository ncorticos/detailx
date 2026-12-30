// Calor em duas dimensões, em regime permanente: volumes finitos numa malha retangular de passo variável.
// Passa os casos de teste 1 e 2 da EN ISO 10211:2017, anexo C (ver `calor2d.test.ts`).

/** O que há em cada célula: material, corte por onde não passa calor, ou um dos ambientes. */
export const SOLIDO = 0, ADIABATICO = -1
export interface Malha {
  /** Linhas da malha, em mm: uma a mais do que as células. */
  xs: number[]; ys: number[]
  /** W/(m·K) em cada célula de material. As células correm em x e depois em y. */
  lambda: Float64Array
  /** `SOLIDO`, `ADIABATICO` ou o número do ambiente, a partir de 1. */
  tipo: Int8Array
}
/** De que lado da célula de material fica o ambiente. */
export type Lado = 'lado' | 'cima' | 'baixo'
export interface Ambientes { temperatura(tipo: number): number; /** Resistência superficial, em m²·K/W. */ rs(tipo: number, lado: Lado): number }
export interface Campo {
  /** °C no centro de cada célula de material. */
  T: Float64Array
  /** W/m que cada ambiente dá à peça; negativo se recebe. */
  fluxo: Map<number, number>
  /** Temperatura da superfície em cada face virada para um ambiente. */
  faces: { tipo: number; T: number; x: number; y: number }[]
}
export const centros = (l: number[]) => Array.from({ length: l.length - 1 }, (_, i) => (l[i] + l[i + 1]) / 2)

/** Linhas da malha a passar por `pontos`, com passo até `passo` entre eles. De `fora[0]` a `fora[1]`, o passo cresce ao afastar-se. */
export function linhasDaMalha(pontos: number[], passo: number, fora: [number, number], maximo: number): number[] {
  const p = [...new Set(pontos.map((v) => Math.round(v * 100) / 100))].sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > 0.05), r: number[] = []
  const crescer = (de: number, ate: number) => { const s = Math.sign(ate - de), l: number[] = []; let x = de, d = passo; while (Math.abs(ate - x) > d * 1.5) { x += s * d; l.push(x); d = Math.min(maximo, d * 1.3) } return Math.abs(ate - de) > 0.05 ? [...l, ate] : l }
  r.push(...crescer(p[0], fora[0]).reverse(), p[0])
  for (let i = 1; i < p.length; i++) { const n = Math.ceil((p[i] - p[i - 1]) / passo); for (let k = 1; k <= n; k++) r.push(p[i - 1] + ((p[i] - p[i - 1]) * k) / n) }
  return [...r, ...crescer(p[p.length - 1], fora[1])]
}

export function resolver({ xs, ys, lambda, tipo }: Malha, amb: Ambientes): Campo {
  const nx = xs.length - 1, ny = ys.length - 1, N = nx * ny, dx = Float64Array.from({ length: nx }, (_, i) => (xs[i + 1] - xs[i]) / 1000), dy = Float64Array.from({ length: ny }, (_, j) => (ys[j + 1] - ys[j]) / 1000)
  // Condutâncias para a célula da direita e para a de cima, soma na diagonal e termo dos ambientes
  const gx = new Float64Array(N), gy = new Float64Array(N), diag = new Float64Array(N), b = new Float64Array(N)
  const contactos: { k: number; tipo: number; g: number; rs: number; area: number; x: number; y: number }[] = []
  const contacto = (k: number, n: number, meia: number, area: number, lado: Lado, x: number, y: number) => {
    const a = tipo[n]
    if (a <= 0) return
    const rs = amb.rs(a, lado), g = area / (meia / lambda[k] + rs)
    diag[k] += g; b[k] += g * amb.temperatura(a); contactos.push({ k, tipo: a, g, rs, area, x, y })
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, X = (xs[i] + xs[i + 1]) / 2, Y = (ys[j] + ys[j + 1]) / 2
    if (tipo[k] !== SOLIDO) continue
    if (i + 1 < nx) { if (tipo[k + 1] === SOLIDO) gx[k] = dy[j] / (dx[i] / 2 / lambda[k] + dx[i + 1] / 2 / lambda[k + 1]); else contacto(k, k + 1, dx[i] / 2, dy[j], 'lado', xs[i + 1], Y) }
    if (i) contacto(k, k - 1, dx[i] / 2, dy[j], 'lado', xs[i], Y)
    if (j + 1 < ny) { if (tipo[k + nx] === SOLIDO) gy[k] = dx[i] / (dy[j] / 2 / lambda[k] + dy[j + 1] / 2 / lambda[k + nx]); else contacto(k, k + nx, dy[j] / 2, dx[i], 'cima', X, ys[j + 1]) }
    if (j) contacto(k, k - nx, dy[j] / 2, dx[i], 'baixo', X, ys[j])
  }
  for (let k = 0; k < N; k++) { diag[k] += gx[k] + gy[k]; if (gx[k]) diag[k + 1] += gx[k]; if (gy[k]) diag[k + nx] += gy[k] }
  const ativas = Int32Array.from(Array.from({ length: N }, (_, k) => k).filter((k) => tipo[k] === SOLIDO && diag[k] > 0))
  // Gradientes conjugados com fatorização incompleta (MIC(0)): a matriz é simétrica
  const T = new Float64Array(N), r = Float64Array.from(b), z = new Float64Array(N), p = new Float64Array(N), q = new Float64Array(N), m = new Float64Array(N)
  for (const k of ativas) {
    let d = diag[k]
    if (k % nx && gx[k - 1]) { const e = gx[k - 1] * m[k - 1]; d -= e * (gx[k - 1] + 0.95 * gy[k - 1]) }
    if (k >= nx && gy[k - nx]) { const e = gy[k - nx] * m[k - nx]; d -= e * (gy[k - nx] + 0.95 * gx[k - nx]) }
    m[k] = 1 / (d > 1e-12 * diag[k] ? d : diag[k])
  }
  const preparar = () => {
    for (const k of ativas) { let s = r[k]; if (k % nx) s += gx[k - 1] * z[k - 1]; if (k >= nx) s += gy[k - nx] * z[k - nx]; z[k] = s * m[k] }
    for (let i = ativas.length - 1; i >= 0; i--) { const k = ativas[i]; let s = 0; if (gx[k]) s += gx[k] * z[k + 1]; if (gy[k]) s += gy[k] * z[k + nx]; z[k] += s * m[k] }
  }
  preparar(); p.set(z)
  let rz = 0; for (const k of ativas) rz += r[k] * z[k]
  const fim = rz * 1e-18
  for (let volta = 0; volta < 5000 && rz > fim; volta++) {
    let pq = 0
    for (const k of ativas) { let s = diag[k] * p[k]; if (gx[k]) s -= gx[k] * p[k + 1]; if (k % nx) s -= gx[k - 1] * p[k - 1]; if (gy[k]) s -= gy[k] * p[k + nx]; if (k >= nx) s -= gy[k - nx] * p[k - nx]; q[k] = s; pq += p[k] * s }
    const a = rz / pq; for (const k of ativas) { T[k] += a * p[k]; r[k] -= a * q[k] }
    preparar()
    let novo = 0; for (const k of ativas) novo += r[k] * z[k]
    const c = novo / rz; rz = novo; for (const k of ativas) p[k] = z[k] + c * p[k]
  }
  const fluxo = new Map<number, number>(), faces = contactos.map((c) => {
    const Ta = amb.temperatura(c.tipo), f = c.g * (Ta - T[c.k])
    fluxo.set(c.tipo, (fluxo.get(c.tipo) ?? 0) + f)
    return { tipo: c.tipo, T: Ta - (f / c.area) * c.rs, x: c.x, y: c.y }
  })
  return { T, fluxo, faces }
}
