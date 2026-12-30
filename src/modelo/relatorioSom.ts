// Põe a estimativa do som em palavras.
import { decimaisDe } from '../textos/idioma'
import type { Textos } from '../textos/pt'
import { CTE_HR, ligacaoDe } from './fontes'
import { formatarMm, formatarValor } from './numeros'
import { EDICAO } from './registosCarbono'
import { decimal, enumerar, type LinhaRelatorio, type Relatorio } from './relatorio'
import type { CamadaSom, ContaSom } from './som'

export function relatorioSom(r: ContaSom, t: Textos, entreEspacos = false): Relatorio {
  const x = t.relatorios, s = x.som, avisos: string[] = [], contadas = r.camadas.filter((c) => c.massa !== null), nome = (c: CamadaSom) => c.material?.nome ?? x.vazio
  if (r.terreno) avisos.push(s.terreno)
  else if (!contadas.length && !r.faltam.length) avisos.push(s.semFolha)
  if (r.faltam.length && !r.terreno) {
    const lista = [...new Set(r.faltam.map((c) => `${nome(c)} (${formatarMm(c.espessura)} mm)`))]
    avisos.push(`${lista.length === 1 ? x.falta1 : `${x.faltam} ${lista.length} ${x.valores}`}: ${enumerar(lista, x.e)}. ${s.semTodas}`)
  }
  const linha = (c: CamadaSom, i: number): LinhaRelatorio => ({
    numero: i + 1, nome: nome(c), falta: !!c.falta, preencher: c.falta ? c.material!.id : null,
    fonte: c.fora ? s.fora[c.fora] : c.massaVolumica?.fonte ?? '', ligacao: c.massaVolumica ? ligacaoDe(c.massaVolumica.fonte) : null,
    valores: [formatarMm(c.espessura), c.massaVolumica ? formatarValor(c.massaVolumica.valor) : c.falta ? t.materiais.porPreencher : '', c.massa === null ? (c.falta ? x.naoContada : '') : decimal(c.massa, 1)],
  })
  const m = r.massa, soma = m === null ? '' : ` = ${contadas.length > 1 ? `${contadas.map((c) => decimal(c.massa!, 1)).join(' + ')} = ` : ''}${decimal(m, 1)} kg/m²`
  const leve = decimaisDe('m ≤ 150 kg/m²: RA = 16,6 × log m + 5'), pesada = decimaisDe('m > 150 kg/m²: RA = 36,5 × log m - 38,5')
  return {
    titulo: s.titulo, resultado: r.RA === null ? s.semRA : `RA ≈ ${decimal(r.RA, 0)} dBA`, nota: r.RA === null ? '' : s.estimativa,
    ...(r.RA === null ? {} : { complemento: s.indice }), avisos,
    formula: [`${s.massa}${soma}`, ...(r.RA === null ? [leve, pesada] : [`${m! <= 150 ? leve : pesada} = ${decimal(r.RA, 1)} dBA`])],
    fonteFormula: { texto: CTE_HR, ligacao: ligacaoDe(CTE_HR)! },
    dados: entreEspacos ? x.dadosEspacos : x.dados, colunaNome: x.camadaFonte, colunas: [[x.espessura, 'mm'], [t.materiais.massaVolumica, 'kg/m³'], [s.colunaMassa, 'kg/m²']],
    linhas: r.camadas.map(linha), total: s.total, totais: ['', '', m === null ? '' : decimal(m, 1)],
    exclusoes: [...s.exclusoes, ...(contadas.some((c) => c.massaVolumica!.fonte.startsWith(EDICAO)) ? [s.alema] : []), s.legal],
  }
}
