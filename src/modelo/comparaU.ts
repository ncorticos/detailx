// Compara o U de todas as soluções do projeto com o máximo legal no mesmo local.
import { VAPOR_INICIAL } from './condensacao'
import { calcularExigencias, resumoU, type Exigencias, type ResumoU } from './exigencias'
import { calcularJanela, type Janela } from './janela'
import { documentoDe, nomeCompleto } from './projeto'
import { calcularTermica } from './termica'
import type { Detalhe, LinhaCalculo, Projeto } from './tipos'

/** O clima e o local escolhidos numa linha servem às outras da mesma obra que ainda não os têm. */
export function comLocalDaObra(projeto: Projeto, linha: LinhaCalculo): LinhaCalculo {
  const todas = projeto.detalhes.flatMap((d) => d.linhas ?? []), clima = todas.find((l) => l.vapor)?.vapor, legal = todas.find((l) => l.legal)?.legal
  return { ...linha, ...(!linha.vapor && clima ? { vapor: { ...clima, uso: VAPOR_INICIAL.uso } } : {}), ...(!linha.legal && legal ? { legal } : {}) }
}
/** De onde vem o local da janela: a primeira linha do detalhe; sem ela, o da própria janela ou o da obra. */
export const localDaJanela = (projeto: Projeto, d: Detalhe): LinhaCalculo => comLocalDaObra(projeto, d.linhas?.[0] ?? { id: '', a: { x: 0, y: 0 }, b: { x: 0, y: 0 }, ...(d.janela?.legal ? { legal: d.janela.legal } : {}) })
/** Uma janela não tem linha de cálculo: ocupa este id. */
export const JANELA = 'janela'
export interface Solucao { detalheId: string; linhaId: string; nome: string; /** Ordem da linha, quando o detalhe tem mais do que uma. */ ordem: number | null; conta: Pick<Exigencias, 'lugar' | 'zona' | 'U' | 'chuva' | 'terreno'>; janela?: Janela; resumo: ResumoU | null }
const daJanela = (d: Detalhe, c: Janela): Solucao => ({ detalheId: d.id, linhaId: JANELA, nome: nomeCompleto(d), ordem: null, conta: { lugar: c.lugar, zona: c.zona, U: c.U, chuva: null, terreno: false }, janela: c, resumo: c.max === null ? null : { estado: c.estado, max: c.max } })
export function compararSolucoes(projeto: Projeto): Solucao[] {
  return projeto.detalhes.flatMap((d) => [...(d.linhas ?? []).flatMap((l, i, ls): Solucao[] => {
    const linha = comLocalDaObra(projeto, l), termica = calcularTermica(documentoDe(projeto, d.id), linha)
    if (!termica) return []
    const conta = calcularExigencias(termica, linha)
    return [{ detalheId: d.id, linhaId: l.id, nome: nomeCompleto(d), ordem: ls.length > 1 ? i + 1 : null, conta, resumo: resumoU(conta) }]
  }), ...(d.janela ? [daJanela(d, calcularJanela(d.janela, localDaJanela(projeto, d)))] : [])])
}
