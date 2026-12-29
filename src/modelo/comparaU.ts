// Compara o U de todas as soluções do projeto com o máximo legal no mesmo local.
import { VAPOR_INICIAL } from './condensacao'
import { calcularExigencias, resumoU, type Exigencias, type ResumoU } from './exigencias'
import { documentoDe, nomeCompleto } from './projeto'
import { calcularTermica } from './termica'
import type { LinhaCalculo, Projeto } from './tipos'

/** O clima e o local escolhidos numa linha servem às outras da mesma obra que ainda não os têm. */
export function comLocalDaObra(projeto: Projeto, linha: LinhaCalculo): LinhaCalculo {
  const todas = projeto.detalhes.flatMap((d) => d.linhas ?? []), clima = todas.find((l) => l.vapor)?.vapor, legal = todas.find((l) => l.legal)?.legal
  return { ...linha, ...(!linha.vapor && clima ? { vapor: { ...clima, uso: VAPOR_INICIAL.uso } } : {}), ...(!linha.legal && legal ? { legal } : {}) }
}
export interface Solucao { detalheId: string; linhaId: string; nome: string; /** Ordem da linha, quando o detalhe tem mais do que uma. */ ordem: number | null; conta: Exigencias; resumo: ResumoU | null }
export function compararSolucoes(projeto: Projeto): Solucao[] {
  return projeto.detalhes.flatMap((d) => (d.linhas ?? []).flatMap((l, i, ls): Solucao[] => {
    const linha = comLocalDaObra(projeto, l), termica = calcularTermica(documentoDe(projeto, d.id), linha)
    if (!termica) return []
    const conta = calcularExigencias(termica, linha)
    return [{ detalheId: d.id, linhaId: l.id, nome: nomeCompleto(d), ordem: ls.length > 1 ? i + 1 : null, conta, resumo: resumoU(conta) }]
  }))
}
