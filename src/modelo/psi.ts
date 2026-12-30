// ψ e temperaturas de uma ponte térmica, a partir do desenho: EN ISO 10211. A malha sai das peças, e os ambientes dos textos «Exterior», «Interior» e «Espaço não útil».
// Medidas interiores: o comprimento de cada elemento conta-se na face de dentro, até ao canto ou ao aro.
import { ADIABATICO, linhasDaMalha, resolver, SOLIDO, type Lado } from './calor2d'
import type { Retangulo } from './catalogo'
import { material } from './materiais'
import { pecasDe } from './pecas'
import { objetosVisiveis } from './legenda'
import { resistenciaCaixa, resistencia } from './termica'
import type { Documento, Ponto } from './tipos'
import { dentro } from './tramas'

const EXTERIOR = 1, INTERIOR = 2, ABRIGADO = 3, VAZIO = 5
export interface Ambito {
  /** Onde o desenho é cortado e a construção continua. */
  cortes: Partial<Record<'esquerda' | 'direita' | 'baixo' | 'cima', number>>
  /** Um ponto em cada espaço. O não útil conta como se estivesse à temperatura exterior. */
  espacos: { onde: Ponto; tipo: 'exterior' | 'interior' | 'naoUtil' }[]
  aro?: Retangulo
  /** Ar exterior abrigado do vento: caixa de estore e caixa de ar muito ventilada. */
  abrigos: Retangulo[]
  /** Peças que não contam: pontuais, como as ancoragens, ou para fora da caixa de ar. */
  retirar: string[]
  /** O desenho é uma planta: todas as superfícies são verticais. */
  planta: boolean
}
export interface Psi2D {
  /** W/(m·K), medidas interiores. */
  psi: number
  /** Calor que passa no desenho inteiro, por metro e por °C. */
  L2D: number
  /** Elementos que ligam ali: U e comprimento interior, em m. */
  elementos: { U: number; comprimento: number; terreno?: true }[]
  /** Superfície interior mais fria com 20 °C dentro e 0 °C fora. */
  fria: { T: number; onde: Ponto }
  /** Linhas de igual temperatura, de 2 em 2 °C. */
  isotermicas: { T: number; segmentos: [number, number, number, number][] }[]
  /** Materiais sem λ na biblioteca, em camadas finas, que contam com o de outro parecido. */
  aproximados: string[]
  /** O que é preciso saber para ler o valor. */
  notas: Nota[]
}
export type Nota = 'terreno' | 'naoUtil' | 'aro' | 'caixa' | 'ventilada' | 'metal'
export type ResultadoPsi = { ok: true; valor: Psi2D } | { ok: false; faltam: string[] }

/** Solo por omissão, em W/(m·K), e dimensão do pavimento térreo e do terreno à volta, em mm: EN ISO 13370 e EN ISO 10211. */
const SOLO = 2, B = 8000, DE_TERRENO = new Set(['terreno', 'aterro', 'brita'])
/** Quanto continua a construção para lá do corte. */
const CONTINUA = 1000, MARGEM = 60
/** Sem λ e finas demais para pesar na conta: ficam com o da argamassa, que o ecrã diz. */
const FINA = 10, LAMBDA_FINA = 1.3
export const PASSO = 8

/** λ de cada peça. O tijolo e os blocos têm a resistência da peça inteira: vale repartida pela espessura. */
function lambdaDe(id: string, l: number, a: number, doc: Documento, solo: boolean): number | null {
  if (solo && DE_TERRENO.has(id)) return SOLO
  const m = material(id, doc.materiais), fina = Math.min(l, a)
  for (const e of [Math.min(l, a), Math.max(l, a)]) if (m.resistencias?.some((r) => Math.abs(r.espessura - e) < 0.5)) return e / 1000 / resistencia(m, e).R!
  const v = m.propriedades.condutibilidade?.valor
  if (v) return v
  // Um bocado de tijolo cortado, no canto: vale como a peça de espessura mais próxima
  if (m.resistencias?.length) { const e = m.resistencias.reduce((p, q) => (Math.abs(q.espessura - fina) < Math.abs(p.espessura - fina) ? q : p)).espessura; return e / 1000 / resistencia(m, e).R! }
  return null
}
/** U de um pavimento térreo com B' = 8 m, EN ISO 13370. `w` é a espessura da parede, em m. */
function pavimentoTerreo(w: number, Rf: number): number {
  const b = B / 1000, d = w + SOLO * (0.17 + Rf + 0.04)
  return d < b ? ((2 * SOLO) / (Math.PI * b + d)) * Math.log((Math.PI * b) / d + 1) : SOLO / (0.457 * b + d)
}

export function calcularPsi(doc: Documento, am: Ambito, passo = PASSO): ResultadoPsi {
  const caixa = (p: Ponto[]): Retangulo => [Math.min(...p.map((q) => q.x)), Math.min(...p.map((q) => q.y)), Math.max(...p.map((q) => q.x)), Math.max(...p.map((q) => q.y))]
  const todas = objetosVisiveis(doc).filter((o) => o.tipo !== 'circulo').flatMap(pecasDe), solo = todas.some((q) => q.materialId === 'terreno' || q.materialId === 'aterro'), faltam = new Set<string>(), aproximados = new Set<string>()
  const pecas = todas.filter((q) => !am.retirar.includes(q.materialId)).map((q) => {
    const c = caixa(q.poligono), l = lambdaDe(q.materialId, c[2] - c[0], c[3] - c[1], doc, solo), [x1, y1, x2, y2] = am.aro ?? [1, 1, 0, 0]
    const fina = Math.min(c[2] - c[0], c[3] - c[1]) <= FINA
    if (l === null && !(c[0] >= x1 - 1 && c[2] <= x2 + 1 && c[1] >= y1 - 1 && c[3] <= y2 + 1)) (fina ? aproximados : faltam).add(material(q.materialId, doc.materiais).nome)
    return { ...q, c, l: l ?? LAMBDA_FINA, terra: solo && DE_TERRENO.has(q.materialId) }
  })
  if (faltam.size || !pecas.length) return { ok: false, faltam: [...faltam] }
  const tudo = caixa(pecas.flatMap((q) => q.poligono)), k = { ...am.cortes }
  // O terreno desenhado é só um bocado: continua para os lados e para baixo
  if (solo) { k.esquerda ??= tudo[0]; k.direita ??= tudo[2] }
  const lim: Retangulo = [k.esquerda ?? tudo[0], k.baixo ?? tudo[1], k.direita ?? tudo[2], k.cima ?? tudo[3]], CANTO = 0.02
  /** Face de dentro da parede, para o pavimento térreo ter meia largura B'. */
  const face = solo ? Math.max(...pecas.filter((q) => q.c[1] < lim[3] - 1 && q.c[3] >= lim[3] - 1).map((q) => q.c[2])) : 0
  const xt = am.espacos.map((e) => e.onde.x), yt = am.espacos.map((e) => e.onde.y)
  const fora = (corte: number | undefined, i: 0 | 1 | 2 | 3, textos: number[]) => { const s = i < 2 ? -1 : 1, longe = corte === undefined ? tudo[i] + s * MARGEM : corte + s * CONTINUA; return s * Math.max(s * longe, ...textos.map((v) => s * v + MARGEM)) }
  const X: [number, number] = solo ? [lim[0] - 2.5 * B, face + B / 2] : [fora(k.esquerda, 0, xt), fora(k.direita, 2, xt)], Y: [number, number] = [solo ? lim[1] - 2.5 * B : fora(k.baixo, 1, yt), fora(k.cima, 3, yt)]
  const nosLimites = (v: number[], a: number, b: number) => v.filter((q) => Number.isFinite(q) && q >= a && q <= b), rets = [...(am.aro ? [am.aro] : []), ...am.abrigos]
  const xs = linhasDaMalha([lim[0], lim[2], ...nosLimites([...pecas.flatMap((q) => q.poligono.map((p) => p.x)), ...rets.flatMap((r) => [r[0], r[2]])], lim[0], lim[2])], passo, X, solo ? 1000 : 60)
  const ys = linhasDaMalha([lim[1], lim[3], ...nosLimites([...pecas.flatMap((q) => q.poligono.map((p) => p.y)), ...rets.flatMap((r) => [r[1], r[3]])], lim[1], lim[3])], passo, Y, solo ? 1000 : 60)
  const nx = xs.length - 1, ny = ys.length - 1, N = nx * ny, cx = Array.from({ length: nx }, (_, i) => (xs[i] + xs[i + 1]) / 2), cy = Array.from({ length: ny }, (_, j) => (ys[j] + ys[j + 1]) / 2)
  // Para lá do corte repete-se o que está mesmo antes dele
  const prender = (v: number, a: number | undefined, b: number | undefined) => Math.min(b === undefined ? Infinity : b - CANTO, Math.max(a === undefined ? -Infinity : a + CANTO, v)), px = cx.map((v) => prender(v, k.esquerda, k.direita)), py = cy.map((v) => prender(v, k.baixo, k.cima))
  const lambda = new Float64Array(N), tipo = new Int8Array(N).fill(VAZIO), terra = new Uint8Array(N)
  for (const q of pecas) for (let j = 0; j < ny; j++) {
    if (py[j] < q.c[1] || py[j] > q.c[3]) continue
    for (let i = 0; i < nx; i++) if (px[i] > q.c[0] && px[i] < q.c[2] && (q.ret || dentro(q.poligono, { x: px[i], y: py[j] }))) { lambda[j * nx + i] = q.l; tipo[j * nx + i] = SOLIDO; terra[j * nx + i] = Number(q.terra) }
  }
  if (solo) for (let j = 0; j < ny && cy[j] < tudo[1]; j++) for (let i = 0; i < nx; i++) { lambda[j * nx + i] = SOLO; tipo[j * nx + i] = SOLIDO; terra[j * nx + i] = 1 }
  const em = (r: Retangulo, i: number, j: number) => cx[i] > r[0] && cx[i] < r[2] && cy[j] > r[1] && cy[j] < r[3]
  if (am.aro) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (em(am.aro, i, j)) tipo[j * nx + i] = ADIABATICO

  // Ambientes: cada mancha de células vazias tem o nome do texto que lá está
  const vizinhos = (n: number) => [n % nx ? n - 1 : -1, n % nx < nx - 1 ? n + 1 : -1, n - nx, n + nx].filter((v) => v >= 0 && v < N)
  const celula = (p: Ponto) => { const i = xs.findIndex((v) => v > p.x) - 1, j = ys.findIndex((v) => v > p.y) - 1; return i < 0 || j < 0 ? -1 : j * nx + i }
  const nomes = new Map(am.espacos.map((e) => [celula(e.onde), e.tipo === 'interior' ? INTERIOR : e.tipo === 'exterior' ? EXTERIOR : ABRIGADO])), vista = new Uint8Array(N)
  for (let n = 0; n < N; n++) {
    if (tipo[n] !== VAZIO || vista[n]) continue
    const mancha = [n]; vista[n] = 1
    for (let a = 0; a < mancha.length; a++) for (const v of vizinhos(mancha[a])) if (tipo[v] === VAZIO && !vista[v]) { vista[v] = 1; mancha.push(v) }
    const nome = new Set(mancha.flatMap((v) => nomes.get(v) ?? [])), i1 = mancha.reduce((m, v) => Math.min(m, v % nx), nx), i2 = mancha.reduce((m, v) => Math.max(m, v % nx), 0), j1 = Math.floor(n / nx), j2 = mancha.reduce((m, v) => Math.max(m, Math.floor(v / nx)), 0), l = xs[i2 + 1] - xs[i1], a = ys[j2 + 1] - ys[j1]
    // Dois espaços ligados: o desenho não os separa, e não há conta possível
    if (nome.has(INTERIOR) && nome.size > 1) return { ok: false, faltam: [] }
    if (nome.size || Math.min(l, a) > 300) { const x = nome.has(INTERIOR) ? INTERIOR : nome.has(ABRIGADO) ? ABRIGADO : EXTERIOR; for (const v of mancha) tipo[v] = x; continue }
    // Caixa de ar fechada: a resistência da tabela, repartida pela espessura em cada sítio
    const inclui = new Set(mancha)
    for (const v of mancha) {
      let a1 = v, a2 = v, b1 = v, b2 = v; while (a1 % nx && inclui.has(a1 - 1)) a1--; while (a2 % nx < nx - 1 && inclui.has(a2 + 1)) a2++; while (inclui.has(b1 - nx)) b1 -= nx; while (inclui.has(b2 + nx)) b2 += nx
      const e = Math.min(xs[(a2 % nx) + 1] - xs[a1 % nx], ys[Math.floor(b2 / nx) + 1] - ys[Math.floor(b1 / nx)])
      lambda[v] = e / 1000 / (e < 5 ? (0.11 * e) / 5 : resistenciaCaixa(Math.min(300, e), 'horizontal')!)
    }
    for (const v of mancha) tipo[v] = SOLIDO
  }
  for (const r of am.abrigos) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (tipo[j * nx + i] === EXTERIOR && em(r, i, j)) tipo[j * nx + i] = ABRIGADO

  // Elementos que chegam aos cortes: troços de material entre dois ambientes
  const frio = (a: number) => a === EXTERIOR || a === ABRIGADO
  interface Troco { de: number; ate: number; antes: number | null; depois: number | null }
  const trocosDe = (celulas: number[]) => { const r: Troco[] = []; for (let a = 0; a < celulas.length; a++) { if (tipo[celulas[a]] !== SOLIDO) continue; let b = a; while (b + 1 < celulas.length && tipo[celulas[b + 1]] === SOLIDO) b++; r.push({ de: a, ate: b, antes: a ? tipo[celulas[a - 1]] : null, depois: b + 1 < celulas.length ? tipo[celulas[b + 1]] : null }); a = b } return r }
  const coluna = (i: number) => Array.from({ length: ny }, (_, j) => j * nx + i), fila = (j: number) => Array.from({ length: nx }, (_, i) => j * nx + i)
  const bordos = [{ lado: 'direita', l: coluna(nx - 1) }, { lado: 'esquerda', l: coluna(0) }, { lado: 'cima', l: fila(ny - 1) }, { lado: 'baixo', l: fila(0) }] as const
  const achados = bordos.filter((b) => k[b.lado] !== undefined && !(solo && b.lado !== 'direita' && b.lado !== 'cima')).flatMap(({ lado, l }) => trocosDe(l).flatMap((q) => {
    const deitado = lado === 'direita' || lado === 'esquerda', noChao = solo && deitado && q.de === 0 && q.depois === INTERIOR
    return noChao || (q.antes === INTERIOR && q.depois !== null && frio(q.depois)) || (q.depois === INTERIOR && q.antes !== null && frio(q.antes)) ? [{ ...q, lado, l, deitado, terra: noChao }] : []
  }))
  const teto = !am.planta && achados.some((q) => q.deitado && q.antes === INTERIOR), chao = !am.planta && achados.some((q) => q.deitado && q.depois === INTERIOR)
  // Do lado de cima da peça fica um chão; do lado de baixo, um teto. O sentido do calor é o mesmo nas duas faces de um elemento
  const rs = (a: number, lado: Lado) => (a === EXTERIOR ? 0.04 : lado === 'lado' ? 0.13 : (a === INTERIOR) === (lado === 'cima') ? (chao ? 0.17 : 0.13) : teto ? 0.1 : 0.13)
  const rsDe = (a: number, deitado: boolean, cima: boolean) => rs(a, deitado ? (cima ? 'cima' : 'baixo') : 'lado')
  const contadas = new Uint8Array(N), elementos: Psi2D['elementos'] = []
  let parede = 0
  for (const q of [...achados].sort((a, b) => Number(a.terra) - Number(b.terra))) {
    const esp = (a: number) => (q.deitado ? ys[a + 1] - ys[a] : xs[a + 1] - xs[a]) / 1000, soma = (de: number) => { let R = 0; for (let a = de; a <= q.ate; a++) R += esp(a) / lambda[q.l[a]]; return R }
    const grossura = Array.from({ length: q.ate - q.de + 1 }, (_, a) => esp(q.de + a)).reduce((x, y) => x + y, 0)
    let U: number
    if (q.terra) { let a = 0; while (terra[q.l[a]]) a++; U = pavimentoTerreo(parede, soma(a)) }
    else { U = 1 / (soma(q.de) + rsDe(q.antes!, q.deitado, false) + rsDe(q.depois!, q.deitado, true)); if (!q.deitado) parede = Math.max(parede, grossura) }
    // Segue a face interior desde o corte, enquanto se mantiver mais ou menos no mesmo plano
    const dir = q.antes === INTERIOR ? -1 : 1, limites = q.deitado ? ys : xs, plano = dir < 0 ? limites[q.de] : limites[q.ate + 1], outra = q.deitado ? xs : ys, n = outra.length - 1, volta = q.lado === 'direita' || q.lado === 'cima', sai = am.planta ? 400 : 60
    let comprimento = 0
    for (let s = 0; s < n; s++) {
      const a = volta ? n - 1 - s : s, cel = (b: number) => (q.deitado ? b * nx + a : a * nx + b), m = limites.length - 1
      let achou = -1
      for (let b = 0; b < m; b++) { const f = dir < 0 ? limites[b + 1] : limites[b], tras = b - dir; if (tipo[cel(b)] === INTERIOR && tras >= 0 && tras < m && tipo[cel(tras)] === SOLIDO && dir * (f - plano) <= sai && dir * (f - plano) >= -60) { achou = b; break } }
      if (achou < 0 || contadas[cel(achou)]) break
      // Acaba onde o elemento deixa de dar para o outro lado, como num pavimento que passa por cima da parede de baixo
      if (!q.terra) { let b = achou - dir, d = 0; while (b >= 0 && b < m && tipo[cel(b)] === SOLIDO) { d += limites[b + 1] - limites[b]; b -= dir } if (tipo[cel(b)] === INTERIOR || d > grossura * 1000 + 600) break }
      contadas[cel(achou)] = 1; comprimento += (outra[a + 1] - outra[a]) / 1000
    }
    if (comprimento) elementos.push({ U, comprimento, ...(q.terra ? { terreno: true as const } : {}) })
  }
  if (!elementos.length) return { ok: false, faltam: [] }

  const malha = { xs, ys, lambda, tipo }, base = resolver(malha, { temperatura: (a) => (a === INTERIOR ? 1 : 0), rs }), L2D = base.fluxo.get(INTERIOR) ?? 0
  const avisos: Record<Nota, boolean> = { terreno: solo, naoUtil: am.espacos.some((e) => e.tipo === 'naoUtil'), aro: !!am.aro, caixa: am.abrigos.some((r) => r.every(Number.isFinite)), ventilada: am.abrigos.some((r) => !r.every(Number.isFinite)), metal: am.retirar.some((m) => m.startsWith('aco') && todas.some((q) => q.materialId === m)) }
  const notas = (Object.keys(avisos) as Nota[]).filter((n) => avisos[n])
  // Para a superfície mais fria, a resistência interior é maior: EN ISO 13788
  const frias = resolver(malha, { temperatura: (a) => (a === INTERIOR ? 20 : 0), rs: (a, l) => (a === INTERIOR ? 0.25 : rs(a, l)) }), f = frias.faces.filter((q) => q.tipo === INTERIOR && q.x > (k.esquerda ?? -Infinity) && q.x < (k.direita ?? Infinity) && q.y > (k.baixo ?? -Infinity) && q.y < (k.cima ?? Infinity)).reduce((a, b) => (b.T < a.T ? b : a))
  return { ok: true, valor: { psi: L2D - elementos.reduce((s, e) => s + e.U * e.comprimento, 0), L2D, elementos, fria: { T: f.T, onde: { x: f.x, y: f.y } }, isotermicas: isotermicas(frias.T, tipo, cx, cy, lim), aproximados: [...aproximados], notas } }
}

/** Linhas de igual temperatura entre centros de células, só dentro do desenho. */
function isotermicas(T: Float64Array, tipo: Int8Array, cx: number[], cy: number[], [x1, y1, x2, y2]: Retangulo): Psi2D['isotermicas'] {
  const nx = cx.length
  return Array.from({ length: 9 }, (_, n) => 2 + 2 * n).map((t) => {
    const segmentos: [number, number, number, number][] = []
    for (let j = 0; j + 1 < cy.length; j++) for (let i = 0; i + 1 < nx; i++) {
      if (cx[i] < x1 || cx[i + 1] > x2 || cy[j] < y1 || cy[j + 1] > y2) continue
      const k = j * nx + i, c = [[k, cx[i], cy[j]], [k + 1, cx[i + 1], cy[j]], [k + nx + 1, cx[i + 1], cy[j + 1]], [k + nx, cx[i], cy[j + 1]]]
      if (c.some(([q]) => tipo[q] !== SOLIDO)) continue
      const p = c.flatMap(([q, ax, ay], e) => { const [r, bx, by] = c[(e + 1) % 4], u = T[q] - t, v = T[r] - t, s = u / (u - v); return u > 0 !== v > 0 ? [[ax + s * (bx - ax), ay + s * (by - ay)]] : [] })
      for (let e = 0; e + 1 < p.length; e += 2) segmentos.push([p[e][0], p[e][1], p[e + 1][0], p[e + 1][1]])
    }
    return { T: t, segmentos }
  }).filter((l) => l.segmentos.length)
}
