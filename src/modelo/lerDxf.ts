// Lê um DXF de texto e fica só com o que serve de guia: linhas, polilinhas, círculos, arcos, textos e blocos. Tudo nas unidades do ficheiro.
export interface TracoLido { layer: string; p: number[]; fechada: boolean; curva: boolean }
export interface TextoLido { layer: string; x: number; y: number; altura: number; rotacao: number; texto: string }
export interface DxfLido {
  /** Milímetros por unidade; null se o ficheiro não disser. */
  unidade: number | null
  layers: { nome: string; visivel: boolean; objetos: number }[]
  tracos: TracoLido[]; textos: TextoLido[]
  /** O desenho está numa folha, em medidas de papel: é assim que o Archicad guarda um layout. */
  folha: boolean
  /** Objetos que não entram, por tipo do DXF. */
  fora: Record<string, number>
}
export type ErroDxf = 'dwg' | 'binario' | 'naoDxf' | 'vazio' | 'grande'

type Par = [codigo: number, valor: string]
interface Ent { tipo: string; pares: Par[]; filhos: Ent[] }
interface Bloco { base: [number, number]; invisivel: boolean; ents: Ent[] }
/** x' = a·x + c·y + e; y' = b·x + d·y + f */
type Matriz = [a: number, b: number, c: number, d: number, e: number, f: number]
const IDENTIDADE: Matriz = [1, 0, 0, 1, 0, 0]
const compor = (m: Matriz, n: Matriz): Matriz => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]

const UNIDADES: Record<number, number> = { 1: 25.4, 2: 304.8, 4: 1, 5: 10, 6: 1000, 14: 100 }
/** Travão para blocos dentro de blocos: evita que um ficheiro pequeno se desdobre sem fim. */
const MAX_NUMEROS = 1_000_000, MAX_FUNDO = 12
const PASSO_ARCO = Math.PI / 24

class Grande extends Error {}

function decifrar(bytes: Uint8Array): string {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes) } catch { return new TextDecoder('windows-1252').decode(bytes) }
}
const simbolos = (s: string) => s.replace(/\\U\+([0-9a-f]{4})/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16))).replace(/%%([cdp])/gi, (_, c: string) => ({ c: 'Ø', d: '°', p: '±' })[c.toLowerCase()]!).replace(/%%[uok]/gi, '')
/** Tira a formatação de um MTEXT e parte-o em linhas. */
const linhasMtext = (s: string) => simbolos(s).replace(/\\S([^;]*?)[\^#/]([^;]*);/g, '$1/$2').replace(/\\[ACFHQTWfp][^;]*;/g, '').replace(/\\~/g, ' ').replace(/\\[LlOoKk]/g, '').replace(/(^|[^\\])[{}]/g, '$1').replace(/\\([{}])/g, '$1').split(/\\P/).map((l) => l.replace(/\\\\/g, '\\').trim())

const num = (e: Ent, c: number, sem = 0) => { const p = e.pares.find((x) => x[0] === c), n = p ? parseFloat(p[1]) : NaN; return Number.isFinite(n) ? n : sem }
const str = (e: Ent, c: number) => e.pares.find((x) => x[0] === c)?.[1] ?? ''

/** Pontos de um arco, com os dois extremos. Ângulos em radianos, no sentido contrário ao dos ponteiros. */
function arco(cx: number, cy: number, r: number, a1: number, a2: number): number[] {
  const n = Math.max(2, Math.ceil(Math.abs(a2 - a1) / PASSO_ARCO)), p: number[] = []
  for (let i = 0; i <= n; i++) { const a = a1 + ((a2 - a1) * i) / n; p.push(cx + r * Math.cos(a), cy + r * Math.sin(a)) }
  return p
}
/** Liga vértices; cada `b` é a curvatura (bulge) até ao vértice seguinte: a tangente de um quarto do ângulo. */
function comCurvas(v: { x: number; y: number; b: number }[], fechada: boolean): number[] {
  const p: number[] = []
  v.forEach((q, i) => {
    p.push(q.x, q.y)
    const s = v[i + 1] ?? (fechada ? v[0] : null)
    if (!q.b || !s) return
    const angulo = 4 * Math.atan(q.b), corda = Math.hypot(s.x - q.x, s.y - q.y)
    if (!corda) return
    const r = corda / (2 * Math.sin(angulo / 2)), h = r * Math.cos(angulo / 2)
    const cx = (q.x + s.x) / 2 - ((s.y - q.y) / corda) * h, cy = (q.y + s.y) / 2 + ((s.x - q.x) / corda) * h, a = Math.atan2(q.y - cy, q.x - cx)
    p.push(...arco(cx, cy, Math.abs(r), a, a + angulo).slice(2, -2))
  })
  return p
}

function lerEntidades(pares: Par[], i: number, fim: string): { ents: Ent[]; i: number } {
  const ents: Ent[] = []
  let pai: Ent | null = null
  while (i < pares.length && !(pares[i][0] === 0 && (pares[i][1] === fim || pares[i][1] === 'EOF'))) {
    const e: Ent = { tipo: pares[i][1], pares: [], filhos: [] }
    for (i++; i < pares.length && pares[i][0] !== 0; i++) e.pares.push(pares[i])
    if (e.tipo === 'SEQEND') pai = null
    else if (pai && (e.tipo === 'VERTEX' || e.tipo === 'ATTRIB')) pai.filhos.push(e)
    else { ents.push(e); pai = e.tipo === 'POLYLINE' || (e.tipo === 'INSERT' && num(e, 66) === 1) ? e : null }
  }
  return { ents, i }
}

export function lerDxf(conteudo: ArrayBuffer | Uint8Array): DxfLido | { erro: ErroDxf } {
  const bytes = conteudo instanceof Uint8Array ? conteudo : new Uint8Array(conteudo), inicio = String.fromCharCode(...bytes.slice(0, 22))
  if (/^AC10\d\d/.test(inicio)) return { erro: 'dwg' }
  if (inicio.startsWith('AutoCAD Binary DXF')) return { erro: 'binario' }
  const linhas = decifrar(bytes).replace(/^\uFEFF/, '').split(/\r\n|\r|\n/), pares: Par[] = []
  for (let i = 0; i + 1 < linhas.length; i += 2) {
    const c = linhas[i].trim()
    if (!/^-?\d+$/.test(c)) return { erro: 'naoDxf' }
    pares.push([Number(c), Number(c) === 0 || Number(c) === 2 || Number(c) === 8 ? linhas[i + 1].trim() : linhas[i + 1]])
  }
  if (!pares.some(([c, v]) => c === 0 && v === 'SECTION')) return { erro: 'naoDxf' }

  let unidade: number | null = null
  const layers = new Map<string, { nome: string; visivel: boolean; objetos: number }>(), blocos = new Map<string, Bloco>()
  let desenho: Ent[] = []
  for (let i = 0; i < pares.length; i++) {
    if (pares[i][0] !== 0 || pares[i][1] !== 'SECTION') continue
    const nome = pares[i + 1]?.[1]
    if (nome === 'HEADER') { for (let j = i; j < pares.length && pares[j][1] !== 'ENDSEC'; j++) if (pares[j][0] === 9 && pares[j][1].trim() === '$INSUNITS') unidade = UNIDADES[parseInt(pares[j + 1]?.[1], 10)] ?? null }
    if (nome === 'TABLES' || nome === 'ENTITIES') {
      const r = lerEntidades(pares, i + 2, 'ENDSEC')
      if (nome === 'ENTITIES') desenho = r.ents
      // Congelado ou desligado: vem por marcar
      else for (const e of r.ents) if (e.tipo === 'LAYER') layers.set(str(e, 2).toUpperCase(), { nome: str(e, 2), visivel: !(num(e, 70) & 1) && num(e, 62, 7) >= 0, objetos: 0 })
      i = r.i
    }
    if (nome === 'BLOCKS') {
      const r = lerEntidades(pares, i + 2, 'ENDSEC')
      let b: Bloco | null = null
      for (const e of r.ents) {
        if (e.tipo === 'BLOCK') blocos.set(str(e, 2).toUpperCase(), (b = { base: [num(e, 10), num(e, 20)], invisivel: num(e, 60) === 1, ents: [] }))
        else if (e.tipo === 'ENDBLK') b = null
        else b?.ents.push(e)
      }
      i = r.i
    }
  }

  // Só se lê a folha quando o espaço do modelo está vazio
  const naFolha = (e: Ent) => num(e, 67) === 1, folha = desenho.every((e) => naFolha(e) || e.tipo === 'VIEWPORT') && desenho.some((e) => e.tipo !== 'VIEWPORT')
  const tracos: TracoLido[] = [], textos: TextoLido[] = [], fora: Record<string, number> = {}
  let numeros = 0
  const contar = (layer: string) => { const k = layer.toUpperCase(), l = layers.get(k) ?? { nome: layer, visivel: true, objetos: 0 }; l.objetos++; layers.set(k, l); return l.nome }

  const por = (ents: Ent[], m: Matriz, herdado: string | null, nivel: number) => {
    for (const e of ents) {
      // Folhas, objetos invisíveis e definições de atributos
      if ((naFolha(e) && !folha) || num(e, 60) === 1 || e.tipo === 'ATTDEF' || e.tipo === 'VIEWPORT') continue
      const seu = str(e, 8) || '0', layer = seu === '0' && herdado ? herdado : seu
      // Visto por trás: o objeto está desenhado em espelho
      const M = num(e, 230, 1) < 0 && e.tipo !== 'LINE' ? compor(m, [-1, 0, 0, 1, 0, 0]) : m
      const guardar = (p: number[], fechada: boolean, curva: boolean) => {
        if (p.length < 4) return
        if ((numeros += p.length) > MAX_NUMEROS) throw new Grande()
        const q = p.map((_, i) => (i % 2 ? M[1] * p[i - 1] + M[3] * p[i] + M[5] : M[0] * p[i] + M[2] * p[i + 1] + M[4]))
        if (q.every(Number.isFinite)) tracos.push({ layer: contar(layer), p: q, fechada, curva })
      }
      const escrever = (t: Ent, x: number, y: number, altura: number, graus: number, linhas: string[], acima: boolean) => {
        const a = (graus * Math.PI) / 180, k = Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2]))
        linhas.forEach((texto, i) => {
          const desce = (i + (acima ? 1 : 0)) * altura * (i ? 1.6 : 1), px = x + Math.sin(a) * desce, py = y - Math.cos(a) * desce
          const dx = M[0] * Math.cos(a) + M[2] * Math.sin(a), dy = M[1] * Math.cos(a) + M[3] * Math.sin(a)
          const r = { layer, x: M[0] * px + M[2] * py + M[4], y: M[1] * px + M[3] * py + M[5], altura: altura * k, rotacao: (Math.atan2(dy, dx) * 180) / Math.PI, texto: texto.trim() }
          if (r.texto && r.altura > 0 && [r.x, r.y, r.altura, r.rotacao].every(Number.isFinite)) { numeros += 4; textos.push({ ...r, layer: contar(str(t, 8) === '0' && herdado ? herdado : layer) }) }
        })
      }
      const umTexto = (t: Ent) => {
        const alinhado = num(t, 72) !== 0 || num(t, 73) !== 0, altura = num(t, 40), s = simbolos(str(t, 1)), l = s.length * altura * 0.8, h = num(t, 72), a = (num(t, 50) * Math.PI) / 180
        // Sem as larguras da letra original, centra-se por estimativa
        const recuo = !alinhado || !t.pares.some((x) => x[0] === 11) ? null : h === 1 || h === 4 ? l / 2 : h === 2 ? l : 0
        const x = recuo === null ? num(t, 10) : num(t, 11) - Math.cos(a) * recuo, y = recuo === null ? num(t, 20) : num(t, 21) - Math.sin(a) * recuo
        escrever(t, x, y, altura, num(t, 50), [s], false)
      }
      switch (e.tipo) {
        case 'LINE': guardar([num(e, 10), num(e, 20), num(e, 11), num(e, 21)], false, false); break
        case 'CIRCLE': guardar(arco(num(e, 10), num(e, 20), num(e, 40), 0, 2 * Math.PI).slice(0, -2), true, true); break
        case 'ARC': { const a = (num(e, 50) * Math.PI) / 180; let b = (num(e, 51) * Math.PI) / 180; while (b <= a) b += 2 * Math.PI; guardar(arco(num(e, 10), num(e, 20), num(e, 40), a, b), false, true); break }
        case 'LWPOLYLINE': {
          const v: { x: number; y: number; b: number }[] = []
          for (const [c, s] of e.pares) { const n = parseFloat(s); if (c === 10) v.push({ x: n, y: 0, b: 0 }); else if (v.length && c === 20) v[v.length - 1].y = n; else if (v.length && c === 42) v[v.length - 1].b = n }
          const f = !!(num(e, 70) & 1); guardar(comCurvas(v, f), f, v.some((q) => q.b)); break
        }
        case 'POLYLINE': {
          // Malhas 3D não são linhas
          if (num(e, 70) & (16 | 64)) { fora[e.tipo] = (fora[e.tipo] ?? 0) + 1; break }
          const f = !!(num(e, 70) & 1), v = e.filhos.filter((q) => !(num(q, 70) & 16)).map((q) => ({ x: num(q, 10), y: num(q, 20), b: num(q, 42) }))
          guardar(comCurvas(v, f), f, v.some((q) => q.b)); break
        }
        case 'TEXT': umTexto(e); break
        case 'MTEXT': {
          const s = e.pares.filter((x) => x[0] === 3 || x[0] === 1).map((x) => x[1]).join(''), dir = e.pares.some((x) => x[0] === 11) ? (Math.atan2(num(e, 21), num(e, 11)) * 180) / Math.PI : num(e, 50)
          escrever(e, num(e, 10), num(e, 20), num(e, 40), dir, linhasMtext(s), num(e, 71, 1) <= 3); break
        }
        case 'INSERT': {
          e.filhos.forEach(umTexto)
          const b = blocos.get(str(e, 2).toUpperCase())
          if (!b || b.invisivel) break
          if (nivel >= MAX_FUNDO) throw new Grande()
          const sx = num(e, 41, 1) || 1, sy = num(e, 42, 1) || 1, a = (num(e, 50) * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a)
          const colunas = Math.max(1, num(e, 70, 1)), filas = Math.max(1, num(e, 71, 1))
          if (colunas * filas > 10_000) throw new Grande()
          for (let i = 0; i < colunas; i++) for (let j = 0; j < filas; j++) {
            if (++numeros > MAX_NUMEROS) throw new Grande()
            const ox = i * num(e, 44), oy = j * num(e, 45)
            const n: Matriz = [cos * sx, sin * sx, -sin * sy, cos * sy, num(e, 10) + cos * ox - sin * oy, num(e, 20) + sin * ox + cos * oy]
            por(b.ents, compor(M, compor(n, [1, 0, 0, 1, -b.base[0], -b.base[1]])), layer, nivel + 1)
          }
          break
        }
        default: fora[e.tipo] = (fora[e.tipo] ?? 0) + 1
      }
    }
  }
  try { por(desenho, IDENTIDADE, null, 0) } catch (e) { if (e instanceof Grande) return { erro: 'grande' }; throw e }
  if (!tracos.length && !textos.length) return { erro: 'vazio' }
  return { unidade, layers: [...layers.values()].filter((l) => l.objetos), tracos, textos, folha, fora }
}
