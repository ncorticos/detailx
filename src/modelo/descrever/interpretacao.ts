// O que se percebeu de uma descrição, venha das regras ou de uma IA, e a proposta que dela resulta.
import type { Textos } from '../../textos/pt'
import { pecasDe } from '../pecas'
import type { Documento } from '../tipos'
import { modelos, type NomeModelo, type NomeParametro, type NomeParte } from '../modelos'

/** `lido`: a unidade não estava escrita. `duvidosa`: a IA deu um valor que não está na frase. */
export type Origem = { tipo: 'frase'; trecho: string; lido?: 'cm' | 'mm' } | { tipo: 'ia'; duvidosa?: boolean } | { tipo: 'escolha' } | { tipo: 'partida' } | { tipo: 'assumida' }
export interface Lido<T> { valor: T; origem: Origem }
export type Motivo = 'limites' | 'parede' | 'repetido' | 'solto' | 'fixo' | 'material' | 'sem' | 'ausente' | 'naoMuda' | 'acrescentar' | 'foraModelo' | 'semValor' | 'semDesenho' | 'aParte' | 'semOpcao'
export interface Falta { trecho: string; motivo: Motivo; min?: number; max?: number }
export type Pergunta = { tipo: 'material'; parte: NomeParte; opcoes: readonly string[] } | { tipo: 'qualIsolamento'; opcoes: { parametro: NomeParametro; valor: number }[] }
export interface Interpretacao {
  modelo: Lido<NomeModelo>
  medidas: Partial<Record<NomeParametro, Lido<number>>>
  materiais: Partial<Record<NomeParte, Lido<string>>>
  perguntas: Pergunta[]
  faltas: Falta[]
  /** O que só se confirma no desenho: basta uma das medidas, em mm, na camada do material. */
  porVerificar: { trecho: string; material: string; medidas?: number[] }[]
  semUso: string[]
  /** Partes ditas sem medida nem material. */
  semValor?: string[]
}
export const modeloDe = (id: NomeModelo) => modelos.find((m) => m.id === id)!
export const limitesDe = (id: NomeModelo, p: NomeParametro): [number, number] | null => {
  const o = modeloDe(id).parametros.find((x) => x.id === p)?.opcoes
  return o ? [o[0], o[o.length - 1]] : null
}

export function responder(i: Interpretacao, p: Pergunta, opcao: number): Interpretacao {
  const origem: Origem = { tipo: 'escolha' }
  if (p.tipo === 'material') return { ...i, materiais: { ...i.materiais, [p.parte]: { valor: p.opcoes[opcao], origem } } }
  const limpo = { ...i.medidas }
  for (const o of p.opcoes) delete limpo[o.parametro]
  const { parametro, valor } = p.opcoes[opcao]
  return { ...i, medidas: { ...limpo, [parametro]: { valor, origem } } }
}
export const respondida = (i: Interpretacao, p: Pergunta) => (p.tipo === 'material' ? !!i.materiais[p.parte] : p.opcoes.some((o) => i.medidas[o.parametro]?.origem.tipo === 'escolha'))

export type Linha = { tipo: 'modelo'; valor: NomeModelo; origem: Origem } | { tipo: 'medida'; id: NomeParametro; valor: number; origem: Origem } | { tipo: 'material'; id: NomeParte; valor: string; origem: Origem }
export interface Proposta { doc: Documento; linhas: Linha[]; faltas: Falta[] }

/** O que falta fica com o valor de partida, à vista na proposta: uma pergunta por responder não impede de desenhar. */
export function propor(lida: Interpretacao, t: Textos): Proposta {
  const i = lida.perguntas.reduce<Interpretacao>((r, p) => { if (p.tipo === 'material' || respondida(r, p)) return r; const o = p.opcoes[p.opcoes.length - 1]; return { ...r, medidas: { ...r.medidas, [o.parametro]: { valor: o.valor, origem: { tipo: 'assumida' } } } } }, lida)
  const m = modeloDe(i.modelo.valor), partida: Origem = { tipo: 'partida' }
  const medidas = Object.fromEntries(Object.entries(i.medidas).map(([k, v]) => [k, v.valor])), trocas = Object.fromEntries(Object.entries(i.materiais).map(([k, v]) => [k, v.valor]))
  const doc = m.criar(medidas, t, trocas)
  const materiais = new Set(doc.objetos.flatMap(pecasDe).map((p) => p.materialId))
  const camadas = doc.objetos.flatMap((o) => (o.tipo === 'elemento' ? o.camadas : []))
  const faltas = i.porVerificar.flatMap(({ trecho, material, medidas: v }): Falta[] =>
    !materiais.has(material) ? [{ trecho, motivo: 'material' }] : v && !camadas.some((c) => c.materialId === material && v.includes(c.espessura)) ? [{ trecho, motivo: 'fixo' }] : [])
  return {
    doc, faltas: [...i.faltas, ...faltas],
    linhas: [
      { tipo: 'modelo', ...i.modelo },
      ...m.partes.map((p): Linha => ({ tipo: 'material', id: p.id, ...(i.materiais[p.id] ?? { valor: p.inicial, origem: partida }) })),
      ...m.parametros.map((p): Linha => ({ tipo: 'medida', id: p.id, ...(i.medidas[p.id] ?? { valor: p.inicial, origem: partida }) })),
    ],
  }
}
