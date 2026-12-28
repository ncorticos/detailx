// Trabalhar no desenho só com o teclado: passo de cada seta, objeto seguinte e o que o leitor de ecrã diz.
import { limites } from './geometria'
import { objetosVisiveis } from './legenda'
import { material } from './materiais'
import { formatarMm } from './numeros'
import { pecaEm } from './pecas'
import type { Documento, Objeto, Ponto } from './tipos'
import type { Textos } from '../textos/pt'
import { paraEcra, type Vista } from './vista'

const SETAS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }
/** Deslocação de uma seta, em mm: um passo, ou dez com Shift. */
export function passoDaSeta(tecla: string, shift: boolean, passo: number): Ponto | null {
  const s = SETAS[tecla], k = passo * (shift ? 10 : 1)
  return s ? { x: s[0] * k || 0, y: s[1] * k || 0 } : null
}

export const editaveis = (doc: Documento): Objeto[] => {
  const livres = new Set(doc.layers.filter((l) => l.visivel && !l.bloqueado).map((l) => l.id))
  return doc.objetos.filter((o) => livres.has(o.layerId))
}
/** Objeto a seguir ao escolhido, às voltas. Sem escolhido, o primeiro (ou o último, para trás). */
export function seguinte(doc: Documento, selecao: string[], para: 1 | -1): Objeto | null {
  const l = editaveis(doc), i = l.findIndex((o) => o.id === selecao[0])
  return l.length ? l[i < 0 ? (para > 0 ? 0 : l.length - 1) : (i + para + l.length) % l.length] : null
}

export const centro = (o: Objeto): Ponto => { const c = limites(o); return { x: (c.x1 + c.x2) / 2, y: (c.y1 + c.y2) / 2 } }
/** Desloca a vista só se o ponto estiver fora dela ou encostado à margem. */
export function trazer(v: Vista, p: Ponto, largura: number, altura: number, margem: number): Vista {
  const e = paraEcra(v, p), dentro = (n: number, max: number) => Math.min(Math.max(n, margem), Math.max(margem, max - margem))
  const dx = dentro(e.x, largura) - e.x, dy = dentro(e.y, altura) - e.y
  return dx || dy ? { ...v, ox: v.ox + dx, oy: v.oy + dy } : v
}

export function dizerPonto(doc: Documento, p: Ponto, t: Textos): string {
  const peca = pecaEm(objetosVisiveis(doc), p)
  return `x ${formatarMm(p.x)}, y ${formatarMm(p.y)} mm. ${peca ? material(peca.materialId, doc.materiais).nome : t.teclado.semMaterial}`
}
export function dizerSelecao(doc: Documento, selecao: string[], t: Textos): string {
  if (!selecao.length) return ''
  if (selecao.length > 1) return `${selecao.length} ${t.selecao.varios}`
  const l = editaveis(doc), i = l.findIndex((o) => o.id === selecao[0]), o = l[i]
  if (!o) return ''
  const c = limites(o), id = 'materialId' in o ? o.materialId : undefined
  const nome = [o.tipo === 'elemento' ? o.nome : t.tipos[o.tipo], o.tipo === 'texto' ? o.conteudo : id ? material(id, doc.materiais).nome : ''].filter(Boolean).join(', ')
  return `${nome}. ${i + 1} ${t.folha.de} ${l.length}. x ${formatarMm(c.x1)}, y ${formatarMm(c.y1)} mm`
}
