// Forma comum a todos os relatórios: o mesmo conteúdo serve o ecrã e a folha A4.
import { comVirgula } from '../textos/idioma'
import type { Forma } from './desenho'
import type { Material } from './materiais'
import type { Fluxo } from './termica'

export interface LinhaRelatorio {
  numero: number | null; nome: string
  /** Fonte do valor ou, sem valor, o que se passa. */
  fonte: string; ligacao: string | null
  /** Um por coluna. */
  valores: string[]; falta: boolean
  /** Material a completar na biblioteca. */
  preencher: string | null
}
export interface Relatorio {
  titulo: string; resultado: string; nota: string; complemento?: string; avisos: string[]; formula: string[]
  /** De onde vem a expressão, quando não é uma simples soma. */
  fonteFormula?: { texto: string; ligacao: string }
  /** Desenho a pôr por baixo dos avisos, com a origem no canto superior esquerdo. */
  diagrama?: { formas: Forma[]; altura: number }
  /** Fontes que não estão em nenhuma linha. */
  outrasFontes?: string[]
  dados: string; colunaNome: string; colunas: [titulo: string, unidade: string][]; linhas: LinhaRelatorio[]
  total: string; totais: string[]; exclusoes: string[]
}
/** O que o esquema das camadas precisa de saber. */
export interface Corte { camadas: { material: Material | null; espessura: number }[]; fluxo: Fluxo; entreEspacos: boolean }

export const decimal = (v: number, casas: number) => { const s = v.toFixed(casas); return comVirgula(Number(s) === 0 ? s.replace('-', '') : s) }
export const enumerar = (l: string[], e: string) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${e} ${l[l.length - 1]}`)
