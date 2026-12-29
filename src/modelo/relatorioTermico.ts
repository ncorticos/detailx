// Põe a conta térmica em palavras.
import type { Textos } from '../textos/pt'
import type { Chuva } from './chuva'
import { ligacaoDe, MANUAL, MANUAL_VENTILADA } from './fontes'
import { formatarMm } from './numeros'
import { decimal, enumerar, type LinhaRelatorio, type Relatorio } from './relatorio'
import { avisoChuva, fontesChuva, formulaChuva } from './relatorioChuva'
import type { CamadaTermica, Termica } from './termica'

/** `chuva` é a correção já calculada, ou null se não se aplicar. Sem ela, o relatório diz que não está incluída. */
export function relatorioTermico(r: Termica, t: Textos, chuva?: Chuva | null): Relatorio {
  const x = t.relatorios, avisos: string[] = [], semValor = r.faltam.filter((c) => c.material), vazios = r.camadas.filter((c) => !c.material && !c.fora), { ventilacao } = r.caixa ?? {}
  const nome = (c: CamadaTermica) => c.material?.nome ?? x.vazio
  const espessuras = (c: CamadaTermica) => enumerar((c.material?.resistencias ?? []).map((q) => formatarMm(q.espessura)), x.e)
  if (r.terreno) avisos.push(x.terreno)
  else if (!r.soma) avisos.push(x.nadaContado)
  if (semValor.length) {
    const lista = [...new Set(semValor.map((c) => `${nome(c)} (${formatarMm(c.espessura)} mm)`))]
    avisos.push(`${lista.length === 1 ? x.falta1 : `${x.faltam} ${lista.length} ${x.valores}`}: ${enumerar(lista, x.e)}.${r.U !== null ? ` ${lista.length === 1 ? x.maisBaixo : x.maisBaixoVarios}` : ''}`)
  }
  if (r.primeira) avisos.push(x.vazioForte.replace('{e}', formatarMm(r.camadas[r.primeira - 1].espessura)))
  vazios.forEach((v, i) => avisos.push(`${x.vazioAviso} ${formatarMm(v.espessura)} mm. ${v.R === null ? x.vazioGrande : i || r.primeira ? x.vazioDentro : ventilacao === 'fraca' ? x.vazioFraco : x.vazioEfeito}`))
  if (chuva) avisos.push(...avisoChuva(chuva, t))
  const superficie = (texto: string, valor: number): LinhaRelatorio => ({ numero: null, nome: texto, fonte: r.primeira ? MANUAL_VENTILADA : MANUAL, ligacao: ligacaoDe(MANUAL), valores: ['', '', decimal(valor, 3)], falta: false, preencher: null })
  const camada = (c: CamadaTermica, i: number): LinhaRelatorio => ({
    numero: i + 1, nome: nome(c), falta: c.R === null && !c.fora,
    fonte: c.fora ? x.foraDaCaixa : c.fonte?.fonte ?? (c.falta === 'outraEspessura' ? `${x.soTraz} ${espessuras(c)} mm.` : ''), ligacao: c.fonte ? ligacaoDe(c.fonte.fonte) : null,
    valores: [formatarMm(c.espessura), c.condutibilidade !== undefined ? decimal(c.condutibilidade, 3) : c.R !== null ? x.porEspessura : c.material && !c.fora ? t.materiais.porPreencher : '', c.R === null ? x.naoContada : decimal(c.R, 3)], preencher: c.R === null && !c.fora ? c.material?.id ?? null : null,
  })
  const fora = r.entreEspacos || r.primeira ? 'Rsi' : 'Rse', interior = `${x.interior}, Rsi, ${x.fluxo} ${x.fluxos[r.fluxo]}`
  return {
    titulo: x.termica, dados: r.entreEspacos ? x.dadosEspacos : x.dados, colunaNome: x.camadaFonte, colunas: [[x.espessura, 'mm'], [x.condutibilidade, 'W/(m·K)'], [x.resistencia, 'm²·K/W']],
    resultado: r.U === null ? x.semU : `U = ${decimal(chuva?.U ?? r.U, 2)} W/(m²·K)`,
    nota: r.U === null ? '' : `${r.faltam.length ? x.incompleta : x.estimativa}${!chuva ? '' : `. ${chuva.delta === null ? x.chuvas.semCorrecao : `${x.chuvas.nota} ${decimal(r.U, 2)}`}`}`, avisos,
    formula: [x.formulaR, `U = 1 / (Rsi + ΣR + ${fora})${r.U === null ? '' : ` = 1 / (${decimal(r.rsi, 2)} + ${decimal(r.soma, 3)} + ${decimal(r.rse, 2)}) = ${decimal(r.U, 3)}`}`, ...(chuva ? formulaChuva(chuva, t) : [])],
    linhas: [...r.camadas.slice(0, r.primeira).map(camada), superficie(r.entreEspacos ? `${x.outroEspaco}, Rsi, ${x.fluxo} ${x.fluxos[r.fluxo]}` : r.primeira ? x.superficieCaixa : x.exterior, r.rse), ...r.camadas.slice(r.primeira).map((c, i) => camada(c, i + r.primeira)), superficie(interior, r.rsi)],
    total: x.total, totais: ['', '', decimal(r.total, 3)],
    ...(chuva ? { outrasFontes: fontesChuva(chuva) } : {}),
    exclusoes: [x.pontes, ...(chuva === undefined && r.fluxo === 'ascendente' && !r.entreEspacos ? [x.chuva] : chuva?.delta ? [x.chuvas.exclusoes.slice(1).join(' ')] : []), x.fixacoes, x.heterogeneas, x.certificado],
  }
}
