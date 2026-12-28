// Põe a verificação das condensações em palavras, com a tabela da resistência à difusão do vapor.
import type { Textos } from '../textos/pt'
import { INTERIOR, saturacao, type CamadaVapor, type Condensacao } from './condensacao'
import { ALTURA_GLASER, formasGlaser } from './diagramaGlaser'
import { CTE_CONDENSACOES, ligacaoDe } from './fontes'
import { formatarMm, formatarValor } from './numeros'
import { decimal, enumerar, type LinhaRelatorio, type Relatorio } from './relatorio'

/** Largura do diagrama na folha A4, em mm. */
export const LARGURA_GLASER = 182
/** Arredonda para cima, para o valor escrito chegar sempre. */
export const sdMinimo = (sd: number) => decimal(Math.ceil(sd * 10 - 1e-6) / 10, 1)
const escreverSd = (sd: number) => (sd === Infinity ? '∞' : sd >= 100 ? decimal(sd, 0) : decimal(sd, 2))

export function relatorioCondensacao(c: Condensacao, t: Textos): Relatorio {
  // Com muitas camadas, o diagrama encolhe para o relatório caber numa folha
  const altura = c.camadas.length > 5 ? 62 : ALTURA_GLASER
  const x = t.relatorios, v = x.condensacao, feito = c.estado === 'feito', avisos: string[] = [], numeros = (l: number[]) => enumerar(l.map((i) => String(c.primeira + i + 1)), x.e)
  const nome = (k: CamadaVapor) => k.material?.nome ?? v.caixa
  if (!feito) avisos.push(v.estados[c.estado as Exclude<Condensacao['estado'], 'feito'>])
  if (c.risco.length) {
    avisos.push(c.risco.some((i) => c.camadas[i].material?.arte === 'isolamentos') ? v.isolamentoMolha : v.confirmarSeca)
    // Com a barreira já no desenho não se propõe outra
    if (c.barreiraMinima !== null && !c.temBarreira) avisos.push(v.minima.replace('{sd}', sdMinimo(c.barreiraMinima)))
    else if (c.temBarreira || c.isolamento !== null) avisos.push(v.naoChega)
  }
  if (c.riscoNoMaximo) avisos.push(v.noMaximo.replace('{x}', enumerar([...new Set(c.camadas.flatMap((k) => (k.difusao?.ate ? [`${nome(k)}, ${formatarValor(k.difusao.ate)}`] : [])))], x.e)) + (c.barreiraMinima !== null && !c.temBarreira ? ` ${v.minima.replace('{sd}', sdMinimo(c.barreiraMinima))}` : ''))
  if (feito && !c.risco.length && c.temBarreira) avisos.push(v.comBarreira)
  if (feito && c.primeira) avisos.push(v.caixaForte)
  else if (feito && c.camadas.some((k) => !k.material)) avisos.push(v.caixaAviso)
  if (feito && c.fator < c.fatorMinimo) avisos.push(v.bolor)

  const dentroDe = (i: number) => { const q = c.pontos.filter((p) => p.camada === i); return q.length ? decimal(q[q.length - 1].temperatura, 1) : '' }
  const linha = (k: CamadaVapor, i: number): LinhaRelatorio => {
    const falta = k.mu === null || k.R === null, d = k.difusao, risco = c.risco.includes(i)
    const intervalo = d?.ate ? ` ${v.intervalo.replace('{a}', formatarValor(d.valor)).replace('{b}', formatarValor(d.ate))}` : ''
    const fonte = [k.material ? (d ? `${d.fonte}.${intervalo}` : v.semMu) : v.ar, k.R === null ? v.semR : '', risco ? v.comRisco : ''].filter(Boolean).join(' ')
    return { numero: c.primeira + i + 1, nome: nome(k), falta: falta || risco, fonte, ligacao: d ? ligacaoDe(d.fonte) : null, valores: [formatarMm(k.espessura), k.mu === null ? t.materiais.porPreencher : formatarValor(k.mu), k.sd === null ? '' : escreverSd(k.sd), dentroDe(i)], preencher: falta ? k.material?.id ?? null : null }
  }
  const { clima } = c, Pa = (n: number) => decimal(n, 0)
  return {
    titulo: v.titulo, resultado: !feito ? v.porFazer : c.risco.length ? v.haRisco : c.riscoNoMaximo ? v.talvez : v.semRisco, nota: c.risco.length ? `${c.risco.length > 1 ? v.nasCamadas : v.naCamada} ${numeros(c.risco)}` : '',
    complemento: clima && feito ? v.condicoes.replace('{local}', clima.nome || v.outroLocal).replace('{t}', decimal(clima.temperatura, 1)).replace('{h}', formatarValor(clima.humidade)).replace('{u}', v.usos[c.uso].toLowerCase()).replace('{fonte}', clima.fonte) : undefined,
    avisos, ...(feito ? { diagrama: { formas: formasGlaser(c, LARGURA_GLASER, 'real', t, altura), altura } } : {}),
    formula: [v.formulaSd, ...(clima && feito ? [
      v.formulaPressao.replace('{h}', decimal(c.uso / 100, 2)).replace('{s}', Pa(saturacao(INTERIOR))).replace('{p}', Pa(c.pressaoDentro)).replace('{h2}', decimal(clima.humidade / 100, 2)).replace('{s2}', Pa(saturacao(clima.temperatura))).replace('{p2}', Pa(c.pressaoFora)),
      `${v.formulaBolor} ${decimal(c.fator, 2)}. ${v.minimoBolor} ${decimal(c.fatorMinimo, 2)}: ${c.fator >= c.fatorMinimo ? v.cumpre : v.naoCumpre}`] : [])],
    fonteFormula: { texto: CTE_CONDENSACOES, ligacao: ligacaoDe(CTE_CONDENSACOES)! },
    dados: v.dados, colunaNome: x.camadaFonte, colunas: [[x.espessura, 'mm'], ['μ', ''], ['Sd', 'm'], [v.temperatura, v.temperatura2]],
    linhas: c.camadas.map(linha), total: c.camadas.some((k) => k.sd === null) ? v.totalParcial : v.total, totais: ['', '', escreverSd(c.sd), ''], exclusoes: v.exclusoes,
    ...(clima && feito ? { outrasFontes: [clima.fonte] } : {}),
  }
}
