// Põe a estimativa do som dos passos em palavras: as parcelas para o ecrã e a folha do PDF.
import { decimaisDe } from '../textos/idioma'
import type { Textos } from '../textos/pt'
import { EN12354_K, EN12354_LAJE, ligacaoDe } from './fontes'
import { formatarMm, formatarValor } from './numeros'
import { estadoPassos, MASSA, type ContaPassos } from './passos'
import { decimal, type LinhaRelatorio, type Relatorio } from './relatorio'

export interface ParcelaPassos { nome: string; conta: string; fonte: string; dB: string }
const comSinal = (v: number, casas = 0) => (Number(v.toFixed(casas)) === 0 ? '0' : `${v < 0 ? '-' : '+'} ${decimal(Math.abs(v), casas)}`)

export function parcelasPassos(r: ContaPassos, t: Textos): ParcelaPassos[] {
  if (r.L === null) return []
  const p = t.relatorios.passos, x = p.parcelas, quarto = { nome: x.quarto, conta: `10 × log (${decimaisDe('0,032')} × ${formatarValor(r.volume)} m³)`, fonte: x.quartoFonte, dB: comSinal(-r.correcao, 1) }
  if (r.ensaio) return [{ nome: x.ensaio, conta: x.ensaioConta, fonte: r.ensaio.fonte, dB: decimal(r.ensaio.valor, 1) }, quarto]
  const e = r.elastica, nome = e && `${e.material?.nome ?? t.relatorios.vazio}, ${formatarMm(e.espessura)} mm`
  const somas = r.parcelas.map((k) => `${k.material.nome} ${decimal(k.massa, 0)}`), m = Math.min(r.massa, MASSA.max)
  return [
    { nome: x.laje, conta: `${somas.join(' + ')}${somas.length > 1 ? ` = ${decimal(r.massa, 0)}` : ''} kg/m². 169 - 35 × log ${decimal(m, 0)}${r.massa > MASSA.max ? ` (${x.maxima})` : ''}`, fonte: EN12354_LAJE, dB: decimal(r.base, 1) },
    { nome: x.paredes, conta: `${x.lajeAte} ${r.linhaK} kg/m², ${x.paredesDesde} ${r.colunaK} kg/m²`, fonte: EN12354_K, dB: comSinal(r.K) },
    { nome: x.flutuante, conta: e ? `${nome}${r.tabelada ? `, ${x.sob} ${formatarMm(r.betonilha)} mm ${x.deBetonilha}${r.tabelada.espessura < e.espessura - 0.01 ? `. ${x.contaComo} ${formatarMm(r.tabelada.espessura)} mm` : ''}` : ''}` : r.betonilha ? x.ligada : x.nenhuma, fonte: r.fonteDelta, dB: comSinal(-r.delta!) },
    quarto,
  ]
}

export function relatorioPassos(r: ContaPassos, t: Textos): Relatorio {
  const p = t.relatorios.passos, L = r.L, avisos: string[] = [], e = r.elastica
  if (r.estado !== 'feito') avisos.push(r.estado === 'semDelta' ? (r.composta ? p.composta : p.semDelta.replace('{c}', `${e!.material?.nome ?? t.relatorios.vazio} (${formatarMm(e!.espessura)} mm)`)) : p[r.estado])
  else if (r.ensaio) avisos.push(p.soEnsaio)
  else {
    const s = estadoPassos(L!, r.limite)
    avisos.push(!e ? (s === 'cumpre' ? p.semCamadaChega : r.betonilha ? p.ligada : p.semBetonilha) : p.conselhos[s])
    if (r.poucaLaje) avisos.push(p.poucaLaje)
  }
  const linhas = parcelasPassos(r, t).map((c): LinhaRelatorio => ({ numero: null, nome: c.nome, fonte: [c.conta, c.fonte].filter(Boolean).join('. '), ligacao: ligacaoDe(c.fonte), valores: [c.dB], falta: false, preencher: null }))
  return {
    titulo: p.titulo, resultado: L === null ? p.semL : `L’nT,w ≈ ${decimal(L, 0)} dB`, nota: L === null ? '' : `${p.estados[estadoPassos(L, r.limite)]}: ${r.limite} dB`,
    ...(L === null ? {} : { complemento: p.baixo }), avisos,
    formula: r.ensaio || r.estado === 'outra' ? [decimaisDe('L’nT,w = Ln,w - 10 × log (0,032 × V)')] : [decimaisDe('L’nT,w = 169 - 35 × log m + K - ΔLw - 10 × log (0,032 × V)')],
    dados: p.como, colunaNome: p.parcela, colunas: [[p.valor, 'dB']], linhas, total: p.total, totais: [L === null ? '' : decimal(L, 1)], exclusoes: p.exclusoes,
  }
}
