// Um detalhe escrito dentro de uma ligação: vai na parte depois do #, que o browser não envia a nenhum servidor.
import { EN } from '../textos/idioma'
import { projetoNaLingua } from '../textos/projetoNaLingua'
import { lerProjeto } from '../modelo/ficheiro'
import { construirLegenda, objetosVisiveis } from '../modelo/legenda'
import { artesIniciais } from '../modelo/materiais'
import { documentoDe } from '../modelo/projeto'
import type { Documento, Objeto, Ponto, Projeto, Versao } from '../modelo/tipos'
import { mesmoDesenho } from '../modelo/versoes'

/** Onde a app está publicada. As ligações apontam sempre para aqui, mesmo feitas noutro endereço. */
export const ENDERECO = 'https://ncorticos.github.io/detailx/'
const FORMATO = 1
/** Limite do que uma ligação pode conter depois de aberta, para uma ligação maliciosa não encher a memória. */
const MAX_ABERTO = 2_000_000

export interface DaVersao { numero: number; data: string }
export type LeituraLigacao = { doc: Documento; versao: DaVersao } | { erro: 'vazia' | 'estragada' | 'nova' }

const r = (n: number) => Math.round(n * 100) / 100
const P = (p: Ponto) => [r(p.x), r(p.y)]

/** Lista curta com o que se vê no desenho. Layers ocultos, nomes de layers e de elementos, comentários e propriedades não vão. */
export function compactar(d: Documento, versao: DaVersao): unknown[] {
  const objetos = objetosVisiveis(d), layers = d.layers.filter((l) => objetos.some((o) => o.layerId === l.id))
  const usados = new Set(construirLegenda(d).flatMap((g) => g.itens.map((i) => i.material.id)))
  const de = (o: Objeto): unknown[] => {
    switch (o.tipo) {
      case 'linha': return ['l', ...P(o.a), ...P(o.b)]
      case 'rotura': return ['r', ...P(o.a), ...P(o.b)]
      case 'polilinha': return ['p', +o.fechada, o.materialId ?? 0, ...o.pontos.flatMap(P)]
      case 'retangulo': return ['q', r(o.x), r(o.y), r(o.largura), r(o.altura), o.materialId ?? 0]
      case 'circulo': return ['c', ...P(o.centro), r(o.raio), o.materialId ?? 0]
      case 'texto': return ['t', ...P(o.pos), o.altura, o.conteudo]
      case 'cota': return ['d', ...P(o.a), ...P(o.b), ...P(o.pos), o.direcao[0]]
      case 'etiqueta': return ['e', ...P(o.a), ...P(o.b)]
      case 'elemento': return ['w', r(o.x), r(o.y), r(o.comprimento), o.direcao[0], +o.cotas, ...o.camadas.flatMap((c) => [c.materialId, r(c.espessura)])]
    }
  }
  const artes = JSON.stringify(d.artes) === JSON.stringify(artesIniciais()) ? 0 : d.artes.map((a) => [a.id, a.nome])
  const trocas = Object.entries(d.arteDeMaterial).filter(([m]) => usados.has(m))
  const proprios = d.materiais.filter((m) => usados.has(m.id)).map((m) => [m.id, m.nome, m.arte, m.cor, m.trama, m.contorno])
  return [FORMATO, d.codigo, d.nome, d.projeto, versao.numero, Math.floor(Date.parse(versao.data) / 60_000), d.escala, layers.map((l) => l.cor), artes, trocas.length ? trocas : 0, proprios.length ? proprios : 0,
    objetos.map((o) => [layers.findIndex((l) => l.id === o.layerId), ...de(o)])]
}

/** Refaz o ficheiro de projeto e passa-o pela mesma validação de um ficheiro aberto do disco. */
export function descompactar(v: unknown): LeituraLigacao {
  try {
    if (!Array.isArray(v)) return { erro: 'estragada' }
    if (typeof v[0] === 'number' && v[0] > FORMATO) return { erro: 'nova' }
    if (v[0] !== FORMATO) return { erro: 'estragada' }
    const [, codigo, nome, projeto, numero, minutos, escala, cores, artes, trocas, proprios, objetos] = v
    if (!Number.isInteger(numero) || numero < 1 || !Number.isFinite(minutos)) return { erro: 'estragada' }
    const direcao = (s: unknown) => (s === 'v' ? 'vertical' : 'horizontal'), mat = (m: unknown) => (m ? { materialId: m } : {})
    const de = ([layer, t, ...x]: any[], i: number) => {
      const base = { id: `o${i}`, layerId: `l${layer}` }, q = (n: number) => ({ x: x[n], y: x[n + 1] })
      const pares = (l: any[]) => Array.from({ length: Math.ceil(l.length / 2) }, (_, k) => [l[2 * k], l[2 * k + 1]])
      switch (t) {
        case 'l': return { ...base, tipo: 'linha', a: q(0), b: q(2) }
        case 'r': return { ...base, tipo: 'rotura', a: q(0), b: q(2) }
        case 'p': return { ...base, tipo: 'polilinha', fechada: !!x[0], ...mat(x[1]), pontos: pares(x.slice(2)).map(([a, b]) => ({ x: a, y: b })) }
        case 'q': return { ...base, tipo: 'retangulo', x: x[0], y: x[1], largura: x[2], altura: x[3], ...mat(x[4]) }
        case 'c': return { ...base, tipo: 'circulo', centro: q(0), raio: x[2], ...mat(x[3]) }
        case 't': return { ...base, tipo: 'texto', pos: q(0), altura: x[2], conteudo: x[3] }
        case 'd': return { ...base, tipo: 'cota', a: q(0), b: q(2), pos: q(4), direcao: direcao(x[6]) }
        case 'e': return { ...base, tipo: 'etiqueta', a: q(0), b: q(2), objetoId: '' }
        case 'w': return { ...base, tipo: 'elemento', nome: '', x: x[0], y: x[1], comprimento: x[2], direcao: direcao(x[3]), cotas: !!x[4], camadas: pares(x.slice(5)).map(([materialId, espessura], k) => ({ id: `o${i}c${k}`, materialId, espessura })) }
        default: return null
      }
    }
    const l = lerProjeto(JSON.stringify({
      formato: 'detalhes-construtivos', versao: 2, nome: projeto,
      artes: artes === 0 ? artesIniciais() : artes.map(([id, n]: any[]) => ({ id, nome: n })),
      arteDeMaterial: trocas === 0 ? {} : Object.fromEntries(trocas),
      materiais: proprios === 0 ? [] : proprios.map(([id, n, arte, cor, trama, contorno]: any[]) => ({ id, nome: n, arte, cor, trama, contorno, propriedades: {} })),
      detalhes: [{ id: 'd', codigo, nome, nota: '', escala, layers: (cores.length ? cores : ['#000000']).map((cor: unknown, i: number) => ({ id: `l${i}`, nome: '', cor, visivel: true, bloqueado: false })), objetos: objetos.map(de) }],
    }))
    return 'projeto' in l ? { doc: documentoDe(projetoNaLingua(l.projeto), 'd'), versao: { numero, data: new Date(minutos * 60_000).toISOString() } } : { erro: 'estragada' }
  } catch { return { erro: 'estragada' } }
}

async function passar(dados: Uint8Array<ArrayBuffer>, por: CompressionStream | DecompressionStream, max = Infinity): Promise<Uint8Array<ArrayBuffer>> {
  const leitor = new Blob([dados]).stream().pipeThrough(por).getReader(), partes: Uint8Array<ArrayBuffer>[] = []
  let total = 0
  for (;;) {
    const { done, value } = await leitor.read()
    if (done) break
    total += value.length
    if (total > max) { await leitor.cancel(); throw new Error('grande') }
    partes.push(value)
  }
  return new Uint8Array(await new Blob(partes).arrayBuffer())
}
/** Texto comprimido, só com letras que podem ir numa ligação. */
export async function comprimir(texto: string): Promise<string> {
  const b = await passar(new TextEncoder().encode(texto), new CompressionStream('deflate-raw'))
  return btoa(Array.from(b, (c) => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
export async function descomprimir(s: string): Promise<string> {
  const b = Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
  return new TextDecoder().decode(await passar(b, new DecompressionStream('deflate-raw'), MAX_ABERTO))
}
/** O que vai depois do #. */
export const escreverFragmento = (d: Documento, versao: DaVersao) => comprimir(JSON.stringify(compactar(d, versao)))
export async function lerFragmento(s: string): Promise<LeituraLigacao> {
  s = s.replace(/^#/, '')
  if (!s) return { erro: 'vazia' }
  try {
    return descompactar(JSON.parse(await descomprimir(s)))
  } catch { return { erro: 'estragada' } }
}
export const ligacao = (fragmento: string) => `${ENDERECO}v/${EN ? '?lang=en' : ''}#${fragmento}`

/** Versão guardada que é igual ao desenho atual: só essas se partilham, para se saber sempre o que está na obra. */
export function versaoAtual(p: Projeto, id: string): Versao | undefined {
  const d = p.detalhes.find((x) => x.id === id)
  return d?.versoes?.filter((v) => mesmoDesenho(v, d)).sort((a, b) => b.numero - a.numero)[0]
}
