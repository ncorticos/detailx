// Põe a conta do carbono em palavras.
import type { Textos } from '../textos/pt'
import type { CamadaCarbono, ContaCarbono } from './carbono'
import { ligacaoDe } from './fontes'
import { formatarMm, formatarValor } from './numeros'
import { decimal, enumerar, type LinhaRelatorio, type Relatorio } from './relatorio'

const UNIDADE = 'kg CO₂e/m²'
/** `ano` é o da consulta, para avisar de fatores fora de validade. */
export function relatorioCarbono(r: ContaCarbono, t: Textos, ano: number, entreEspacos = false): Relatorio {
  const x = t.relatorios, c = x.carbono, avisos: string[] = [], contadas = r.camadas.filter((y) => y.fossil !== null)
  const nome = (y: CamadaCarbono) => y.material?.nome ?? x.vazio
  if (r.fossil === null) avisos.push(c.nadaContado)
  if (r.faltam.length) {
    const lista = [...new Set(r.faltam.map((y) => `${nome(y)} (${formatarMm(y.espessura)} mm)`))]
    avisos.push(`${lista.length === 1 ? x.falta1 : `${x.faltam} ${lista.length} ${x.valores}`}: ${enumerar(lista, x.e)}.${r.fossil !== null ? ` ${c.maior}` : ''}`)
  }
  const velhas = contadas.filter((y) => y.fator!.ate !== undefined && y.fator!.ate < ano)
  if (velhas.length) avisos.push(`${c.foraValidade}: ${enumerar([...new Set(velhas.map(nome))], x.e)}. ${c.confirma}`)
  const semBiogenico = [...new Set(contadas.filter((y) => y.biogenico === null).map(nome))]
  const fonte = (y: CamadaCarbono): string => {
    const f = y.fator
    if (!f) return ''
    if (y.falta === 'semMassa') return c.semMassa
    if (y.falta === 'outraEspessura') return `${x.soTraz} ${formatarMm(f.espessura!)} mm.`
    return `${f.fonte}${f.ate === undefined ? '' : `, ${c.valido} ${f.ate}`}`
  }
  const fator = (y: CamadaCarbono) => `${formatarValor(y.fator!.valor)} /${y.fator!.por}${y.massaVolumica === undefined ? '' : ` × ${formatarValor(y.massaVolumica)}`}`
  const linha = (y: CamadaCarbono, i: number): LinhaRelatorio => ({
    numero: i + 1, nome: nome(y), falta: !!y.falta, fonte: fonte(y), ligacao: y.fossil !== null ? ligacaoDe(y.fator!.fonte) : null, preencher: y.falta ? y.material!.id : null,
    valores: [formatarMm(y.espessura), y.fossil !== null ? fator(y) : y.falta ? t.materiais.porPreencher : '', y.fossil !== null ? decimal(y.fossil, 1) : y.falta ? x.naoContada : c.naoSeFabrica, y.biogenico !== null ? decimal(y.biogenico, 1) : y.fossil !== null ? c.semDado : ''],
  })
  const por = new Set(contadas.map((y) => y.fator!.por))
  return {
    titulo: c.titulo, resultado: r.fossil === null ? c.semTotal : `${decimal(r.fossil, 1)} ${UNIDADE}`,
    nota: r.fossil === null ? '' : `${c.estimativa}${r.faltam.length ? `. ${c.parcial}: ${contadas.length} ${c.de} ${r.contaveis.length} ${c.camadas}` : ''}`,
    ...(r.fossil === null ? {} : { complemento: `${c.aParte}: ${decimal(r.biogenico, 1)} ${UNIDADE}. ${c.explicaBiogenico}${semBiogenico.length ? ` ${c.semBiogenico}: ${enumerar(semBiogenico, x.e)}.` : ''}` }),
    avisos,
    formula: [...(['m³', 'kg', 'm²'] as const).filter((u) => por.has(u)).map((u) => c.formulas[u]), ...(r.fossil === null ? [] : [`${c.soma} = ${contadas.map((y) => decimal(y.fossil!, 2)).join(' + ')} = ${decimal(r.fossil, 2)} ${UNIDADE}`])],
    dados: entreEspacos ? x.dadosEspacos : x.dados, colunaNome: c.camadaRegisto, colunas: [[x.espessura, 'mm'], [c.fator, 'kg CO₂e'], [c.fossil, UNIDADE], [c.biogenico, UNIDADE]],
    linhas: r.camadas.map(linha), total: r.faltam.length ? c.totalParcial : c.total, totais: ['', '', r.fossil === null ? '' : decimal(r.fossil, 1), r.fossil === null ? '' : decimal(r.biogenico, 1)], exclusoes: c.exclusoes,
  }
}
