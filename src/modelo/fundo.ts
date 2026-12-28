// Desenho de fundo: guia vinda de um DXF, por baixo do detalhe. Não entra na legenda, nas contas nem nas exportações.
import type { DxfLido } from './lerDxf'
import { limitesTodos } from './geometria'
import type { Caixa, Documento, Ponto } from './tipos'
import { falhar, lista, medida, numero, objeto, semRepetir, sim, texto } from './validar'

export interface LayerFundo { nome: string; visivel: boolean; objetos: number }
/** `p` são as coordenadas seguidas, x y x y, em mm. `layer` é a posição na lista de layers. */
export interface TracoFundo { layer: number; p: number[]; fechada: boolean
  /** Arco desfeito em troços: só as pontas servem para agarrar. */
  curva: boolean }
export interface TextoFundo { layer: number; x: number; y: number; altura: number; rotacao: number; texto: string }
/** `unidade` é a do ficheiro, em mm. (dx, dy) é onde fica a origem do fundo no desenho; `intensidade` vai de 10 a 100. */
export interface Fundo { nome: string; unidade: number
  /** Escala da folha, quando o DXF é um layout em medidas de papel; senão, 1. */
  escala: number
  dx: number; dy: number; intensidade: number; layers: LayerFundo[]; tracos: TracoFundo[]; textos: TextoFundo[] }

/** Números guardados no máximo: o fundo vai dentro do ficheiro do projeto e da cópia automática do browser. */
export const MAX_FUNDO = 60_000
export const ESCALAS_FOLHA = [1, 2, 5, 10, 20, 50, 100, 200, 500]
export const UNIDADES_FUNDO = [1, 10, 1000, 25.4] as const
const cent = (v: number) => Math.round(v * 100) / 100

export function caixaTracos(tracos: { p: number[] }[], textos: Ponto[]): Caixa | null {
  const c = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity }
  const junta = (x: number, y: number) => { if (x < c.x1) c.x1 = x; if (x > c.x2) c.x2 = x; if (y < c.y1) c.y1 = y; if (y > c.y2) c.y2 = y }
  for (const { p } of tracos) for (let i = 0; i < p.length; i += 2) junta(p[i], p[i + 1])
  for (const q of textos) junta(q.x, q.y)
  return c.x1 <= c.x2 ? c : null
}
/** O que se escolheu trazer. */
export const escolher = (d: DxfLido, layers: Set<string>) => ({ tracos: d.tracos.filter((x) => layers.has(x.layer)), textos: d.textos.filter((x) => layers.has(x.layer)) })
export const pesoDe = (e: { tracos: { p: number[] }[]; textos: unknown[] }) => e.tracos.reduce((s, x) => s + x.p.length, 0) + e.textos.length * 4

/** Quando o ficheiro não diz as unidades: um desenho com menos de 100 unidades de lado está quase de certeza em metros. */
export const unidadeProvavel = (d: DxfLido): number => {
  if (d.unidade) return d.unidade
  const c = caixaTracos(d.tracos, d.textos)
  return c && Math.max(c.x2 - c.x1, c.y2 - c.y1) < 100 ? 1000 : 1
}

/** Converte para mm e põe o fundo no sítio: onde estava no CAD, se calhar em cima do desenho; senão, centrado nele. */
export function criarFundo(d: DxfLido, nome: string, unidade: number, layers: Set<string>, doc: Documento, escala = 1): Fundo | 'vazio' | 'grande' {
  const e = escolher(d, layers), c = caixaTracos(e.tracos, e.textos)
  if (!c) return 'vazio'
  if (pesoDe(e) > MAX_FUNDO) return 'grande'
  const nomes = d.layers.filter((l) => layers.has(l.nome)), indice = new Map(nomes.map((l, i) => [l.nome, i])), u = unidade * escala
  const largura = (c.x2 - c.x1) * u, altura = (c.y2 - c.y1) * u
  // Guarda-se a partir do canto do desenho: as coordenadas de um levantamento podem ser enormes
  let dx = c.x1 * u, dy = c.y1 * u
  const meu = limitesTodos(doc.objetos, doc.escala)
  const sobre = meu ? dx <= meu.x2 && dx + largura >= meu.x1 && dy <= meu.y2 && dy + altura >= meu.y1 : Math.max(Math.abs(dx), Math.abs(dy)) < 5000
  if (!sobre) { dx = meu ? (meu.x1 + meu.x2 - largura) / 2 : 0; dy = meu ? (meu.y1 + meu.y2 - altura) / 2 : 0 }
  return {
    nome, unidade, escala, dx: cent(dx), dy: cent(dy), intensidade: 60, layers: nomes.map(({ nome: n, objetos }) => ({ nome: n, visivel: true, objetos })),
    tracos: e.tracos.map((x) => ({ layer: indice.get(x.layer)!, p: x.p.map((v, i) => cent((v - (i % 2 ? c.y1 : c.x1)) * u)), fechada: x.fechada, curva: x.curva })),
    textos: e.textos.map((x) => ({ layer: indice.get(x.layer)!, x: cent((x.x - c.x1) * u), y: cent((x.y - c.y1) * u), altura: Math.max(cent(x.altura * u), 0.01), rotacao: cent(x.rotacao), texto: x.texto })),
  }
}

const aVista = (f: Fundo) => ({ tracos: f.tracos.filter((x) => f.layers[x.layer].visivel), textos: f.textos.filter((x) => f.layers[x.layer].visivel) })
export function limitesFundo(f: Fundo): Caixa | null {
  const v = aVista(f), c = caixaTracos(v.tracos, v.textos)
  return c && { x1: c.x1 + f.dx, y1: c.y1 + f.dy, x2: c.x2 + f.dx, y2: c.y2 + f.dy }
}
/** Pontos a que as ferramentas se agarram: vértices das linhas e pontas dos arcos. */
export function pontosFundo(f: Fundo): Ponto[] {
  return aVista(f).tracos.flatMap(({ p, curva, fechada }) => {
    const em = (i: number): Ponto => ({ x: p[i] + f.dx, y: p[i + 1] + f.dy })
    if (!curva) return Array.from({ length: p.length / 2 }, (_, i) => em(i * 2))
    if (!fechada) return [em(0), em(p.length - 2)]
    const c = caixaTracos([{ p }], [])!
    return [{ x: (c.x1 + c.x2) / 2 + f.dx, y: (c.y1 + c.y2) / 2 + f.dy }]
  })
}

/** Caminho SVG, com y para baixo. */
export const caminho = (tracos: { p: number[]; fechada: boolean }[]) => tracos.map(({ p, fechada }) => {
  let s = `M${p[0]} ${-p[1]}L`
  for (let i = 2; i < p.length; i += 2) s += `${p[i]} ${-p[i + 1]} `
  return s + (fechada ? 'Z' : '')
}).join('')

/** No ficheiro, as coordenadas vão numa só linha de texto, para não encherem uma linha por número. */
export const escreverFundo = (f: Fundo) => ({ ...f, tracos: f.tracos.map((x) => ({ ...x, p: x.p.join(' ') })) })
export function lerFundo(v: unknown, onde: string): Fundo {
  const d = objeto(v, onde), em = (c: string) => `${onde}.${c}`
  const layers = lista(d.layers, em('layers')).map((x, i): LayerFundo => { const o = em(`layers[${i}]`), l = objeto(x, o); return { nome: texto(l.nome, `${o}.nome`), visivel: sim(l.visivel, `${o}.visivel`), objetos: numero(l.objetos, `${o}.objetos`) } })
  semRepetir(layers.map((l) => l.nome), em('layers'))
  const layer = (x: unknown, o: string) => { const n = numero(x, o); return Number.isInteger(n) && n >= 0 && n < layers.length ? n : falhar(o) }
  const intensidade = numero(d.intensidade, em('intensidade'))
  if (intensidade < 10 || intensidade > 100) falhar(em('intensidade'))
  const tracos = lista(d.tracos, em('tracos')).map((x, i): TracoFundo => {
    const o = em(`tracos[${i}]`), q = objeto(x, o), s = texto(q.p, `${o}.p`), p = s.split(' ').map((n) => numero(n ? Number(n) : null, `${o}.p`))
    if (p.length < 4 || p.length % 2) falhar(`${o}.p`)
    return { layer: layer(q.layer, `${o}.layer`), p, fechada: sim(q.fechada, `${o}.fechada`), curva: sim(q.curva, `${o}.curva`) }
  })
  const textos = lista(d.textos, em('textos')).map((x, i): TextoFundo => {
    const o = em(`textos[${i}]`), q = objeto(x, o)
    return { layer: layer(q.layer, `${o}.layer`), x: numero(q.x, `${o}.x`), y: numero(q.y, `${o}.y`), altura: medida(q.altura, `${o}.altura`), rotacao: numero(q.rotacao, `${o}.rotacao`), texto: texto(q.texto, `${o}.texto`) }
  })
  const f = { nome: texto(d.nome, em('nome')), unidade: medida(d.unidade, em('unidade')), escala: medida(d.escala, em('escala')), dx: numero(d.dx, em('dx')), dy: numero(d.dy, em('dy')), intensidade, layers, tracos, textos }
  if (pesoDe(f) > MAX_FUNDO) falhar(em('tracos'))
  return f
}
