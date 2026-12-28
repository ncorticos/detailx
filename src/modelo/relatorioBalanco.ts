// Põe o balanço anual da condensação em palavras, com um gráfico da água acumulada e a tabela dos 12 meses.
import type { Textos } from '../textos/pt'
import { CLASSES, ESCORRE, type BalancoAnual, type MesBalanco } from './balancoAnual'
import { saturacao } from './condensacao'
import { TINTA, type Forma } from './desenho'
import { ERA5, ISO_13788, ligacaoDe } from './fontes'
import { larguraHelvetica } from './letras'
import { decimal, type Relatorio } from './relatorio'
import type { Segmento } from './tramas'

export const ALTURA_BALANCO = 50
const AZUL = '#1d5fd1', SUAVE = '#4c585c', GRELHA = '#c3cbce', base = { layer: null, cor: TINTA }
const gramas = (kg: number) => { const g = kg * 1000; return decimal(g, Math.abs(g) >= 100 ? 0 : 1) }

/** Colunas com a água que há no fim de cada mês. Cabe em `l` × ALTURA_BALANCO a partir do canto superior esquerdo (0, 0). */
export function formasBalanco(meses: MesBalanco[], l: number, t: Textos): Forma[] {
  const v = t.relatorios.balanco, E = 13, D = l - 1, cima = -10, baixo = -ALTURA_BALANCO + 6, maior = Math.max(...meses.map((m) => m.acumulado)) * 1000
  const potencia = 10 ** Math.floor(Math.log10(maior)), passo = [0.2, 0.5, 1, 2, 5].map((k) => k * potencia).find((p) => maior / p <= 4) ?? potencia * 5, topo = Math.ceil(maior / passo - 1e-9) * passo, casas = Math.max(0, -Math.floor(Math.log10(passo) + 1e-9))
  const Y = (g: number) => baixo + (g / topo) * (cima - baixo), largo = (D - E) / 12
  const escrever = (x: number, y: number, texto: string, extra: { cor?: string; ancora?: 'inicio' | 'meio' } = {}): Forma => ({ ...base, cor: SUAVE, ancora: 'inicio', ...extra, t: 'texto', x, y, texto, tamanho: 2.6 })
  const marcas = Array.from({ length: Math.round(topo / passo) + 1 }, (_, i) => i * passo), numero = (g: number) => decimal(g, casas)
  const formas: Forma[] = [{ ...base, cor: GRELHA, t: 'tracos', espessura: 0.13, segmentos: marcas.map((g): Segmento => [E, Y(g), D, Y(g)]) }, ...marcas.map((g) => escrever(E - 1.5 - larguraHelvetica(numero(g), 2.6), Y(g) - 0.9, numero(g))), escrever(E, -3.2, v.eixo)]
  meses.forEach((m, i) => {
    const x = E + largo * (i + 0.5), g = m.acumulado * 1000, y = Y(g), w = largo * 0.3
    if (g > 0) formas.push({ ...base, cor: AZUL, t: 'area', poligono: [{ x: x - w, y: baixo }, { x: x + w, y: baixo }, { x: x + w, y }, { x: x - w, y }] })
    formas.push(escrever(x, baixo - 4.2, v.curtos[m.mes], { ancora: 'meio' }))
    if (g > 0) formas.push(escrever(x, y + 1, gramas(m.acumulado), { ancora: 'meio', cor: TINTA }))
  })
  return formas
}

export function relatorioBalanco(b: BalancoAnual, largura: number, t: Textos): Relatorio {
  const x = t.relatorios, v = x.balanco, { balanco: q, conta } = b, avisos: string[] = [], comAgua = !!q && q.estado !== 'livre'
  const nome = (i: number) => `${conta.camadas[i].material?.nome ?? x.condensacao.caixa} (${conta.primeira + i + 1})`
  if (b.motivo) avisos.push(v.motivos[b.motivo])
  if (q) {
    for (const m of q.molhados) avisos.push((m.camadas[0] === m.camadas[1] ? v.dentroDe : v.entre).replace('{a}', nome(m.camadas[0])).replace('{b}', nome(m.camadas[1])).replace('{g}', gramas(m.maximo)).replace('{mes}', v.meses[m.mesMaximo]) + (q.estado === 'acumula' ? ` ${v.fica.replace('{g}', gramas(m.resto))}` : ''))
    if (q.molhados.some((m) => m.maximo > ESCORRE)) avisos.push(v.escorre)
    if (q.estado === 'acumula') avisos.push(v.naoServe)
    if (comAgua && !conta.risco.length && conta.estado === 'feito') avisos.push(v.maisFrio)
    if (b.noMaximo) avisos.push(b.noMaximo.estado === 'acumula' ? v.maximoAcumula : v.maximoCondensa)
    if (conta.primeira) avisos.push(x.condensacao.caixaForte)
    else if (conta.camadas.some((c) => !c.material)) avisos.push(x.condensacao.caixaAviso)
  }
  return {
    titulo: v.titulo, resultado: !q ? v.porFazer : q.estado === 'livre' ? v.livre : q.estado === 'seca' ? v.seca.replace('{mes}', v.meses[q.secaEm!]) : v.acumula, nota: '', avisos,
    complemento: q && conta.clima ? v.condicoes.replace('{local}', conta.clima.nome).replace('{cobertura}', b.cobertura ? ` ${v.cobertura}` : '').replace('{classe}', String(CLASSES[conta.uso].classe)).replace('{fonte}', ERA5) : undefined,
    ...(comAgua ? { diagrama: { formas: formasBalanco(q!.meses, largura, t), altura: ALTURA_BALANCO } } : {}),
    formula: v.formulas, fonteFormula: { texto: ISO_13788, ligacao: ligacaoDe(ISO_13788)! },
    dados: v.dados, colunaNome: v.mes, colunas: [[v.fora, '°C'], [v.dentro, '°C'], [v.humidade, '%'], [v.variacao, 'g/m²'], [v.acumulado, 'g/m²']],
    linhas: (q?.meses ?? []).map((m) => ({ numero: null, nome: v.meses[m.mes], fonte: '', ligacao: null, falta: m.variacao > 0, preencher: null, valores: [decimal(m.fora, 1), decimal(m.dentro, 1), decimal((m.pressaoDentro / saturacao(m.dentro)) * 100, 0), gramas(m.variacao), gramas(m.acumulado)] })),
    total: v.fim, totais: ['', '', '', '', q ? gramas(q.meses[11].acumulado) : ''], exclusoes: v.exclusoes, outrasFontes: [ERA5],
  }
}
