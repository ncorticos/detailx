// Contas feitas à mão, fora da app, para comparar com o que ela calcula. Servem os testes e a página «Contas conferidas».
// Os números escrevem-se aqui de propósito, em vez de se lerem dos materiais: se um valor ou uma fórmula da app mudar, a comparação falha.
import { decimaisDe, EN } from '../textos/idioma'
import type { Textos } from '../textos/pt'
import { calcularCarbono } from './carbono'
import { documentoVazio } from './exemplo'
import { modelos } from './modelos'
import { laje, parede } from './modelos/pecasModelo'
import { decimal, type Relatorio } from './relatorio'
import { relatorioCarbono } from './relatorioCarbono'
import { relatorioSom } from './relatorioSom'
import { relatorioTermico } from './relatorioTermico'
import { calcularSom } from './som'
import { calcularTermica } from './termica'
import type { Documento, LinhaCalculo } from './tipos'

export type Parcela = { material: string; espessura: number } | { superficie: 'exterior' | 'interior' }
export interface LinhaConta { de: Parcela; /** Vazia quando o valor vem direto da fonte. */ conta: string; valor: number }
export type Tipo = 'termica' | 'carbono' | 'som'
export interface Caso {
  id: 'paredeU' | 'paredeCarbono' | 'paredeSom' | 'coberturaU' | 'coberturaCarbono' | 'coberturaSom' | 'guiaParede' | 'guiaPavimento'
  tipo: Tipo; linhas: LinhaConta[]; casas: number; total: number
  /** Última conta, a partir do total. Sem ela, o resultado é o total. */
  final?: string; resultado: string
  /** Materiais atravessados que a fonte não traz, e por isso ficam fora da conta. */
  semValor: string[]
  doc(t: Textos): Documento
}

const m = (material: string, espessura: number, conta: string, valor: number): LinhaConta => ({ de: { material, espessura }, conta, valor })
const s = (superficie: 'exterior' | 'interior', valor: number): LinhaConta => ({ de: { superficie }, conta: '', valor })
const doModelo = (id: string, medidas: Record<string, number>) => (t: Textos) => modelos.find((x) => x.id === id)!.criar(medidas, t)
const comLinha = (objeto: Documento['objetos'][number], a: LinhaCalculo['a'], b: LinhaCalculo['b']) => (): Documento => ({ ...documentoVazio(''), objetos: [objeto], linhas: [{ id: 'l', a, b }] })
const aParede = doModelo('parede', { isolamento: 80, alvenaria: 150 }), aCobertura = doModelo('cobertura', { isolamentoCobertura: 100, laje: 200, betonilha: 60 })

export const casos: Caso[] = [
  { id: 'paredeU', tipo: 'termica', doc: aParede, casas: 3, total: 2.354, final: '1 / 2.354', resultado: decimaisDe('U = 0,42 W/(m²·K)'), semValor: [], linhas: [
    s('exterior', 0.04), m('reboco-armado', 8, '0.008 / 1.8', 0.004), m('cortica', 80, '0.080 / 0.045', 1.778), m('tijolo', 150, '', 0.39), m('reboco', 15, '0.015 / 1.3', 0.012), s('interior', 0.13)] },
  { id: 'paredeCarbono', tipo: 'carbono', doc: aParede, casas: 2, total: 25.51, resultado: decimaisDe('25,5 kg CO₂e/m²'), semValor: ['reboco-armado'], linhas: [
    m('cortica', 80, '0.080 * 40.98', 3.28), m('tijolo', 150, '0.150 * 112.8', 16.92), m('reboco', 15, '0.015 * 354.4', 5.32)] },
  { id: 'paredeSom', tipo: 'som', doc: aParede, casas: 2, total: 113.25, final: '16.6 * log(113.25) + 5', resultado: 'RA ≈ 39 dBA', semValor: [], linhas: [
    m('tijolo', 150, '0.150 * 575', 86.25), m('reboco', 15, '0.015 * 1800', 27)] },
  { id: 'coberturaU', tipo: 'termica', doc: aCobertura, casas: 3, total: 3.056, final: '1 / 3.056', resultado: decimaisDe('U = 0,33 W/(m²·K)'), semValor: [], linhas: [
    s('exterior', 0.04), m('brita', 50, '0.050 / 2', 0.025), m('geotextil', 3, '0.003 / 0.22', 0.014), m('xps', 100, '0.100 / 0.037', 2.703), m('membrana-betuminosa', 4, '0.004 / 0.23', 0.017), m('betonilha', 60, '0.060 / 1.3', 0.046), m('betao-armado', 200, '0.200 / 2', 0.1), m('reboco', 15, '0.015 / 1.3', 0.012), s('interior', 0.1)] },
  { id: 'coberturaCarbono', tipo: 'carbono', doc: aCobertura, casas: 2, total: 91.59, resultado: decimaisDe('91,6 kg CO₂e/m²'), semValor: [], linhas: [
    m('brita', 50, '0.050 * 1400 * 0.008247', 0.58), m('geotextil', 3, '', 1.32), m('xps', 100, '0.100 * 101.6', 10.16), m('membrana-betuminosa', 4, '', 3.3), m('betonilha', 60, '0.060 * 2400 * 0.1844', 26.55), m('betao-armado', 200, '0.200 * 221.8', 44.36), m('reboco', 15, '0.015 * 354.4', 5.32)] },
  { id: 'coberturaSom', tipo: 'som', doc: aCobertura, casas: 0, total: 631, final: '36.5 * log(631) - 38.5', resultado: 'RA ≈ 64 dBA', semValor: [], linhas: [
    m('betonilha', 60, '0.060 * 2400', 144), m('betao-armado', 200, '0.200 * 2300', 460), m('reboco', 15, '0.015 * 1800', 27)] },
  { id: 'guiaParede', tipo: 'termica', doc: comLinha(parede('P', 0, 0, 500, [['reboco-armado', 10], ['cortica', 100], ['bloco-leve', 200], ['ceramico', 9]]), { x: -20, y: 100 }, { x: 400, y: 100 }), casas: 3, total: 2.725, resultado: decimaisDe('ΣR = 2,72 m²·K/W'), semValor: [], linhas: [
    m('reboco-armado', 10, '0.010 / 1.8', 0.006), m('cortica', 100, '0.100 / 0.045', 2.222), m('bloco-leve', 200, '', 0.49), m('ceramico', 9, '0.009 / 1.3', 0.007)] },
  { id: 'guiaPavimento', tipo: 'termica', doc: comLinha(laje('L', 0, 500, 0, [['ceramico', 13], ['betonilha', 40], ['xps', 40], ['betao-armado', 200]]), { x: 100, y: -400 }, { x: 100, y: 50 }), casas: 3, total: 1.222, resultado: decimaisDe('ΣR = 1,22 m²·K/W'), semValor: [], linhas: [
    m('betao-armado', 200, '0.200 / 2', 0.1), m('xps', 40, '0.040 / 0.037', 1.081), m('betonilha', 40, '0.040 / 1.3', 0.031), m('ceramico', 13, '0.013 / 1.3', 0.01)] },
]

export interface NaApp { resultado: string; relatorio: Relatorio; semValor: string[]; /** Valor de cada camada que entra na conta. */ valores: { material: string; espessura: number; valor: number }[]; total: number }
/** O mesmo caso, calculado pelas funções que a app usa nos relatórios. */
export function naApp(caso: Caso, t: Textos, ano: number): NaApp {
  const doc = caso.doc(t), linha = doc.linhas![0]
  const camadas = <C extends { material: { id: string } | null; espessura: number }>(l: C[], valor: (c: C) => number | null) => l.flatMap((c) => { const v = valor(c); return c.material && v !== null ? [{ material: c.material.id, espessura: c.espessura, valor: v }] : [] })
  const faltam = (l: { material: { id: string } | null }[]) => l.map((c) => c.material?.id ?? '')
  if (caso.tipo === 'termica') {
    const r = calcularTermica(doc, linha)!, relatorio = relatorioTermico(r, t), soSoma = !caso.final
    return { resultado: soSoma ? `ΣR = ${decimal(r.soma, 2)} m²·K/W` : relatorio.resultado, relatorio, semValor: faltam(r.faltam), valores: camadas(r.camadas, (c) => c.R), total: soSoma ? r.soma : r.total }
  }
  if (caso.tipo === 'carbono') {
    const r = calcularCarbono(doc, linha)!, relatorio = relatorioCarbono(r, t, ano)
    return { resultado: relatorio.resultado, relatorio, semValor: faltam(r.faltam), valores: camadas(r.camadas, (c) => c.fossil), total: r.fossil! }
  }
  const r = calcularSom(doc, linha)!, relatorio = relatorioSom(r, t)
  return { resultado: relatorio.resultado, relatorio, semValor: faltam(r.faltam), valores: camadas(r.camadas, (c) => c.massa), total: r.massa! }
}

/** «0.080 / 0.045» como se escreve na língua da página. */
export const escreverConta = (c: string) => (EN ? c : c.replace(/\./g, ',')).replace(/\//g, '÷').replace(/\*/g, '×').replace(/ - /g, ' − ')
