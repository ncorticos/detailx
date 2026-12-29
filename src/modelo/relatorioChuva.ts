// Põe a correção da chuva em palavras: as parcelas para o ecrã e as linhas da fórmula para o relatório.
import type { Textos } from '../textos/pt'
import type { Chuva } from './chuva'
import { B6, F4 } from './fontes'
import { decimal } from './relatorio'

export interface ParcelaChuva { nome: string; conta: string; fonte: string; valor: string }
const conta = (c: Chuva) => `(${decimal(c.R1, 3)} / ${decimal(c.RT, 3)})²`
const origem = (c: Chuva, t: Textos) => { const x = t.relatorios.chuvas.parcelas; return c.p.de === 'escrita' ? { conta: x.tua, fonte: c.p.fonte || x.semFonte } : c.p.de === 'cidade' ? { conta: `${c.p.cidade}, ${x.epoca}`, fonte: c.p.fonte } : { conta: x.defeito, fonte: B6 } }

export function parcelasChuva(c: Chuva, t: Textos): ParcelaChuva[] {
  if (c.delta === null) return []
  const x = t.relatorios.chuvas, p = x.parcelas
  return [
    { nome: p.sem, conta: `1 / ${decimal(c.RT, 3)}`, fonte: '', valor: decimal(1 / c.RT, 3) },
    { nome: p.p, ...origem(c, t), valor: `${decimal(c.p.valor, 1)} mm/dia` },
    { nome: p.fx, conta: x.juntas[c.juntas], fonte: c.fonteFx, valor: decimal(c.fx!, 3) },
    { nome: p.R, conta: conta(c), fonte: '', valor: decimal((c.R1 / c.RT) ** 2, 3) },
    { nome: p.delta, conta: 'p × f·x × (R1 / RT)²', fonte: F4, valor: `+ ${decimal(c.delta, 3)}` },
  ]
}
/** Documentos citados na correção, para a lista de fontes. */
export const fontesChuva = (c: Chuva) => (c.delta === null ? [] : [F4, c.fonteFx, c.p.fonte])
export const avisoChuva = (c: Chuva, t: Textos): string[] => (c.estado === 'feito' ? [] : [t.relatorios.chuvas[c.estado].replace('{m}', c.isolante.nome)])
/** Linhas a juntar à fórmula do U. */
export function formulaChuva(c: Chuva, t: Textos): string[] {
  if (c.delta === null) return []
  const x = t.relatorios.chuvas, o = origem(c, t)
  return [`${x.formula} = p × f·x × (R1 / RT)² = ${decimal(c.p.valor, 1)} × ${decimal(c.fx!, 3)} × ${conta(c)} = ${decimal(c.delta, 3)}. U = ${decimal(1 / c.RT, 3)} + ${decimal(c.delta, 3)} = ${decimal(c.U, 3)}`, `p: ${o.conta}, ${o.fonte}. f·x: ${x.juntas[c.juntas]}, ${c.fonteFx}.`]
}
