// Legenda automática: materiais usados, agrupados pelas artes do projeto e numerados por essa ordem.
import { material, type Material } from './materiais'
import { pecasDe } from './pecas'
import type { Documento, Objeto } from './tipos'

export interface GrupoLegenda { arteId: string | null; nome: string | null; itens: { numero: number; material: Material }[] }

export const objetosVisiveis = (doc: Documento): Objeto[] => {
  const visiveis = new Set(doc.layers.filter((l) => l.visivel).map((l) => l.id))
  return doc.objetos.filter((o) => visiveis.has(o.layerId))
}
/** Arte do material neste projeto; null se foi apagada. */
export function arteDe(doc: Documento, m: Material): string | null {
  const id = doc.arteDeMaterial[m.id] ?? m.arte
  return doc.artes.some((a) => a.id === id) ? id : null
}
/** Agrupa materiais pelas artes do projeto. Os que ficaram sem arte vêm no fim, com nome null. */
export function agrupar(doc: Documento, lista: Material[]): { arteId: string | null; nome: string | null; materiais: Material[] }[] {
  return [...doc.artes.map((a) => ({ arteId: a.id as string | null, nome: a.nome as string | null })), { arteId: null, nome: null }]
    .map((g) => ({ ...g, materiais: lista.filter((m) => arteDe(doc, m) === g.arteId) }))
    .filter((g) => g.materiais.length > 0)
}
export function construirLegenda(doc: Documento): GrupoLegenda[] {
  const usados = [...new Set(objetosVisiveis(doc).flatMap(pecasDe).map((p) => p.materialId))].map((id) => material(id, doc.materiais))
  let numero = 0
  return agrupar(doc, usados).map(({ arteId, nome, materiais }) => ({ arteId, nome, itens: materiais.map((m) => ({ numero: ++numero, material: m })) }))
}
export const numerosDaLegenda = (g: GrupoLegenda[]) => new Map(g.flatMap((x) => x.itens.map((i) => [i.material.id, i.numero] as const)))
