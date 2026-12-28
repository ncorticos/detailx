// Perdas pelas pontes térmicas do projeto: comprimento × ψ. O ψ é escrito por quem faz o relatório e só conta com a referência da ficha.
import type { Textos } from '../textos/pt'
import { formatarMm, formatarValor } from './numeros'
import { CATALOGO_PTL, catalogoDe, ePonte, lerPonte } from './ponteTermica'
import { documentoDe, nomeCompleto } from './projeto'
import { decimal, enumerar, type Relatorio } from './relatorio'
import type { Detalhe, Projeto, Psi } from './tipos'

type Falta = 'comprimento' | 'valor' | 'referencia'
export interface Ligacao {
  detalhe: Detalhe; psi: Psi; faltam: Falta[]
  /** W/K, só quando não falta nada. */
  perda: number | null
  catalogo: string
  /** Isolamento da parede no desenho, em mm, se for diferente do da ficha. */
  outroIsolamento?: number
}
/** Contam-se as ligações dos modelos de ponte térmica, menos as variantes: são outra hipótese para o mesmo sítio. */
export const contaPsi = (d: Detalhe) => (d.psi ? !d.psi.fora : ePonte(d.modelo?.id) && !d.varianteDe)

/** Isolamento da parede tal como está no desenho; null se não se sabe. */
function isolamentoDe(p: Projeto, d: Detalhe, t: Textos): number | null {
  const ponte = lerPonte(documentoDe(p, d.id), t)
  return ponte ? ponte.corrente.isolamento || null : d.modelo?.medidas.isolamento ?? null
}

export function ligacoesDe(p: Projeto, t: Textos): Ligacao[] {
  return p.detalhes.filter(contaPsi).map((detalhe) => {
    const psi = detalhe.psi ?? {}, { comprimento, valor, referencia, isolamento } = psi, desenho = isolamento === undefined ? null : isolamentoDe(p, detalhe, t)
    const faltam: Falta[] = [...(comprimento === undefined ? ['comprimento' as const] : []), ...(valor === undefined ? ['valor' as const] : []), ...(referencia ? [] : ['referencia' as const])]
    return { detalhe, psi, faltam, perda: faltam.length ? null : comprimento! * valor!, catalogo: catalogoDe(detalhe.modelo?.id),
      ...(desenho !== null && isolamento !== desenho ? { outroIsolamento: desenho } : {}) }
  })
}

export function relatorioPontes(ls: Ligacao[], t: Textos): Relatorio {
  const x = t.relatorios, s = x.pontesTermicas, prontas = ls.filter((l) => l.perda !== null), n = ls.length - prontas.length, total = prontas.reduce((v, l) => v + l.perda!, 0)
  const nomeFaltas = (l: Ligacao) => enumerar(l.faltam.map((f) => s.faltas[f]), x.e)
  return {
    titulo: s.titulo, resultado: prontas.length ? `${decimal(total, 2)} W/K` : s.semTotal, nota: n ? s.parcial.replace('{n}', String(prontas.length)).replace('{m}', String(ls.length)) : '', complemento: s.explica,
    avisos: [
      ...ls.filter((l) => l.outroIsolamento !== undefined).map((l) => s.outroIsolamento.replace('{d}', nomeCompleto(l.detalhe)).replace('{f}', formatarMm(l.psi.isolamento!)).replace('{i}', formatarMm(l.outroIsolamento!))),
      ...(n ? [s.incompleto] : []),
    ],
    formula: [s.formula, ...prontas.map((l) => `${l.detalhe.codigo}: ${formatarValor(l.psi.valor!)} × ${formatarValor(l.psi.comprimento!)} = ${decimal(l.perda!, 2)} W/K`)],
    dados: s.dados, colunaNome: s.ligacaoReferencia, colunas: [[s.comprimento, 'm'], ['ψ', 'W/(m·K)'], [s.perda, 'W/K']],
    linhas: ls.map((l, i) => ({
      numero: i + 1, nome: nomeCompleto(l.detalhe), falta: l.perda === null, preencher: null, ligacao: null,
      fonte: [l.psi.referencia, l.psi.isolamento === undefined ? '' : `${s.isolamentoFicha}: ${formatarMm(l.psi.isolamento)} mm`, l.faltam.length ? `${s.falta} ${nomeFaltas(l)}` : ''].filter(Boolean).join('. '),
      valores: [l.psi.comprimento, l.psi.valor].map((v) => (v === undefined ? t.materiais.porPreencher : formatarValor(v))).concat(l.perda === null ? x.naoContada : decimal(l.perda, 2)),
    })),
    total: n ? s.totalParcial : x.carbono.total, totais: ['', '', prontas.length ? decimal(total, 2) : ''], exclusoes: s.exclusoes,
    fonteFormula: { texto: s.fonte, ligacao: CATALOGO_PTL },
  }
}
