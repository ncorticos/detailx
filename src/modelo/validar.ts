// Leitura segura de dados vindos de ficheiros: cada função devolve o valor certo ou diz onde está o erro.
import type { Ponto } from './tipos'

export class Invalido extends Error {}
export type Dados = Record<string, unknown>
export const falhar = (onde: string): never => { throw new Invalido(onde) }
const LIMITE = 1e7

export const objeto = (v: unknown, onde: string): Dados => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Dados) : falhar(onde))
export const lista = (v: unknown, onde: string): unknown[] => (Array.isArray(v) ? v : falhar(onde))
export const texto = (v: unknown, onde: string): string => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ') : falhar(onde))
export const id = (v: unknown, onde: string): string => (typeof v === 'string' && v ? v : falhar(onde))
export const numero = (v: unknown, onde: string): number => (typeof v === 'number' && Math.abs(v) <= LIMITE ? v : falhar(onde))
export const medida = (v: unknown, onde: string): number => (numero(v, onde) > 0 ? (v as number) : falhar(onde))
export const sim = (v: unknown, onde: string): boolean => (typeof v === 'boolean' ? v : falhar(onde))
export const um = <T,>(v: unknown, opcoes: readonly T[], onde: string): T => (opcoes.includes(v as T) ? (v as T) : falhar(onde))
export const ponto = (v: unknown, onde: string): Ponto => { const p = objeto(v, onde); return { x: numero(p.x, `${onde}.x`), y: numero(p.y, `${onde}.y`) } }
/** A cor vai parar ao SVG: só se aceita #rrggbb. */
export const cor = (v: unknown, onde: string): string => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : falhar(onde))
/** Data em ISO 8601, tal como a app a escreve. */
export const data = (v: unknown, onde: string): string => (typeof v === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : falhar(onde))
export const semRepetir = (ids: string[], onde: string) => { if (new Set(ids).size !== ids.length) falhar(onde) }
