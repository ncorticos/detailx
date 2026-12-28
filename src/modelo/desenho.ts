// Transforma o documento numa lista de formas simples, a mesma para PDF, SVG e DXF.
// Todas as medidas de uma forma estão na unidade do seu espaço: mm do modelo ou mm de papel. y para cima.
import { ALTURA_COTA, cotaSimples, cotasElemento, TRACO_COTA, type DesenhoCota } from './cotas'
import { pontosRotura } from './geometria'
import { construirLegenda, numerosDaLegenda, objetosVisiveis } from './legenda'
import { larguraHelvetica } from './letras'
import { material, type Material } from './materiais'
import { contornos, pecaEm, pecasDe, TRACO_FOLHA, tracosFolha } from './pecas'
import { gerarTrama, type PontoTrama, type Segmento } from './tramas'
import type { Caixa, Documento, Objeto, Ponto } from './tipos'

/** `layer` é o id do layer do documento, ou null na folha e na legenda. */
interface Comum { layer: string | null; cor: string
  /** Id do material que esta forma desenha. */
  material?: string
  /** Cota, texto ou chamada. */
  nota?: true }
export type Forma = Comum & (
  | { t: 'area'; poligono: Ponto[] }
  | { t: 'tracos'; segmentos: Segmento[]; espessura: number; trama?: boolean }
  | { t: 'polilinha'; pontos: Ponto[]; fechada: boolean; espessura: number }
  | { t: 'circulo'; centro: Ponto; raio: number; espessura: number; fundo?: string }
  | { t: 'pontos'; pontos: PontoTrama[] }
  | { t: 'texto'; x: number; y: number; tamanho: number; texto: string; ancora: 'inicio' | 'meio'; negrito?: boolean }
)
export const TINTA = '#22282b'
const RAIO_ETIQUETA = 2.2

/** Mistura duas cores: as tramas ficam opacas e iguais em todos os formatos. */
export function misturar(a: string, b: string, k: number): string {
  const c = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16)
  return '#' + [1, 3, 5].map((i) => Math.round(c(a, i) * k + c(b, i) * (1 - k)).toString(16).padStart(2, '0')).join('')
}

/** Enchimento e trama de um polígono. */
export function formasMaterial(m: Material, poligono: Ponto[], p: number, eixo: number, base: Comum): Forma[] {
  const { segmentos, pontos } = gerarTrama(m.trama, poligono, p, eixo)
  const cor = misturar(base.cor, m.cor, 0.6)
  base = { ...base, material: m.id }
  const r: Forma[] = [{ ...base, cor: m.cor, t: 'area', poligono }]
  if (segmentos.length) r.push({ ...base, cor, t: 'tracos', segmentos, espessura: 0.12 * p, trama: true })
  if (pontos.length) r.push({ ...base, cor, t: 'pontos', pontos })
  return r
}

/** Desenho em mm do modelo. Sem `corUnica`, cada objeto leva a cor do seu layer. */
export function formasDesenho(doc: Documento, corUnica?: string): Forma[] {
  const p = doc.escala
  const objetos = objetosVisiveis(doc)
  const arestas = contornos(objetos.flatMap(pecasDe))
  const numeros = numerosDaLegenda(construirLegenda(doc))
  const cores = new Map(doc.layers.map((l) => [l.id, corUnica ?? l.cor]))

  const de = (o: Objeto): Forma[] => {
    const base: Comum = { layer: o.layerId, cor: cores.get(o.layerId)! }
    const traco = 0.25 * p
    const pecas = pecasDe(o).map((q) => ({ q, m: material(q.materialId, doc.materiais) }))
    const cheios = [
      ...pecas.flatMap(({ q, m }) => formasMaterial(m, q.poligono, p, q.eixo, base)),
      ...pecas.filter(({ q }) => q.ret).sort((a, b) => a.m.contorno - b.m.contorno)
        .map(({ q, m }): Forma => ({ ...base, material: m.id, t: 'tracos', segmentos: tracosFolha(q, p) ? [] : arestas.get(q.chave)!, espessura: m.contorno * p })).filter((f) => f.t !== 'tracos' || f.segmentos.length),
      ...pecas.flatMap(({ q, m }): Forma[] => { const segmentos = tracosFolha(q, p); return segmentos ? [{ ...base, cor: m.cor, material: m.id, t: 'tracos', segmentos, espessura: TRACO_FOLHA * p }] : [] }),
    ]
    const cotas = (d: DesenhoCota): Forma[] => [
      { ...base, nota: true, t: 'tracos', segmentos: d.segmentos, espessura: TRACO_COTA * p },
      ...d.textos.map((n): Forma => ({ ...base, nota: true, t: 'texto', ...n, tamanho: ALTURA_COTA * p })),
    ]
    switch (o.tipo) {
      case 'linha': return [{ ...base, t: 'tracos', segmentos: [[o.a.x, o.a.y, o.b.x, o.b.y]], espessura: traco }]
      case 'rotura': return [{ ...base, t: 'polilinha', pontos: pontosRotura(o, p), fechada: false, espessura: traco }]
      case 'polilinha': return [...cheios, { ...base, ...(pecas.length ? { material: pecas[0].m.id } : {}), t: 'polilinha', pontos: o.pontos, fechada: o.fechada, espessura: traco }]
      case 'retangulo': return o.materialId ? cheios : [{ ...base, t: 'polilinha', fechada: true, espessura: traco, pontos: [{ x: o.x, y: o.y }, { x: o.x + o.largura, y: o.y }, { x: o.x + o.largura, y: o.y + o.altura }, { x: o.x, y: o.y + o.altura }] }]
      case 'circulo': return [...cheios, { ...base, ...(pecas.length ? { material: pecas[0].m.id } : {}), t: 'circulo', centro: o.centro, raio: o.raio, espessura: traco }]
      case 'texto': return o.conteudo.trim() ? [{ ...base, nota: true, t: 'texto', x: o.pos.x, y: o.pos.y, tamanho: o.altura * p, texto: o.conteudo, ancora: 'inicio' }] : []
      case 'cota': return cotas(cotaSimples(o, p))
      case 'elemento': return [...cheios, ...(o.cotas ? cotas(cotasElemento(o, p)) : [])]
      case 'etiqueta': {
        const r = RAIO_ETIQUETA * p, d = Math.hypot(o.b.x - o.a.x, o.b.y - o.a.y)
        const n = numeros.get(pecaEm(objetos, o.a)?.materialId ?? '')
        const formas: Forma[] = [{ ...base, t: 'circulo', centro: o.a, raio: 0.45 * p, espessura: 0, fundo: base.cor }]
        // A linha para na borda do círculo, para não cruzar o número no DXF, que não tem fundos
        if (d > r) formas.push({ ...base, t: 'tracos', espessura: 0.15 * p, segmentos: [[o.a.x, o.a.y, o.b.x - ((o.b.x - o.a.x) / d) * r, o.b.y - ((o.b.y - o.a.y) / d) * r]] })
        formas.push({ ...base, t: 'circulo', centro: o.b, raio: r, espessura: 0.2 * p, fundo: '#ffffff' },
          { ...base, t: 'texto', x: o.b.x, y: o.b.y - 0.9 * p, tamanho: 2.5 * p, texto: String(n ?? '?'), ancora: 'meio', negrito: true })
        return formas.map((f) => ({ ...f, nota: true }))
      }
    }
  }
  return objetos.flatMap(de)
}

/** Passa formas para outro espaço: multiplica por `k` e desloca. */
export function transformar(formas: Forma[], k: number, dx: number, dy: number): Forma[] {
  const q = (p: Ponto): Ponto => ({ x: p.x * k + dx, y: p.y * k + dy })
  return formas.map((f): Forma => {
    switch (f.t) {
      case 'area': return { ...f, poligono: f.poligono.map(q) }
      case 'tracos': return { ...f, espessura: f.espessura * k, segmentos: f.segmentos.map(([a, b, c, d]) => [a * k + dx, b * k + dy, c * k + dx, d * k + dy]) }
      case 'polilinha': return { ...f, espessura: f.espessura * k, pontos: f.pontos.map(q) }
      case 'circulo': return { ...f, centro: q(f.centro), raio: f.raio * k, espessura: f.espessura * k }
      case 'pontos': return { ...f, pontos: f.pontos.map((p) => ({ ...q(p), raio: p.raio * k })) }
      case 'texto': return { ...f, ...q(f), tamanho: f.tamanho * k }
    }
  })
}

export function caixaFormas(formas: Forma[]): Caixa | null {
  const c: Caixa = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity }
  const junta = (x: number, y: number, m = 0) => { c.x1 = Math.min(c.x1, x - m); c.x2 = Math.max(c.x2, x + m); c.y1 = Math.min(c.y1, y - m); c.y2 = Math.max(c.y2, y + m) }
  for (const f of formas) switch (f.t) {
    case 'area': f.poligono.forEach((p) => junta(p.x, p.y)); break
    case 'tracos': f.segmentos.forEach(([x1, y1, x2, y2]) => { junta(x1, y1, f.espessura / 2); junta(x2, y2, f.espessura / 2) }); break
    case 'polilinha': f.pontos.forEach((p) => junta(p.x, p.y, f.espessura / 2)); break
    case 'circulo': junta(f.centro.x, f.centro.y, f.raio + f.espessura / 2); break
    case 'texto': {
      const l = larguraHelvetica(f.texto, f.tamanho, f.negrito), x = f.ancora === 'meio' ? f.x - l / 2 : f.x
      junta(x, f.y - f.tamanho * 0.22); junta(x + l, f.y + f.tamanho * 0.75)
    }
  }
  return c.x1 <= c.x2 ? c : null
}
