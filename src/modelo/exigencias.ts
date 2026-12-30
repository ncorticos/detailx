// Exigências legais portuguesas para um elemento: U máximo, som e reação ao fogo. Só números e referências dos diplomas.
import { calcularChuva, type Chuva } from './chuva'
import { CLIMAS } from './clima'
import { NUTS, nutsDe, type Referencia } from './concelhos'
import { VAPOR_INICIAL } from './condensacao'
import type { Termica } from './termica'
import type { Altura, Legal, LinhaCalculo, Zona } from './tipos'

export const LEGAL_INICIAL: Legal = { edificio: 'habitacao', altura: 'baixa' }

export interface Lugar {
  concelho: string; nuts: string
  /** m. Null enquanto falta escrever a do edifício. */
  altitude: number | null
  /** A altitude é a da cidade do clima, e não a do edifício. */
  daCidade: boolean
}
/** Concelho e altitude escolhidos. Sem eles, valem os da cidade do clima. */
export function lugarDe(local: string, { concelho, altitude }: Pick<Legal, 'concelho' | 'altitude'> = {}): Lugar | null {
  const cidade = CLIMAS.find((c) => c.id === local), nome = concelho ?? cidade?.nome, nuts = nome === undefined ? null : nutsDe(nome)
  if (nome === undefined || nuts === null) return null
  return { concelho: nome, nuts, altitude: altitude ?? (cidade?.nome === nome ? cidade.altitude : null), daCidade: altitude === undefined && cidade?.nome === nome }
}
export interface ZonaInverno { zona: Zona; gd: number; z: number; ref: Referencia }
/** Zona climática de inverno: graus-dias da NUTS III corrigidos para a altitude do edifício (Manual SCE, equação 2 e tabelas 7 e 9). */
export function zonaDe(lugar: Lugar | null): ZonaInverno | null {
  if (!lugar || lugar.altitude === null) return null
  const { ref } = NUTS[lugar.nuts], z = lugar.altitude, gd = ref[1] + (ref[2] * (z - ref[0])) / 1000
  return { zona: gd <= 1300 ? 1 : gd <= 1800 ? 2 : 3, gd, z, ref }
}

export interface ZonaVerao { zona: Zona; /** Temperatura média do ar de junho a setembro, em °C. */ t: number }
/** Zona climática de verão, pela mesma via (Manual SCE, tabelas 8 e 10). */
export function zonaVeraoDe(lugar: Lugar | null): ZonaVerao | null {
  if (!lugar || lugar.altitude === null) return null
  const { ref, verao: [r, a] } = NUTS[lugar.nuts], t = r + (a * (lugar.altitude - ref[0])) / 1000
  return { zona: t <= 20 ? 1 : t <= 22 ? 2 : 3, t }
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

/** Compara com duas casas, como o U se apresenta. */
export const dentroDe = (U: number, max: number) => Number(U.toFixed(2)) <= max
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
  legal: Legal; lugar: Lugar | null; inverno: ZonaInverno | null
  /** A escolhida à mão ou a do local. Null se faltar escolher. */
  zona: Zona | null
  /** Com a chuva, numa cobertura invertida. */
  U: number | null; chuva: Chuva | null; terreno: boolean; entreEspacos: boolean; vertical: boolean
  /** Faltam valores: o U real é mais baixo do que `U`. */
  porExcesso: boolean; lista: Exigencia[]
  /** O U passa o máximo, mas a portaria aceita-o em habitação com conforto térmico garantido. */
  comConforto: boolean
}

export function calcularExigencias(r: Termica, linha: LinhaCalculo, passos: number | null = null): Exigencias {
  const legal = linha.legal ?? LEGAL_INICIAL, { edificio, altura } = legal, local = (linha.vapor ?? VAPOR_INICIAL).local, lugar = lugarDe(local, legal), inverno = zonaDe(lugar), zona = legal.zona ?? inverno?.zona ?? null
  const casa = edificio !== 'servicos', vertical = r.fluxo === 'horizontal', { terreno, entreEspacos } = r, chuva = calcularChuva(r, linha, local), U = chuva?.U ?? r.U, porExcesso = r.faltam.length > 0, lista: Exigencia[] = []
  // Sem a correção da chuva o U real é mais alto: só se sabe quando já passa o máximo
  const comparar = (max: number): Estado => (U === null ? 'porConfirmar' : dentroDe(U, max) ? (chuva && chuva.delta === null ? 'porConfirmar' : 'cumpre') : porExcesso ? 'porConfirmar' : 'naoCumpre')
  const som = (...casos: CasoSom[]) => lista.push(...casos.map((caso): Exigencia => ({ tipo: 'som', caso, dB: CASOS_SOM[caso], ...(passos !== null && caso.startsWith('passos') ? { estimativa: passos } : {}) })))
  const fogo = (...casos: CasoFogo[]) => lista.push(...casos.map((caso): Exigencia => ({ tipo: 'fogo', caso, classe: FOGO[caso][COLUNA[altura]], onde: FOGO[caso][0] })))
  if (!terreno) {
    if (zona) {
      const l = limites(casa, lugar?.nuts === 'RA dos Açores', vertical), i = zona - 1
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
  return { legal, lugar, inverno, zona, U, chuva, terreno, entreEspacos, vertical, porExcesso, lista, comConforto: casa && !entreEspacos && principal?.estado === 'naoCumpre' && dentroDe(U!, U_COM_CONFORTO) }
}

export type EstadoU = Estado | 'depende'
export interface ResumoU { estado: EstadoU; max: number }
/** O máximo que se compara com o U deste elemento. Entre espaços depende do bztu do espaço ao lado. */
export function resumoU({ lista }: Exigencias): ResumoU | null {
  const [principal, outro] = lista.filter((e): e is ExigenciaU => e.tipo === 'U' && e.caso !== 'plana')
  if (!principal) return null
  return principal.estado === 'naoCumpre' && outro?.estado === 'cumpre' ? { estado: 'depende', max: outro.max } : { estado: principal.estado, max: principal.max }
}
