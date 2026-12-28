// Lista dos modelos: medidas que se podem escolher, valores de partida e função que desenha.
import type { Textos } from '../../textos/pt'
import { novoId, type Documento, type Objeto, type Ponto, type Vapor } from '../tipos'
import { modeloBanho } from './banho'
import { modeloCaixilho } from './caixilho'
import { modeloCobertura } from './cobertura'
import { modeloFundacao } from './fundacao'
import { modeloParede } from './parede'
import { modeloParedeBloco, modeloParedeNaoUtil } from './paredeBloco'
import type { Desenhado } from './pecasModelo'
import { modeloVentilada } from './ventilada'
import { modeloEstore, modeloPavimento, modeloPilar, modeloPlatibanda, modeloVaranda, modeloViga } from './pontesTermicas'

export type NomeModelo = keyof Textos['modelos']['lista']
export type NomeParametro = keyof Textos['modelos']['parametros']
export interface Parametro { id: NomeParametro; opcoes: readonly number[]; inicial: number }
export type Medidas = Partial<Record<NomeParametro, number>>
/** Parte do modelo que pode mudar de material. */
export type NomeParte = 'isolamento' | 'alvenaria' | 'pavimento'
export type Trocas = Partial<Record<NomeParte, string>>
export interface Parte { id: NomeParte; inicial: string; opcoes: readonly string[] }
/** Os modelos de pontes térmicas dizem em que parte do edifício estão. */
export type GrupoPonte = keyof Textos['modelos']['grupos']
export interface Modelo { id: NomeModelo; ponte?: GrupoPonte; parametros: Parametro[]; partes: Parte[]; criar(m: Medidas, t: Textos, trocas?: Trocas): Documento }

const ISOLANTES = ['cortica', 'eps', 'xps', 'pir', 'la-mineral', 'fibra-madeira']
const ALVENARIAS = ['tijolo', 'tijolo-macico', 'bloco-betao', 'bloco-leve', 'pedra']
const DA_PONTE: Parte[] = [{ id: 'isolamento', inicial: 'cortica', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: ALVENARIAS }]
const PARTES: Record<NomeModelo, Parte[]> = {
  parede: [{ id: 'isolamento', inicial: 'cortica', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: [...ALVENARIAS, 'betao-armado'] }, { id: 'pavimento', inicial: 'madeira', opcoes: ['madeira', 'ceramico', 'pedra-natural'] }],
  cobertura: [{ id: 'isolamento', inicial: 'cortica', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: ALVENARIAS }],
  caixilho: [{ id: 'isolamento', inicial: 'cortica', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: [...ALVENARIAS, 'betao-armado'] }],
  fundacao: [{ id: 'isolamento', inicial: 'cortica', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: ALVENARIAS }],
  ventilada: [{ id: 'isolamento', inicial: 'la-mineral', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: [...ALVENARIAS, 'betao-leve'] }],
  paredeBloco: [{ id: 'isolamento', inicial: 'xps', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'bloco-termico', opcoes: ['bloco-termico', 'bloco-termoacustico', 'tijolo-termico', 'bloco-leve', 'tijolo'] }],
  paredeNaoUtil: [{ id: 'isolamento', inicial: 'la-mineral', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: ALVENARIAS }],
  banho: [{ id: 'alvenaria', inicial: 'tijolo', opcoes: ALVENARIAS }],
  pilar: DA_PONTE, viga: DA_PONTE, varanda: DA_PONTE, pavimento: DA_PONTE, platibanda: DA_PONTE, estore: DA_PONTE,
}
/** Por onde passam as linhas de cálculo de cada modelo. Basta tocar no elemento: a conta segue até às duas faces. */
const deitada = (y: number): [de: Ponto, ate: Ponto] => [{ x: 10, y }, { x: 100, y }]
const LINHAS: Partial<Record<NomeModelo, [de: Ponto, ate: Ponto][]>> = {
  parede: [deitada(250)], cobertura: [[{ x: 640, y: -50 }, { x: 640, y: -150 }]], caixilho: [deitada(-155)], fundacao: [deitada(95)],
  // Começa bem fora, para apanhar a pedra do outro lado da caixa de ar
  ventilada: [[{ x: -400, y: 250 }, { x: 100, y: 250 }]],
  // Atravessa a caixa de ar até ao forro
  paredeBloco: [[{ x: 10, y: 150 }, { x: 318, y: 150 }], [{ x: 10, y: 350 }, { x: 318, y: 350 }]], paredeNaoUtil: [deitada(300)],
  // Parede corrente e, onde a conta camada a camada serve, a zona do betão
  pilar: [deitada(700), deitada(345)], viga: [deitada(210), deitada(-360)], varanda: [deitada(210)], pavimento: [deitada(210)], platibanda: [deitada(-600)], estore: [deitada(400)],
}
/** Local e uso de partida na verificação das condensações. */
const VAPOR: Partial<Record<NomeModelo, Vapor>> = { paredeBloco: { local: 'santarem', uso: 55 }, paredeNaoUtil: { local: 'santarem', uso: 55 } }
function comTrocas(doc: Documento, partes: Parte[], trocas: Trocas): Documento {
  const novo = new Map(partes.flatMap((p) => { const m = trocas[p.id]; return m && m !== p.inicial ? [[p.inicial, m]] : [] }))
  const trocar = <T extends { materialId?: string }>(x: T): T => (x.materialId && novo.has(x.materialId) ? { ...x, materialId: novo.get(x.materialId) } : x)
  if (!novo.size) return doc
  return { ...doc, objetos: doc.objetos.map((o): Objeto => (o.tipo === 'elemento' ? { ...o, camadas: o.camadas.map(trocar) } : 'materialId' in o ? trocar(o) : o)) }
}

function definir<P extends NomeParametro>(id: NomeModelo, desenhar: (v: Record<P, number>, t: Textos['modelos']) => Desenhado, parametros: Record<P, [inicial: number, opcoes: number[]]>, ponte?: GrupoPonte): Modelo {
  const lista = (Object.entries(parametros) as [P, [number, number[]]][]).map(([nome, [inicial, opcoes]]) => ({ id: nome, inicial, opcoes }))
  const iniciais = Object.fromEntries(lista.map((p) => [p.id, p.inicial])) as Record<P, number>
  return { id, ...(ponte ? { ponte } : {}), parametros: lista, partes: PARTES[id], criar: (m, t, trocas = {}) => {
    const { lugares, ...desenho } = desenhar({ ...iniciais, ...m }, t.modelos), doc = comTrocas(desenho, PARTES[id], trocas), linhas = LINHAS[id]
    return { ...doc, ...(linhas ? { linhas: linhas.map(([a, b]) => ({ id: novoId(), a, b, ...(id === 'ventilada' ? { ventilacao: 'forte' as const } : {}), ...(VAPOR[id] ? { vapor: VAPOR[id] } : {}) })) } : {}), modelo: { id, medidas: { ...iniciais, ...m }, materiais: { ...Object.fromEntries(PARTES[id].map((p) => [p.id, p.inicial])), ...trocas }, pecas: lugares } }
  } }
}
const PAREDE: [number, number[]] = [80, [60, 80, 100, 120]]

export const modelos: Modelo[] = [
  definir('parede', modeloParede, { isolamento: [80, [60, 80, 100, 120, 140, 160]], alvenaria: [220, [150, 200, 220, 240]], laje: [200, [150, 200, 250, 300]], betonilha: [60, [50, 60, 80]] }),
  definir('cobertura', modeloCobertura, { isolamentoCobertura: [100, [80, 100, 120, 140, 160]], isolamento: PAREDE, platibanda: [250, [200, 250, 300]], balanco: [40, [40, 50, 60]] }),
  definir('caixilho', modeloCaixilho, { isolamento: PAREDE, alvenaria: [220, [200, 220, 240]], balanco: [40, [40, 50, 60]] }),
  definir('fundacao', modeloFundacao, { isolamentoPavimento: [80, [60, 80, 100, 120]], isolamento: PAREDE, sapataLargura: [620, [500, 620, 700, 800]], sapataAltura: [300, [300, 350, 400]] }),
  definir('ventilada', modeloVentilada, { isolamento: PAREDE, caixaAr: [40, [40, 50, 60, 80]], alvenaria: [220, [150, 200, 220, 240]], laje: [200, [150, 200, 250, 300]] }),
  definir('banho', modeloBanho, { alvenaria: [110, [110, 150]], betonilha: [60, [50, 60, 80]], laje: [200, [150, 200, 250]] }),
  definir('paredeBloco', modeloParedeBloco, { isolamento: [100, [60, 80, 100, 120, 140]] }),
  definir('paredeNaoUtil', modeloParedeNaoUtil, { isolamento: [80, [60, 80, 100]], alvenaria: [110, [110, 150]] }),
  // Pontes térmicas: abrem sem correção, para se ver o problema
  definir('pilar', modeloPilar, { isolamentoBetao: [0, [0, 30, 80]] }, 'paredes'),
  definir('viga', modeloViga, { isolamentoBetao: [0, [0, 30, 80]] }, 'pavimentos'),
  definir('varanda', modeloVaranda, { corteTermico: [0, [0, 80]] }, 'varandas'),
  definir('pavimento', modeloPavimento, { isolamentoViga: [0, [0, 80]] }, 'pavimentos'),
  definir('platibanda', modeloPlatibanda, { isolamentoPlatibanda: [0, [0, 50]] }, 'coberturas'),
  definir('estore', modeloEstore, { isolamentoCaixa: [0, [0, 30]] }, 'vaos'),
]
export const medidasIniciais = (m: Modelo): Medidas => Object.fromEntries(m.parametros.map((p) => [p.id, p.inicial]))
