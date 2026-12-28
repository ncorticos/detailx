// Biblioteca pessoal: ficheiro próprio, junção sem perdas, filtros e cópias dentro do projeto.
import { eProprio, lerMaterial, mesmaFicha, novoIdMaterial } from './fichaMaterial'
import { materiais, simplificar, type Material } from './materiais'
import type { Documento, Objeto } from './tipos'
import { Invalido, lista, semRepetir } from './validar'

export const FORMATO_BIBLIOTECA = 'detalhes-construtivos-biblioteca'
export type LeituraBiblioteca = { materiais: Material[] } | { erro: 'ilegivel' | 'outroFormato' | 'versaoNova' | 'invalido'; onde?: string }

export const escreverBiblioteca = (m: Material[]) => JSON.stringify({ formato: FORMATO_BIBLIOTECA, versao: 1, materiais: m }, null, 2) + '\n'
export function lerMateriais(v: unknown, onde: string): Material[] {
  const m = lista(v, onde).map((x, i) => lerMaterial(x, `${onde}[${i}]`))
  semRepetir(m.map((x) => x.id), onde)
  return m
}
export function lerBiblioteca(conteudo: string): LeituraBiblioteca {
  let d: Record<string, unknown> | null
  try { d = JSON.parse(conteudo.replace(/^\uFEFF/, '')) } catch { return { erro: 'ilegivel' } }
  if (!d || typeof d !== 'object' || d.formato !== FORMATO_BIBLIOTECA) return { erro: 'outroFormato' }
  if (d.versao !== 1) return typeof d.versao === 'number' && d.versao > 1 ? { erro: 'versaoNova' } : { erro: 'invalido', onde: 'versao' }
  try { return { materiais: lerMateriais(d.materiais, 'materiais') } } catch (e) {
    if (e instanceof Invalido) return { erro: 'invalido', onde: e.message }
    throw e
  }
}

/** Junta sem escrever por cima: uma versão diferente do mesmo material entra ao lado, com `sufixo` no nome. */
export function juntar(atual: Material[], novos: Material[], sufixo: string): { materiais: Material[]; acrescentados: number } {
  const todos = [...atual]
  for (const m of novos) {
    const existente = todos.find((x) => x.id === m.id)
    if (!existente) { todos.push(m); continue }
    if (mesmaFicha(existente, m)) continue
    const copia = { ...m, id: novoIdMaterial(), nome: `${m.nome} ${sufixo}` }
    if (!todos.some((x) => mesmaFicha({ ...x, id: copia.id }, copia))) todos.push(copia)
  }
  return { materiais: todos, acrescentados: todos.length - atual.length }
}

const idsDe = (o: Objeto): (string | undefined)[] => (o.tipo === 'elemento' ? o.camadas.map((c) => c.materialId) : 'materialId' in o ? [o.materialId] : [])
/** Acrescenta ao documento a cópia dos materiais próprios que passou a usar. */
export function comMateriaisUsados(doc: Documento, biblioteca: Material[]): Documento {
  const tem = new Set(doc.materiais.map((m) => m.id))
  const faltam = new Set(doc.objetos.flatMap(idsDe).filter((i): i is string => !!i && eProprio(i) && !tem.has(i)))
  const copias = faltam.size ? biblioteca.filter((m) => faltam.has(m.id)) : []
  return copias.length ? { ...doc, materiais: [...doc.materiais, ...copias] } : doc
}
/** Próprios primeiro, depois os genéricos. Quando há duas versões, vale a da primeira lista. */
export const todosMateriais = (primeira: Material[], segunda: Material[]): Material[] => {
  const ids = new Set(primeira.map((m) => m.id))
  return [...primeira, ...segunda.filter((m) => !ids.has(m.id)), ...materiais]
}

export interface Filtros { texto: string; arte: string; origem: 'todos' | 'genericos' | 'meus'; dados: 'todos' | 'com' | 'sem'; condutibilidadeMax: number | null }
export const SEM_FILTROS: Filtros = { texto: '', arte: '', origem: 'todos', dados: 'todos', condutibilidadeMax: null }
export const temDados = (m: Material) => !!m.resistencias?.length || Object.values(m.propriedades).some(Boolean)

/** Palavras soltas no nome, fabricante e referência, sem ligar a acentos nem maiúsculas. */
export function procurar(lista: Material[], texto: string): Material[] {
  const palavras = simplificar(texto).split(/\s+/).filter(Boolean)
  return lista.filter((m) => { const s = simplificar([m.nome, m.fabricante, m.referencia].join(' ')); return palavras.every((p) => s.includes(p)) })
}
export function filtrar(lista: Material[], f: Filtros, meus: ReadonlySet<string>): Material[] {
  return procurar(lista, f.texto).filter((m) => (!f.arte || m.arte === f.arte)
    && (f.origem === 'todos' || (f.origem === 'meus' ? meus.has(m.id) : !eProprio(m.id)))
    && (f.dados === 'todos' || (f.dados === 'com') === temDados(m))
    && (f.condutibilidadeMax === null || (m.propriedades.condutibilidade?.valor ?? Infinity) <= f.condutibilidadeMax))
}
