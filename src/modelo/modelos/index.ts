// Lista dos modelos: medidas que se podem escolher, valores de partida e função que desenha.
import type { Textos } from '../../textos/pt'
import { novoId, type Documento, type Objeto, type Ponto } from '../tipos'
import { modeloBanho } from './banho'
import { modeloCaixilho } from './caixilho'
import { modeloCobertura } from './cobertura'
import { modeloFundacao } from './fundacao'
import { modeloParede } from './parede'

export type NomeModelo = keyof Textos['modelos']['lista']
export type NomeParametro = keyof Textos['modelos']['parametros']
export interface Parametro { id: NomeParametro; opcoes: readonly number[]; inicial: number }
export type Medidas = Partial<Record<NomeParametro, number>>
/** Parte do modelo que pode mudar de material. */
export type NomeParte = 'isolamento' | 'alvenaria' | 'pavimento'
export type Trocas = Partial<Record<NomeParte, string>>
export interface Parte { id: NomeParte; inicial: string; opcoes: readonly string[] }
export interface Modelo { id: NomeModelo; parametros: Parametro[]; partes: Parte[]; criar(m: Medidas, t: Textos, trocas?: Trocas): Documento }

const ISOLANTES = ['cortica', 'eps', 'xps', 'pir', 'la-mineral', 'fibra-madeira']
const ALVENARIAS = ['tijolo', 'tijolo-macico', 'bloco-betao', 'bloco-leve', 'pedra']
const PARTES: Record<NomeModelo, Parte[]> = {
  parede: [{ id: 'isolamento', inicial: 'cortica', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: [...ALVENARIAS, 'betao-armado'] }, { id: 'pavimento', inicial: 'madeira', opcoes: ['madeira', 'ceramico', 'pedra-natural'] }],
  cobertura: [{ id: 'isolamento', inicial: 'cortica', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: ALVENARIAS }],
  caixilho: [{ id: 'isolamento', inicial: 'cortica', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: [...ALVENARIAS, 'betao-armado'] }],
  fundacao: [{ id: 'isolamento', inicial: 'cortica', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: ALVENARIAS }],
  banho: [{ id: 'alvenaria', inicial: 'tijolo', opcoes: ALVENARIAS }],
}
/** Por onde passa a linha de cálculo de cada modelo. Basta tocar no elemento: a conta segue até às duas faces. */
const LINHAS: Partial<Record<NomeModelo, [de: Ponto, ate: Ponto]>> = {
  parede: [{ x: 10, y: 250 }, { x: 100, y: 250 }], cobertura: [{ x: 640, y: -50 }, { x: 640, y: -150 }], caixilho: [{ x: 10, y: -155 }, { x: 100, y: -155 }], fundacao: [{ x: 10, y: 95 }, { x: 100, y: 95 }],
}
function comTrocas(doc: Documento, partes: Parte[], trocas: Trocas): Documento {
  const novo = new Map(partes.flatMap((p) => { const m = trocas[p.id]; return m && m !== p.inicial ? [[p.inicial, m]] : [] }))
  const trocar = <T extends { materialId?: string }>(x: T): T => (x.materialId && novo.has(x.materialId) ? { ...x, materialId: novo.get(x.materialId) } : x)
  if (!novo.size) return doc
  return { ...doc, objetos: doc.objetos.map((o): Objeto => (o.tipo === 'elemento' ? { ...o, camadas: o.camadas.map(trocar) } : 'materialId' in o ? trocar(o) : o)) }
}

function definir<P extends NomeParametro>(id: NomeModelo, desenhar: (v: Record<P, number>, t: Textos['modelos']) => Documento, parametros: Record<P, [inicial: number, opcoes: number[]]>): Modelo {
  const lista = (Object.entries(parametros) as [P, [number, number[]]][]).map(([nome, [inicial, opcoes]]) => ({ id: nome, inicial, opcoes }))
  const iniciais = Object.fromEntries(lista.map((p) => [p.id, p.inicial])) as Record<P, number>
  return { id, parametros: lista, partes: PARTES[id], criar: (m, t, trocas = {}) => {
    const doc = comTrocas(desenhar({ ...iniciais, ...m }, t.modelos), PARTES[id], trocas)
    const linha = LINHAS[id]
    return { ...doc, ...(linha ? { linhas: [{ id: novoId(), a: linha[0], b: linha[1] }] } : {}), modelo: { id, medidas: { ...iniciais, ...m }, materiais: { ...Object.fromEntries(PARTES[id].map((p) => [p.id, p.inicial])), ...trocas }, pecas: doc.objetos.map((o) => o.id) } }
  } }
}
const PAREDE: [number, number[]] = [80, [60, 80, 100, 120]]

export const modelos: Modelo[] = [
  definir('parede', modeloParede, { isolamento: [80, [60, 80, 100, 120, 140, 160]], alvenaria: [220, [150, 200, 220, 240]], laje: [200, [150, 200, 250, 300]], betonilha: [60, [50, 60, 80]] }),
  definir('cobertura', modeloCobertura, { isolamentoCobertura: [100, [80, 100, 120, 140, 160]], isolamento: PAREDE, platibanda: [250, [200, 250, 300]], balanco: [40, [40, 50, 60]] }),
  definir('caixilho', modeloCaixilho, { isolamento: PAREDE, alvenaria: [220, [200, 220, 240]], balanco: [40, [40, 50, 60]] }),
  definir('fundacao', modeloFundacao, { isolamentoPavimento: [80, [60, 80, 100, 120]], isolamento: PAREDE, sapataLargura: [620, [500, 620, 700, 800]], sapataAltura: [300, [300, 350, 400]] }),
  definir('banho', modeloBanho, { alvenaria: [110, [110, 150]], betonilha: [60, [50, 60, 80]], laje: [200, [150, 200, 250]] }),
]
export const medidasIniciais = (m: Modelo): Medidas => Object.fromEntries(m.parametros.map((p) => [p.id, p.inicial]))
