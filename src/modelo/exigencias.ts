// Exigências legais portuguesas para um elemento: U máximo, som e reação ao fogo. Só números e referências dos diplomas.
import { CLIMAS } from './clima'
import { VAPOR_INICIAL } from './condensacao'
import type { Termica } from './termica'
import type { Altura, Legal, LinhaCalculo, Zona } from './tipos'

export const LEGAL_INICIAL: Legal = { edificio: 'habitacao', altura: 'baixa' }

/** Manual SCE, tabela 9: altitude de referência (m), graus-dias a essa altitude (°C) e declive (°C/km), por NUTS III. A NUTS de cada cidade é a da tabela 116. */
const GRAUS_DIAS: Record<string, [z: number, gd: number, a: number]> = {
  aveiro: [50, 1337, 1100], beja: [178, 1068, 1000], braga: [171, 1491, 1300], braganca: [680, 2015, 1400], 'castelo-branco': [328, 1274, 1800], coimbra: [67, 1304, 1000], evora: [221, 1150, 1100],
  faro: [145, 987, 1800], funchal: [380, 818, 1500], guarda: [717, 1924, 1000], leiria: [126, 1323, 1900], lisboa: [109, 1071, 1700], 'ponta-delgada': [10, 604, 1500], portalegre: [246, 1221, 1200],
  porto: [94, 1250, 1600], santarem: [73, 1135, 2700], setubal: [47, 1045, 1500], 'viana-do-castelo': [268, 1629, 1500], 'vila-real': [579, 1764, 1400], viseu: [497, 1702, 1900],
}
export interface ZonaInverno { zona: Zona; gd: number; z: number; ref: [z: number, gd: number, a: number] }
/** Zona climática de inverno à altitude do local. Null se o local não for da lista. */
export function zonaDe(local: string): ZonaInverno | null {
  const c = CLIMAS.find((x) => x.id === local), ref = GRAUS_DIAS[local]
  if (!c || !ref) return null
  const gd = ref[1] + (ref[2] * (c.altitude - ref[0])) / 1000
  return { zona: gd <= 1300 ? 1 : gd <= 1800 ? 2 : 3, gd, z: c.altitude, ref }
}

type Tres = [I1: number, I2: number, I3: number]
interface Limites { exterior: Tres; /** Para um espaço interior com bztu até 0,7. */ interior: Tres | null; tabela: string; /** Zona de ponte térmica plana, para o exterior. */ plana: number | null }
/** Portaria 138-I/2021, anexo I, 1.2, tabelas 1 a 4: zona corrente, em W/(m²·°C). */
function limites(casa: boolean, acores: boolean, vertical: boolean): Limites {
  if (!casa) return { exterior: vertical ? [0.7, 0.6, 0.5] : [0.5, 0.45, 0.4], interior: null, tabela: '4', plana: 0.9 }
  const interior: Tres = vertical ? [2, 2, 1.9] : [1.65, 1.3, 1.2]
  return acores ? { exterior: vertical ? [1.75, 1.6, 1.45] : [1.25, 1, 0.9], interior, tabela: '3', plana: null } : { exterior: vertical ? [0.5, 0.4, 0.35] : [0.4, 0.35, 0.3], interior, tabela: '1 e 2', plana: 0.9 }
}
/** Habitação que garanta o conforto térmico (1.2, alíneas b e c). */
export const U_COM_CONFORTO = 0.9

export type Estado = 'cumpre' | 'naoCumpre' | 'porConfirmar'
export type CasoU = 'exterior' | 'espacoFrio' | 'espacoTemperado' | 'plana'
export interface ExigenciaU { tipo: 'U'; caso: CasoU; max: number; tabela: string; estado: Estado }
export type CasoSom = 'fachadaMista' | 'fachadaSensivel' | 'fachadaEscritorio' | 'fachadaOutros' | 'fogos' | 'circulacao' | 'comercio' | 'passosFogos' | 'passosComercio' | 'passosEscritorio'
export interface ExigenciaSom { tipo: 'som'; caso: CasoSom; dB: number
  /** Só nos passos: L'nT,w estimado, em dB. */
  estimativa?: number }
export type CasoFogo = 'semAberturas' | 'comAberturas' | 'caixilharia' | 'moradia' | 'etics' | 'eticsIsolante' | 'suporte' | 'ventilada' | 'ventiladaIsolante' | 'terraco' | 'inclinada'
export interface ExigenciaFogo { tipo: 'fogo'; caso: CasoFogo; classe: string; onde: string }
export type Exigencia = ExigenciaU | ExigenciaSom | ExigenciaFogo

const CASOS_SOM: Record<CasoSom, number> = { fachadaMista: 33, fachadaSensivel: 28, fachadaEscritorio: 30, fachadaOutros: 25, fogos: 50, circulacao: 48, comercio: 58, passosFogos: 60, passosComercio: 50, passosEscritorio: 60 }
/** RT-SCIE, artigo 7.º (quadros III a V) e artigo 10.º: classe por altura do edifício. */
const FOGO: Record<CasoFogo, [onde: string, baixa: string, media: string, alta: string]> = {
  semAberturas: ['7.º, quadro III', 'D-s3,d1', 'D-s3,d1', 'C-s3,d1'], comAberturas: ['7.º, quadro III', 'C-s2,d0', 'C-s2,d0', 'B-s2,d0'], caixilharia: ['7.º, quadro III', 'D-s3,d0', 'D-s3,d0', 'C-s3,d0'],
  moradia: ['7.º, n.º 10', 'E', 'E', 'E'], etics: ['7.º, quadro V', 'C-s3,d0', 'B-s3,d0', 'B-s2,d0'], eticsIsolante: ['7.º, quadro V', 'E', 'E', 'B-s2,d0'],
  suporte: ['7.º, quadro IV', 'C-s2,d0', 'B-s2,d0', 'A2-s2,d0'], ventilada: ['7.º, quadro IV', 'C-s2,d0', 'B-s2,d0', 'A2-s2,d0'], ventiladaIsolante: ['7.º, quadro IV', 'D-s3,d0', 'B-s2,d0', 'A2-s2,d0'],
  terraco: ['10.º, quadro VI', 'E', 'E', 'B-s1'], inclinada: ['10.º, n.º 12', 'C-s2,d0', 'C-s2,d0', 'C-s2,d0'],
}
const COLUNA: Record<Altura, 1 | 2 | 3> = { baixa: 1, media: 2, alta: 3 }

export interface Exigencias {
  legal: Legal; local: string; inverno: ZonaInverno | null
  /** A escolhida à mão ou a do local. Null se faltar escolher. */
  zona: Zona | null
  U: number | null; terreno: boolean; entreEspacos: boolean; vertical: boolean
  /** Faltam valores: o U real é mais baixo do que `U`. */
  porExcesso: boolean; lista: Exigencia[]
  /** O U passa o máximo, mas a portaria aceita-o em habitação com conforto térmico garantido. */
  comConforto: boolean
}

export function calcularExigencias(r: Termica, linha: LinhaCalculo, passos: number | null = null): Exigencias {
  const legal = linha.legal ?? LEGAL_INICIAL, { edificio, altura } = legal, local = (linha.vapor ?? VAPOR_INICIAL).local, inverno = zonaDe(local), zona = legal.zona ?? inverno?.zona ?? null
  const casa = edificio !== 'servicos', vertical = r.fluxo === 'horizontal', { U, terreno, entreEspacos } = r, porExcesso = r.faltam.length > 0, lista: Exigencia[] = []
  const comparar = (max: number): Estado => (U === null ? 'porConfirmar' : Number(U.toFixed(2)) <= max ? 'cumpre' : porExcesso ? 'porConfirmar' : 'naoCumpre')
  const som = (...casos: CasoSom[]) => lista.push(...casos.map((caso): Exigencia => ({ tipo: 'som', caso, dB: CASOS_SOM[caso], ...(passos !== null && caso.startsWith('passos') ? { estimativa: passos } : {}) })))
  const fogo = (...casos: CasoFogo[]) => lista.push(...casos.map((caso): Exigencia => ({ tipo: 'fogo', caso, classe: FOGO[caso][COLUNA[altura]], onde: FOGO[caso][0] })))
  if (!terreno) {
    if (zona) {
      const l = limites(casa, local === 'ponta-delgada', vertical), i = zona - 1
      const u = (caso: CasoU, max: number, estado = comparar(max)) => lista.push({ tipo: 'U', caso, max, tabela: l.tabela, estado })
      u(entreEspacos ? 'espacoFrio' : 'exterior', l.exterior[i])
      if (entreEspacos && l.interior) u('espacoTemperado', l.interior[i])
      if (!entreEspacos && l.plana) u('plana', l.plana, 'porConfirmar')
    }
    if (entreEspacos) {
      if (edificio === 'habitacao') som('fogos', 'circulacao', 'comercio', ...(vertical ? [] : ['passosFogos', 'passosComercio'] as const))
      else if (!casa && !vertical) som('passosEscritorio')
    } else if (vertical) {
      if (casa) som('fachadaMista', 'fachadaSensivel'); else som('fachadaEscritorio', 'fachadaOutros')
      if (r.caixa?.ventilacao) fogo('suporte', 'ventilada', 'ventiladaIsolante')
      else { if (edificio === 'isolada') fogo('moradia'); else fogo('semAberturas', 'comAberturas', 'caixilharia'); fogo('etics', 'eticsIsolante') }
    } else if (r.fluxo === 'ascendente') fogo('terraco', 'inclinada')
  }
  const principal = lista.find((e) => e.tipo === 'U')
  return { legal, local, inverno, zona, U, terreno, entreEspacos, vertical, porExcesso, lista, comConforto: casa && !entreEspacos && principal?.estado === 'naoCumpre' && Number(U!.toFixed(2)) <= U_COM_CONFORTO }
}
