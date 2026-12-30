// Janela: Uw da ficha ou estimado pelo vidro e pelo caixilho (Manual SCE, secção 8.1), comparado com o máximo da Portaria 138-I/2021, tabela 6.
import { dentroDe, LEGAL_INICIAL, lugarDe, zonaDe, type Estado, type Lugar } from './exigencias'
import { VAPOR_INICIAL } from './condensacao'
import { ISO_10077_PVC, MANUAL_VIDROS } from './fontes'
import { calcularSol, dispositivos, type Dispositivo, type Sol } from './sol'
import type { Caixilho, EscolhaJanela, Legal, LinhaCalculo, ValorComFonte, Vidro, Zona } from './tipos'

/** W/(m²·K). Tabela 46 do Manual SCE; o da ficha é escrito. */
export const UG: Record<Exclude<Vidro, 'ficha'>, number> = { simples: 5.8, duplo: 2.8, baixo: 1.9 }
/** Só o PVC tem valor fixo na norma. O alumínio e a madeira dependem do perfil. */
export const UF: Partial<Record<Caixilho, number>> = { pvc3: 2, pvc2: 2.2 }
/** Ligação vidro/caixilho, em W/(m·K): sem e com revestimento de baixa emissividade (tabela 42). */
const PSI: Record<Caixilho, [sem: number, com: number]> = { aluCorte: [0.08, 0.11], aluSem: [0.02, 0.05], pvc3: [0.06, 0.08], pvc2: [0.06, 0.08], madeira: [0.06, 0.08] }
/** Resistência superficial interior: na vertical e na horizontal com o calor a subir. */
const RSI_V = 0.13, RSI_H = 0.1
export const LIMITES = { largura: { min: 300, max: 6000 }, altura: { min: 300, max: 4000 }, vidros: { min: 1, max: 6 }, aro: { min: 20, max: 200 }, U: { min: 0.4, max: 8 }, g: { min: 0.05, max: 0.95 }, gtot: { min: 0.01, max: 0.95 }, recuo: { min: 0, max: 600 }, pala: { min: 0, max: 4000 }, acima: { min: 0, max: 2000 }, esquerda: { min: 0, max: 4000 }, direita: { min: 0, max: 4000 }, base: { min: 1, max: 5000 }, vaos: { min: 0.1, max: 2000 } }
export const JANELA_INICIAL: EscolhaJanela = { modo: 'pecas', largura: 1200, altura: 1400, vidros: 2, aro: 100, vidro: 'baixo', caixilho: 'aluCorte', recuo: 100 }
/** Habitação que garanta o conforto térmico (2.2, alíneas c e d). */
export const UW_COM_CONFORTO = 3

/** Tabela 6, em W/(m²·°C). A Madeira tem os valores do Continente. */
export function maximoJanela({ edificio }: Legal, lugar: Lugar | null, zona: Zona): number {
  return edificio === 'servicos' ? 3.3 : (lugar?.nuts === 'RA dos Açores' ? [2.9, 2.6, 2.4] : [2.8, 2.4, 2.2])[zona - 1]
}
export type FaltaJanela = 'Uw' | 'Ug' | 'Uf' | 'medidas'
export interface Janela {
  escolha: EscolhaJanela; legal: Legal; lugar: Lugar | null; zona: Zona | null; max: number | null; inverno: ReturnType<typeof zonaDe>
  /** m² e m. Null quando o Uw vem da ficha ou não sobra vidro. */
  areas: { janela: number; vidro: number; caixilho: number; bordo: number } | null
  Ug: number | null; Uf: number | null; psi: number; fonteUg: string; fonteUf: string
  /** Na vertical, como as fichas o dão. */
  vertical: number | null
  /** Na posição da obra, sem proteção. */
  aberta: number | null
  /** Com a proteção fechada, e a média entre dia e noite. */
  fechada: number | null; media: number | null
  /** O que se compara com o máximo. */
  U: number | null
  /** O maior Uf que cumpre com este vidro. */
  ufMax: number | null
  faltam: FaltaJanela[]; estado: Estado; comConforto: boolean
  /** A proteção móvel que isola mais, a única que conta de noite. */
  noite: Dispositivo | null; sol: Sol
}
const comFonte = (v?: ValorComFonte) => (v?.valor !== undefined && v.fonte ? v.valor : null)

/** O maior Uw sem proteção cuja média dia e noite não passa do máximo. */
const antesDaMedia = (max: number, dR: number) => { const b = 2 - 2 * max * dR; return (-b + Math.sqrt(b * b + 8 * max * dR)) / (2 * dR) }

export function calcularJanela(j: EscolhaJanela, linha: Pick<LinhaCalculo, 'legal' | 'vapor'>): Janela {
  const legal = linha.legal ?? LEGAL_INICIAL, lugar = lugarDe((linha.vapor ?? VAPOR_INICIAL).local, legal), inverno = zonaDe(lugar), zona = legal.zona ?? inverno?.zona ?? null, max = zona && maximoJanela(legal, lugar, zona), casa = legal.edificio !== 'servicos'
  const l = (j.largura - (j.vidros + 1) * j.aro) / j.vidros / 1000, h = (j.altura - 2 * j.aro) / 1000, total = (j.largura * j.altura) / 1e6, vidro = j.vidros * l * h
  const areas = j.modo === 'pecas' && l > 0 && h > 0 ? { janela: total, vidro, caixilho: total - vidro, bordo: 2 * j.vidros * (l + h) } : null
  // Um valor escrito ganha ao da norma, mas só conta com fonte
  const Ug = j.vidro === 'ficha' ? comFonte(j.Ug) : UG[j.vidro], Uf = j.Uf?.valor !== undefined ? comFonte(j.Uf) : UF[j.caixilho] ?? null, psi = j.vidro === 'simples' ? 0 : PSI[j.caixilho][j.vidro === 'duplo' ? 0 : 1]
  const faltam: FaltaJanela[] = j.modo === 'ficha' ? (comFonte(j.Uw) === null ? ['Uw'] : []) : [...(areas ? [] : ['medidas' as const]), ...(Ug === null ? ['Ug' as const] : []), ...(Uf === null ? ['Uf' as const] : [])]
  const vertical = j.modo === 'ficha' ? comFonte(j.Uw) : areas && Ug !== null && Uf !== null ? (areas.vidro * Ug + areas.caixilho * Uf + areas.bordo * psi) / areas.janela : null
  const aberta = vertical === null ? null : j.horizontal ? 1 / (1 / vertical - RSI_V + RSI_H) : vertical, noite = casa && !j.horizontal ? dispositivos(j).filter((d) => !d.fixa && d.dR).sort((a, b) => b.dR - a.dR)[0] ?? null : null, dR = noite?.dR ?? 0
  const fechada = aberta !== null && dR ? 1 / (1 / aberta + dR) : null, media = fechada === null ? null : (aberta! + fechada) / 2, U = media ?? aberta
  let ufMax: number | null = null
  if (areas && Ug !== null && max) {
    const naObra = dR ? antesDaMedia(max, dR) : max, naVertical = j.horizontal ? 1 / (1 / naObra - RSI_H + RSI_V) : naObra
    ufMax = (naVertical * areas.janela - areas.vidro * Ug - areas.bordo * psi) / areas.caixilho
  }
  const estado: Estado = U === null || max === null ? 'porConfirmar' : dentroDe(U, max) ? 'cumpre' : 'naoCumpre'
  return { escolha: j, legal, lugar, zona, max, inverno, areas, Ug, Uf, psi, fonteUg: j.vidro === 'ficha' ? j.Ug?.fonte ?? '' : MANUAL_VIDROS, fonteUf: j.Uf?.valor !== undefined ? j.Uf.fonte ?? '' : ISO_10077_PVC, vertical, aberta, fechada, media, U, ufMax, faltam, estado, comConforto: casa && estado === 'naoCumpre' && dentroDe(aberta!, UW_COM_CONFORTO), noite, sol: calcularSol(j, legal, lugar) }
}
/** Uf com uma casa, arredondado para baixo. Null se nem o melhor caixilho que se pode escrever chega. */
export const ufQueCumpre = ({ ufMax }: Janela): number | null => { const v = ufMax === null ? 0 : Math.floor(ufMax * 10 + 1e-9) / 10; return v < LIMITES.U.min ? null : v }

/** A mesma janela com cada vidro. */
export function opcoesVidro(c: Janela, linha: Pick<LinhaCalculo, 'legal' | 'vapor'>): { vidro: Vidro; conta: Janela }[] {
  return (['simples', 'duplo', 'baixo', ...(c.escolha.vidro === 'ficha' && c.Ug !== null ? ['ficha' as const] : [])] as Vidro[]).map((vidro) => ({ vidro, conta: calcularJanela({ ...c.escolha, vidro }, linha) }))
}

type Conjunto = NonNullable<EscolhaJanela['protecoes']>
const CONJUNTOS: Conjunto[] = [{}, { dentro: { tipo: 'cortinaTransparente' } }, { dentro: { tipo: 'cortinaOpaca' } }, { fora: { tipo: 'venezianoMetal' } }, { fora: { tipo: 'lonaPouco' } }, { fora: { tipo: 'persianaPlastica' } }, { fora: { tipo: 'portadaFixa', fixa: true } }]
const iguais = (a: Conjunto = {}, b: Conjunto) => (['fora', 'entre', 'dentro'] as const).every((k) => a[k]?.tipo === b[k]?.tipo && !a[k]?.cor)
/** A mesma janela com cada proteção corrente, de cor clara. */
export const opcoesProtecao = (c: Janela, linha: Pick<LinhaCalculo, 'legal' | 'vapor'>): { protecoes: Conjunto; conta: Janela; atual: boolean }[] =>
  CONJUNTOS.map((protecoes) => ({ protecoes, conta: calcularJanela({ ...c.escolha, protecoes, gtot: undefined }, linha), atual: iguais(c.escolha.protecoes, protecoes) && !c.sol.daFicha }))
