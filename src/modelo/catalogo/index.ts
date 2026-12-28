// Catálogo de pontes térmicas: tipos de ligação, o que se pode escolher em cada um e a ficha do Itecons correspondente.
// Os desenhos são próprios e a app não traz valores de ψ: a ficha abre-se no catálogo.
import type { Textos } from '../../textos/pt'
import type { GrupoPonte } from '../modelos'
import type { Desenhado } from '../modelos/pecasModelo'
import { novoId, type Documento } from '../tipos'
import { coberturas } from './coberturas'
import { vaos } from './vaos'
import { paredes } from './paredes'
import { pavimentos } from './pavimentos'
import { varandas } from './varandas'

export type NomeLigacao = keyof Textos['catalogo']['lista']
export type NomeEixo = keyof Textos['catalogo']['eixos']
export type NomeExplicacao = keyof Textos['catalogo']['explicacoes']
export type Escolha = Partial<Record<NomeEixo, string>>
/** O que se escolhe, os valores possíveis e o de partida, que é o primeiro se não se disser. */
export type Eixo = [id: NomeEixo, opcoes: string[], inicial?: string]
type P = [x: number, y: number]
export interface MarcaSituacao { zona: P[]; setas: [de: P, ate: P][]
  /** Altura a que se mede a parede corrente. */
  corrente: number; largura: number }
export interface TipoLigacao {
  id: NomeLigacao; grupo: GrupoPonte
  /** Página do tipo no catálogo do Itecons e quantas situações lá tem. */
  pagina: number; situacoes: number
  eixos(e: Escolha): Eixo[]
  /** Página da situação; null se o catálogo não a tiver. */
  ficha(e: Escolha): number | null
  desenhar(e: Escolha, t: Textos): { desenho: Desenhado; marca: MarcaSituacao }
  explicar(e: Escolha): { chave: NomeExplicacao; /** O isolamento passa sem interrupção. */ bom: boolean }
  /** Que mudança mostra o efeito da correção: a situação má e a boa. */
  par(e: Escolha): [sem: Escolha, com: Escolha] | null
}
export const ligacoes: TipoLigacao[] = [...paredes, ...pavimentos, ...varandas, ...coberturas, ...vaos]
export const ligacaoDe = (id: string | undefined) => ligacoes.find((l) => l.id === id)
export const enderecoFicha = (id: number) => `https://www.itecons.uc.pt/catalogoptl/index.php?module=nivs&id=${id}`

export const mesmaEscolha = (a: Escolha, b: Escolha) => { const k = Object.keys(a) as NomeEixo[]; return k.length === Object.keys(b).length && k.every((x) => a[x] === b[x]) }
/** Escolha completa e possível: o que deixou de servir passa ao valor de partida. */
export function acertar(l: TipoLigacao, e: Escolha): Escolha {
  const n: Escolha = Object.fromEntries(l.eixos(e).map(([k, o, inicial = o[0]]) => [k, o.includes(e[k]!) ? e[k] : inicial]))
  return mesmaEscolha(n, e) ? n : acertar(l, n)
}
/** Todas as escolhas possíveis de um tipo, a partir da inicial. */
export function todasEscolhas(l: TipoLigacao): Escolha[] {
  const r = [acertar(l, {})]
  for (let i = 0; i < r.length; i++) for (const [k, o] of l.eixos(r[i])) for (const v of o) { const e = acertar(l, { ...r[i], [k]: v }); if (!r.some((x) => mesmaEscolha(x, e))) r.push(e) }
  return r
}
/** Escolhas acrescentadas depois da primeira versão, com o valor que os ficheiros antigos desenhavam. */
export const ANTES: Escolha = { bloco: 'simples', pilar: 'face', sitio: 'peitoril', caixilho: 'contacto', revestimento: 'chapa', desvao: 'sem', platibanda: 'volta' }
/** As construções de cada ficha do catálogo do Itecons, com as medidas de partida. */
export function situacoesDe(l: TipoLigacao): { escolha: Escolha; ficha: number }[] {
  const r = new Map<string, { escolha: Escolha; ficha: number }>()
  for (const escolha of todasEscolhas(l)) {
    const ficha = l.ficha(escolha), k = JSON.stringify({ ficha, ...escolha, isolamento: undefined })
    if (ficha !== null && !r.has(k)) r.set(k, { ficha, escolha })
  }
  return [...r.values()]
}
export function criarSituacao(l: TipoLigacao, escolha: Escolha, t: Textos): Documento {
  const e = acertar(l, escolha), { desenho: { lugares, ...doc }, marca: { corrente: y, largura } } = l.desenhar(e, t)
  return { ...doc, linhas: [{ id: novoId(), a: { x: 20, y }, b: { x: largura - 5, y } }], ligacao: { id: l.id, escolha: e, pecas: lugares } }
}
