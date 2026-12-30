// Decide em que layer do DXF fica cada coisa: por arte, por arte e material, ou como no desenho.
import { citado } from '../textos/idioma'
import { formasDesenho, type Forma } from '../modelo/desenho'
import { arteDe, construirLegenda } from '../modelo/legenda'
import { material } from '../modelo/materiais'
import type { Documento } from '../modelo/tipos'
import type { Textos } from '../textos/pt'

export const MODOS_DXF = ['arte', 'material', 'desenho'] as const
export type ModoDxf = (typeof MODOS_DXF)[number]
export interface LayerDxf { nome: string; leva: string; aci: number }
export const ACI: [number, string][] = [[1, '#ff0000'], [2, '#ffff00'], [3, '#00ff00'], [4, '#00ffff'], [5, '#0000ff'], [6, '#ff00ff'], [7, '#000000'], [8, '#808080'],
  [14, '#990000'], [34, '#994c00'], [94, '#009900'], [134, '#009999'], [174, '#000099'], [194, '#4c0099'], [214, '#990099']]
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const corAci = (h: string) => {
  const c = rgb(h), d = (x: string) => rgb(x).reduce((s, v, i) => s + (v - c[i]) ** 2, 0)
  return ACI.reduce((m, x) => (d(x[1]) < d(m[1]) ? x : m))[0]
}
/** Uma cor por arte, à vez, que se leia em fundo claro e escuro. */
const CORES_ARTE = [134, 1, 34, 94, 6, 14, 5, 214]
/** O R12 só aceita letras simples, algarismos, $, - e _ nos nomes de layers, até 31 caracteres, já com o fim _TRAMAS. */
const nomeSimples = (s: string, max = 20) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/ d[aeo]s? /gi, ' ').replace(/[^A-Za-z0-9$_-]+/g, '_').toUpperCase().replace(/^_+/, '').slice(0, max).replace(/_+$/, '') || 'LAYER'

/** Layers a criar, sem os das tramas, e o nome do layer de cada forma. */
export function layersDxf(doc: Documento, t: Textos, modo: ModoDxf): { layers: LayerDxf[]; de(f: Forma): string } {
  const usados = new Set(['0', 'LEGENDA']), layers: LayerDxf[] = [], nomes = new Map<string, string>()
  const criar = (chave: string, raiz: string, leva: string, aci: number) => {
    let nome = raiz
    for (let i = 2; usados.has(nome) || usados.has(`${nome}_TRAMAS`); i++) nome = `${raiz}_${i}`
    usados.add(nome).add(`${nome}_TRAMAS`); nomes.set(chave, nome); layers.push({ nome, leva, aci })
  }
  const formas = formasDesenho(doc), arte = (id: string) => arteDe(doc, material(id, doc.materiais)) ?? ''
  const chave = (f: Forma) => (modo === 'desenho' ? `l:${f.layer}` : f.material !== undefined ? (modo === 'arte' ? `a:${arte(f.material)}` : `m:${f.material}`) : f.nota ? 'notas' : `l:${f.layer}`)
  const presentes = new Set(formas.map(chave))
  if (modo !== 'desenho') construirLegenda(doc).forEach((g, i) => {
    const nome = g.nome ?? t.legenda.porAtribuir, cor = CORES_ARTE[i % CORES_ARTE.length]
    if (modo === 'arte') criar(`a:${g.arteId ?? ''}`, nomeSimples(nome), g.itens.map((x) => x.material.nome).join(', '), cor)
    else for (const { material: m } of g.itens) criar(`m:${m.id}`, `${nomeSimples(nome, 8)}-${nomeSimples(m.nome, 13)}`, m.nome, cor)
  })
  if (presentes.has('notas')) criar('notas', nomeSimples(t.dxf.notas), t.dxf.levaNotas, 7)
  // Como no desenho vão todos, mesmo vazios
  for (const l of doc.layers) if (modo === 'desenho' || presentes.has(`l:${l.id}`)) criar(`l:${l.id}`, nomeSimples(l.nome), modo === 'desenho' ? `${t.dxf.levaLayer} ${citado(l.nome)}` : `${t.dxf.levaSoltos} ${citado(l.nome)}`, corAci(l.cor))
  return { layers, de: (f) => nomes.get(chave(f))! }
}
