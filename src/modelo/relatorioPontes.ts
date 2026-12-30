// Perdas pelas pontes térmicas do projeto: comprimento × ψ. O ψ é calculado pela app. Se quem faz o relatório escrever outro, com a referência, vale esse.
import type { Textos } from '../textos/pt'
import { formatarMm, formatarValor } from './numeros'
import { CATALOGO_PTL, catalogoDe, lerMarca, psiDe, temPonte } from './ponteTermica'
import { documentoDe, nomeCompleto } from './projeto'
import { decimal, enumerar, type Relatorio } from './relatorio'
import type { Detalhe, Projeto, Psi } from './tipos'

type Falta = 'comprimento' | 'valor' | 'referencia'
export interface Ligacao {
  detalhe: Detalhe; psi: Psi; faltam: Falta[]
  /** W/K, só quando não falta nada. */
  perda: number | null
  catalogo: string
  /** ψ calculado pela app, usado se não houver um escrito. */
  calculado?: number
  /** Isolamento da parede no desenho, em mm, se for diferente do da ficha. */
  outroIsolamento?: number
}
/** Contam-se as ligações dos modelos e do catálogo de pontes térmicas, menos as variantes: são outra hipótese para o mesmo sítio. */
export const contaPsi = (d: Detalhe) => (d.psi ? !d.psi.fora : temPonte(d) && !d.varianteDe)

/** Isolamento da parede tal como está no desenho; null se não se sabe. */
function isolamentoDe(p: Projeto, d: Detalhe, t: Textos): number | null {
  const ponte = lerMarca(documentoDe(p, d.id), t)
  return ponte ? ponte.corrente.isolamento || null : d.modelo?.medidas.isolamento ?? null
}

export function ligacoesDe(p: Projeto, t: Textos): Ligacao[] {
  return p.detalhes.filter(contaPsi).map((detalhe) => {
    const psi = detalhe.psi ?? {}, { comprimento, valor, referencia, isolamento } = psi, desenho = isolamento === undefined ? null : isolamentoDe(p, detalhe, t)
    const conta = valor === undefined ? psiDe(documentoDe(p, detalhe.id), t) : null, calculado = conta?.ok ? Math.round(conta.valor.psi * 1000) / 1000 : undefined, vale = valor ?? calculado
    const faltam: Falta[] = [...(comprimento === undefined ? ['comprimento' as const] : []), ...(vale === undefined ? ['valor' as const] : []), ...(referencia || calculado !== undefined ? [] : ['referencia' as const])]
    return { detalhe, psi, faltam, perda: faltam.length ? null : comprimento! * vale!, catalogo: catalogoDe(detalhe), ...(calculado === undefined ? {} : { calculado }),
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
    formula: [s.formula, ...prontas.map((l) => `${l.detalhe.codigo}: ${formatarValor(l.psi.valor ?? l.calculado!)} × ${formatarValor(l.psi.comprimento!)} = ${decimal(l.perda!, 2)} W/K`)],
    dados: s.dados, colunaNome: s.ligacaoReferencia, colunas: [[s.comprimento, 'm'], ['ψ', 'W/(m·K)'], [s.perda, 'W/K']],
    linhas: ls.map((l, i) => ({
      numero: i + 1, nome: nomeCompleto(l.detalhe), falta: l.perda === null, preencher: null, ligacao: null,
      fonte: [l.calculado === undefined ? l.psi.referencia : s.calculado, l.psi.isolamento === undefined ? '' : `${s.isolamentoFicha}: ${formatarMm(l.psi.isolamento)} mm`, l.faltam.length ? `${s.falta} ${nomeFaltas(l)}` : ''].filter(Boolean).join('. '),
      valores: [l.psi.comprimento, l.psi.valor ?? l.calculado].map((v) => (v === undefined ? t.materiais.porPreencher : formatarValor(v))).concat(l.perda === null ? x.naoContada : decimal(l.perda, 2)),
    })),
    total: n ? s.totalParcial : x.carbono.total, totais: ['', '', prontas.length ? decimal(total, 2) : ''], exclusoes: s.exclusoes,
    fonteFormula: { texto: s.fonte, ligacao: CATALOGO_PTL },
  }
}
