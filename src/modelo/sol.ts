// Sol numa janela: fator solar com as proteções, sombra do edifício e máximo da Portaria 138-I/2021 no verão. Valores e equações do Manual SCE, secções 8.3 e 8.4.
import { dentroDe, zonaVeraoDe, type Estado, type Lugar, type ZonaVerao } from './exigencias'
import { MANUAL_G } from './fontes'
import { CORES, POSICOES, type EscolhaJanela, type Legal, type Orientacao, type Posicao, type Protecao, type TipoProtecao, type ValorComFonte, type Vidro } from './tipos'

type Tres = readonly number[]
/** Tabela 48, com a coluna do vidro simples e a do duplo; e ΔR da proteção fechada, da tabela 45, em m²·K/W. Um só valor: a tabela não separa por cor. */
interface Dados { simples: Tres | null; duplo: Tres; opaca?: true; dR: number }
const LAMINAS = { simples: [0.07, 0.1, 0.13], duplo: [0.04, 0.07, 0.09], opaca: true } as const
const FORA: Record<string, Dados> = {
  persianaPlastica: { ...LAMINAS, dR: 0.16 }, persianaIsolada: { ...LAMINAS, dR: 0.19 }, persianaMetal: { ...LAMINAS, dR: 0.12 }, persianaMadeira: { simples: [0.05, 0.08, 0.1], duplo: [0.04, 0.05, 0.07], opaca: true, dR: 0.16 },
  venezianoMetal: { simples: [0.14], duplo: [0.09], dR: 0.08 }, venezianoMadeira: { simples: [0.11], duplo: [0.08], dR: 0.08 },
  lonaOpaca: { simples: [0.07, 0.09, 0.12], duplo: [0.04, 0.06, 0.08], dR: 0.08 }, lonaPouco: { simples: [0.14, 0.17, 0.19], duplo: [0.1, 0.12, 0.14], dR: 0.08 }, lonaMuito: { simples: [0.21, 0.23, 0.25], duplo: [0.16, 0.18, 0.2], dR: 0.08 },
  portadaOpaca: { simples: [0.04, 0.07, 0.09], duplo: [0.03, 0.05, 0.06], opaca: true, dR: 0.22 }, portadaRegulavel: { ...LAMINAS, dR: 0.08 }, portadaFixa: { simples: [0.14], duplo: [0.09], dR: 0.08 },
}
const DADOS: Record<Posicao, Record<string, Dados>> = {
  fora: FORA, entre: { veneziano: { simples: null, duplo: [0.28, 0.34, 0.4], dR: 0 } },
  dentro: {
    cortinaOpaca: { simples: [0.33, 0.44, 0.54], duplo: [0.37, 0.46, 0.55], opaca: true, dR: 0.08 }, cortinaLigeira: { simples: [0.36, 0.46, 0.56], duplo: [0.38, 0.47, 0.56], dR: 0.08 }, cortinaTransparente: { simples: [0.38, 0.48, 0.58], duplo: [0.39, 0.48, 0.58], dR: 0.08 }, cortinaMuito: { simples: [0.7], duplo: [0.63], dR: 0.08 },
    estore: { simples: [0.45, 0.56, 0.65], duplo: [0.47, 0.59, 0.69], dR: 0.08 }, persiana: { simples: [0.35, 0.45, 0.57], duplo: [0.4, 0.55, 0.65], opaca: true, dR: 0.08 }, portadaOpaca: { simples: [0.3, 0.4, 0.5], duplo: [0.35, 0.46, 0.58], opaca: true, dR: 0.22 },
  },
}
export interface Dispositivo extends Protecao { posicao: Posicao; tipo: TipoProtecao; /** Fator solar da tabela 48, com o vidro corrente. */ gvc: number; opaca: boolean; dR: number; fixa?: true }
/** Lâminas que não se mexem só podem estar fixas. */
export const soFixa = (tipo: TipoProtecao) => tipo === 'portadaFixa'
export const temCores = (posicao: Posicao, tipo: TipoProtecao) => DADOS[posicao][tipo].duplo.length > 1
export const eDuplo = (v: Vidro) => v !== 'simples'
/** As proteções escolhidas, de fora para dentro. Num vidro simples não há espaço entre vidros. */
export const dispositivos = (j: EscolhaJanela): Dispositivo[] => POSICOES.flatMap((posicao): Dispositivo[] => {
  const p = j.protecoes?.[posicao]
  if (!p) return []
  const d = DADOS[posicao][p.tipo], coluna = eDuplo(j.vidro) ? d.duplo : d.simples
  return coluna ? [{ posicao, tipo: p.tipo, ...(p.cor ? { cor: p.cor } : {}), gvc: coluna[coluna.length > 1 ? CORES.indexOf(p.cor ?? 'clara') : 0], opaca: !!d.opaca, dR: d.dR, ...(p.fixa || soFixa(p.tipo) ? { fixa: true as const } : {}) }] : []
})

/** Tabela 51: fator solar do vidro sem ficha. */
export const G: Record<Exclude<Vidro, 'ficha'>, number> = { simples: 0.88, duplo: 0.78, baixo: 0.2 }
/** Vidro corrente da tabela 48: divisor das equações 19 a 23. */
export const corrente = (v: Vidro) => (eDuplo(v) ? 0.75 : 0.85)
type PorLado = Record<Orientacao, number>
/** Tabela 49: parte do tempo com as móveis fechadas no verão. */
const FMV: PorLado = { N: 0, NE: 0.4, NO: 0.4, S: 0.6, SE: 0.7, SO: 0.7, E: 0.6, O: 0.6 }
/** Tabela 50. */
const FW_SIMPLES: PorLado = { N: 0.85, NE: 0.9, NO: 0.9, S: 0.8, SE: 0.9, SO: 0.9, E: 0.9, O: 0.9 }, FW_DUPLO: PorLado = { N: 0.8, NE: 0.85, NO: 0.85, S: 0.75, SE: 0.85, SO: 0.85, E: 0.85, O: 0.85 }
const HORIZONTAL = { fmv: 0.9, fw: 0.9 }, FW_INVERNO = 0.9
/** Tabelas 54 e 55, a 0, 30, 45 e 60°. Poente é igual a nascente. */
type Palas = Record<'N' | 'NE' | 'E' | 'SE' | 'S', Tres>
type Estacao = 'inverno' | 'verao'
const FO: Record<Estacao, Palas> = {
  inverno: { N: [1, 1, 1, 1], NE: [1, 0.94, 0.9, 0.85], E: [1, 0.84, 0.74, 0.64], SE: [1, 0.76, 0.63, 0.49], S: [1, 0.73, 0.59, 0.44] },
  verao: { N: [1, 0.98, 0.97, 0.94], NE: [1, 0.86, 0.78, 0.7], E: [1, 0.75, 0.64, 0.55], SE: [1, 0.68, 0.57, 0.5], S: [1, 0.63, 0.55, 0.52] },
}
/** Os 0,45 a sul e a 30° estão assim no Manual, embora sejam mais baixos do que a 45°. */
const FO_MADEIRA: Record<Estacao, Palas> = {
  inverno: { N: [1, 1, 1, 1], NE: [1, 0.92, 0.88, 0.83], E: [1, 0.82, 0.72, 0.62], SE: [1, 0.68, 0.6, 0.48], S: [1, 0.45, 0.56, 0.43] },
  verao: { N: [1, 0.97, 0.95, 0.92], NE: [1, 0.84, 0.76, 0.68], E: [1, 0.74, 0.63, 0.55], SE: [1, 0.69, 0.6, 0.54], S: [1, 0.68, 0.62, 0.6] },
}
const LADO: Record<Orientacao, keyof Palas> = { N: 'N', NE: 'NE', NO: 'NE', E: 'E', O: 'E', SE: 'SE', SO: 'SE', S: 'S' }
/** Tabelas 56 e 57, para a pala à esquerda. A da direita é o espelho. */
const UM: Tres = [1, 1, 1, 1]
const FF: Record<Estacao, Record<Orientacao, Tres>> = {
  inverno: { N: UM, NE: UM, E: UM, SE: [1, 0.97, 0.95, 0.91], S: [1, 0.93, 0.88, 0.83], SO: [1, 0.91, 0.86, 0.79], O: [1, 0.87, 0.8, 0.72], NO: [1, 0.89, 0.84, 0.8] },
  verao: { N: UM, NE: UM, E: [1, 0.96, 0.96, 0.95], SE: [1, 0.91, 0.85, 0.77], S: [1, 0.91, 0.87, 0.84], SO: [1, 0.96, 0.95, 0.93], O: [1, 0.95, 0.93, 0.88], NO: [1, 0.86, 0.78, 0.69] },
}
const ESPELHO: Record<Orientacao, Orientacao> = { N: 'N', S: 'S', NE: 'NO', NO: 'NE', E: 'O', O: 'E', SE: 'SO', SO: 'SE' }
const ANGULOS = [0, 30, 45, 60]
/** Entre dois ângulos da tabela, interpola; acima do último fica o último. */
function noAngulo(t: Tres, angulo: number): number {
  const a = Math.min(60, angulo), i = a < 30 ? 0 : a < 45 ? 1 : 2
  return t[i] + ((t[i + 1] - t[i]) * (a - ANGULOS[i])) / (ANGULOS[i + 1] - ANGULOS[i])
}
const graus = (avanco: number, meio: number) => (avanco ? (Math.atan(avanco / meio) * 180) / Math.PI : 0)

export interface Sombra { cima: number; esquerda: number; direita: number; /** Sem palas: só o contorno do vão. */ soRecuo: boolean; fo: Record<Estacao, number>; ff: Record<Estacao, number>; /** Fo · Ff. */ total: Record<Estacao, number> }
/** Ângulos medidos do meio do vidro, em graus. */
export function angulos(j: EscolhaJanela): Pick<Sombra, 'cima' | 'esquerda' | 'direita' | 'soRecuo'> {
  const r = j.recuo ?? 0, lado = (p = 0) => graus(p + r, j.largura / 2)
  return { cima: j.pala ? graus(j.pala + r, j.altura / 2 + (j.acima ?? 0)) : graus(r, j.altura / 2), esquerda: lado(j.esquerda), direita: lado(j.direita), soRecuo: !j.pala && !j.esquerda && !j.direita }
}
/** Vidro recuado sem palas: o Manual não deixa passar de 0,90 (p. 84). */
export const RECUO_MAX = 0.9
function sombraDe(j: EscolhaJanela, virada: Orientacao, madeira: boolean): Sombra {
  const a = angulos(j), t = madeira ? FO_MADEIRA : FO, em = (f: (e: Estacao) => number) => ({ inverno: f('inverno'), verao: f('verao') })
  const fo = em((e) => noAngulo(t[e][LADO[virada]], a.cima)), ff = em((e) => noAngulo(FF[e][virada], a.esquerda) * noAngulo(FF[e][ESPELHO[virada]], a.direita))
  return { ...a, fo, ff, total: em((e) => (a.soRecuo && j.recuo ? Math.min(RECUO_MAX, fo[e] * ff[e]) : fo[e] * ff[e])) }
}

export type FaltaSol = 'virada' | 'g' | 'gtot' | 'local' | 'areas'
export interface Sol {
  verao: ZonaVerao | null; g: number | null; fonteG: string; protecoes: Dispositivo[]
  /** Tudo fechado, e só com as fixas. */
  gtot: number | null; gtotFixas: number | null
  /** O gtot vem da ficha do conjunto. */
  daFicha: boolean
  /** Fatores de inverno e de verão para o cálculo do edifício. */
  gi: number | null; gv: number | null; /** Parte do tempo com as móveis fechadas e correção do vidro. */ fmv: number; fw: number
  /** Null na horizontal e enquanto falta a orientação. */
  sombra: Sombra | null
  /** gtot · Fo · Ff: o que se compara. */
  valor: number | null; max: number | null; maxBase: number | null
  /** Vãos em relação ao pavimento ou à fachada, e onde o máximo começa a descer. */
  razao: number | null; limite: number
  isenta: 'norte' | 'pouco' | null
  /** Sol que entra no inverno: gi · Fo · Ff. */
  inverno: number | null
  faltam: FaltaSol[]; estado: Estado
}
/** Tabela 8 da portaria, por zona de verão. */
const MAXIMO = { fraca: [0.15, 0.1, 0.1], corrente: [0.56, 0.56, 0.5] }
const comFonte = (v?: ValorComFonte) => (v?.valor !== undefined && v.fonte?.trim() ? v.valor : null)

/** Equações 19 a 23: contam de fora para dentro, até à primeira opaca. */
export function gComProtecoes(g: number, vidro: Vidro, lista: Dispositivo[]): number {
  const ref = corrente(vidro), i = lista.findIndex((d) => d.opaca), produto = (l: Dispositivo[]) => l.reduce((a, d) => (a * d.gvc) / ref, 1)
  if (i < 0) return g * produto(lista)
  return lista[i].posicao === 'fora' ? lista[i].gvc * produto(lista.slice(0, i)) : g * produto(lista.slice(0, i + 1))
}

export function calcularSol(j: EscolhaJanela, legal: Legal, lugar: Lugar | null): Sol {
  const casa = legal.edificio !== 'servicos', verao = zonaVeraoDe(lugar), protecoes = dispositivos(j), fixas = protecoes.filter((d) => d.fixa), moveis = protecoes.length - fixas.length
  const g = j.g?.valor !== undefined || j.vidro === 'ficha' ? comFonte(j.g) : G[j.vidro], fonteG = j.g?.valor !== undefined || j.vidro === 'ficha' ? j.g?.fonte ?? '' : MANUAL_G
  const daFicha = protecoes.length > 0 && j.gtot?.valor !== undefined, gtot = daFicha ? comFonte(j.gtot) : g === null ? null : gComProtecoes(g, j.vidro, protecoes)
  const gtotFixas = !fixas.length ? null : !moveis ? gtot : g === null ? null : gComProtecoes(g, j.vidro, fixas)
  const virada = j.horizontal ? null : j.virada ?? null, comLado = !!j.horizontal || virada !== null, fmv = virada ? FMV[virada] : HORIZONTAL.fmv, fw = virada ? (eDuplo(j.vidro) ? FW_DUPLO : FW_SIMPLES)[virada] : HORIZONTAL.fw
  const aberta = fixas.length ? gtotFixas : g === null ? null : fw * g, gi = fixas.length ? gtotFixas : g === null ? null : FW_INVERNO * g
  const gv = !comLado || aberta === null ? null : moveis ? (gtot === null ? null : fmv * gtot + (1 - fmv) * aberta) : aberta
  const sombra = virada ? sombraDe(j, virada, lugar?.nuts === 'RA da Madeira') : null, valor = gtot === null || !comLado ? null : gtot * (sombra?.total.verao ?? 1)
  const razao = j.base && j.vaos !== undefined ? j.vaos / j.base : null, limite = casa ? 0.15 : 0.3
  const maxBase = verao && MAXIMO[casa && j.fraca ? 'fraca' : 'corrente'][verao.zona - 1], max = maxBase && maxBase * (razao !== null && razao > limite ? limite / razao : 1)
  const isenta = virada === 'N' || virada === 'NE' || virada === 'NO' ? 'norte' : casa && razao !== null && razao <= 0.05 ? 'pouco' : null
  const faltam: FaltaSol[] = [...(comLado ? [] : ['virada' as const]), ...(g === null ? ['g' as const] : []), ...(daFicha && gtot === null ? ['gtot' as const] : []), ...(verao || isenta ? [] : ['local' as const]), ...(razao === null && !isenta ? ['areas' as const] : [])]
  // Sem as áreas, o máximo só pode descer: um valor acima já não cumpre, um valor abaixo fica por confirmar
  const passa = valor !== null && max !== null && dentroDe(valor, Number(max.toFixed(2)))
  const estado: Estado = isenta ? 'cumpre' : valor === null || max === null ? 'porConfirmar' : !passa ? 'naoCumpre' : razao === null ? 'porConfirmar' : 'cumpre'
  return { verao, g, fonteG, protecoes, gtot, gtotFixas, daFicha, gi, gv, fmv, fw, sombra, valor, max, maxBase, razao, limite, isenta, inverno: gi === null || !comLado ? null : gi * (sombra?.total.inverno ?? 1), faltam, estado }
}
