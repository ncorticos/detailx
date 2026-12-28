// Balanço da água que condensa e seca dentro de um elemento ao longo de um ano, mês a mês. Método da EN ISO 13788:2012, secção 6.
import { CLIMAS } from './clima'
import { saturacao, VAPOR_INICIAL, type Condensacao } from './condensacao'
import type { Termica } from './termica'
import type { LinhaCalculo, Uso } from './tipos'

/** Permeabilidade do ar ao vapor, em kg/(m·s·Pa) (6.2). */
const AR = 2e-10
/** Resistência térmica máxima de cada parte em que se divide uma camada, em m²·K/W (6.4.1). */
const PARTE = 0.25
/** μ que a norma manda usar num material impermeável (6.4.1). */
const MU_IMPERMEAVEL = 100000
/** Sd de uma caixa de ar, em m, seja qual for a espessura (4.1). */
const SD_CAIXA = 0.01
/** Acima disto a água pode escorrer num material que não absorve, em kg/m² (6.5). */
export const ESCORRE = 0.2
/** Sem o clima de um ano em cada dez, tira-se isto à média, em °C (4.2.2). Numa cobertura tira-se outra vez, pelo frio do céu (4.2.3). */
export const DESCONTO = 2
/** Quantidade que se despreza quando há uma camada impermeável, em kg/m². */
const DESPREZAVEL = 0.001
const DIAS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

export interface Fatia { /** m²·K/W */ R: number; /** m */ sd: number }
export interface MesClima { /** 0 é janeiro. */ mes: number; /** °C, do lado de fora do elemento. */ fora: number; pressaoFora: number; dentro: number; pressaoDentro: number }
export interface MesBalanco extends MesClima { /** O que condensa (ou, se negativo, seca) no mês, em kg/m². */ variacao: number; /** O que há no fim do mês, em kg/m². */ acumulado: number; /** Por ponto do elemento. */ porPonto: number[] }
export interface PontoMolhado { /** Camadas dos dois lados. São iguais se a água estiver dentro de uma camada. */ camadas: [number, number]; maximo: number; mesMaximo: number; /** O que fica ao fim dos 12 meses. */ resto: number }
export interface Balanco {
  /** «livre» não condensa, «seca» perde a água toda dentro do ano, «acumula» não. */
  estado: 'livre' | 'seca' | 'acumula'
  /** A começar no primeiro mês com condensação. */
  meses: MesBalanco[]; molhados: PontoMolhado[]
  /** Mês em que a última água seca. */
  secaEm: number | null
}

type P = [z: number, pressao: number, ponto: number]
/** Linha mais tensa por baixo da saturação: toca-lhe no menor número de pontos possível. */
function envolver(pontos: P[]): P[] {
  const h: P[] = []
  for (const q of pontos) {
    while (h.length > 1) { const [a, b] = h.slice(-2); if ((b[1] - a[1]) * (q[0] - a[0]) < (q[1] - a[1]) * (b[0] - a[0])) break; h.pop() }
    h.push(q)
  }
  return h
}

/** Divide as camadas com muita resistência térmica. `camada` diz a que camada pertence cada parte. */
export function dividir(fatias: Fatia[]): (Fatia & { camada: number })[] {
  return fatias.flatMap((f, camada) => { const n = Math.max(1, Math.ceil(f.R / PARTE - 1e-9)); return Array.from({ length: n }, () => ({ R: f.R / n, sd: Math.max(f.sd, 1e-5) / n, camada })) })
}

/** Corre os meses pela ordem dada. As fatias vão de fora para dentro e já divididas. `inicial` é a água em cada ponto, em kg/m². */
export function percorrerMeses(fatias: Fatia[], meses: MesClima[], rse: number, rsi: number, inicial?: number[]): MesBalanco[] {
  const total = rse + rsi + fatias.reduce((s, f) => s + f.R, 0), z = [0], r = [rse], n = fatias.length
  fatias.forEach((f, i) => { z.push(z[i] + f.sd); r.push(r[i] + f.R) })
  const agua = inicial ? [...inicial] : z.map(() => 0), somar = () => agua.reduce((s, a) => s + a, 0)
  return meses.map((m) => {
    const sat = r.map((x) => saturacao(m.fora + ((m.dentro - m.fora) * x) / total)), antes = somar()
    // Nas faces a pressão é a do ar, sem passar da saturação
    const pressao = sat.map((s, i) => (i === 0 ? Math.min(m.pressaoFora, s) : i === n ? Math.min(m.pressaoDentro, s) : s))
    let falta = DIAS[m.mes] * 86400
    // Cada volta acaba no fim do mês ou quando um ponto seca, e então as pressões mudam
    for (let volta = 0; falta > 1 && volta < 500; volta++) {
      const fixos = [0, ...agua.flatMap((a, i) => (a > 0 && i > 0 && i < n ? [i] : [])), n], linha: P[] = []
      for (let k = 1; k < fixos.length; k++) { const troco = envolver(z.slice(fixos[k - 1], fixos[k] + 1).map((x, i): P => [x, pressao[fixos[k - 1] + i], fixos[k - 1] + i])); linha.push(...(k > 1 ? troco.slice(1) : troco)) }
      const taxas = linha.slice(1, -1).map(([x, p, ponto], i): [number, number] => { const a = linha[i], b = linha[i + 2]; return [ponto, AR * ((b[1] - p) / (b[0] - x) - (p - a[1]) / (x - a[0]))] })
      let dt = falta, seca = -1
      for (const [ponto, g] of taxas) if (g < 0 && agua[ponto] > 0 && agua[ponto] / -g < dt) { dt = agua[ponto] / -g; seca = ponto }
      for (const [ponto, g] of taxas) agua[ponto] = Math.max(0, agua[ponto] + g * dt)
      if (seca >= 0) agua[seca] = 0
      falta -= dt
    }
    const acumulado = somar()
    return { ...m, variacao: acumulado - antes, acumulado, porPonto: [...agua] }
  })
}

/** `meses` vai de janeiro a dezembro. */
export function balancoDoAno(fatias: Fatia[], meses: MesClima[], rse: number, rsi: number, desprezar = 1e-7): Balanco {
  const partes = dividir(fatias), correr = (inicio: number) => percorrerMeses(partes, meses.map((_, i) => meses[(inicio + i) % 12]), rse, rsi)
  // Cada mês sozinho, a partir do elemento seco
  const condensa = meses.map((m) => percorrerMeses(partes, [m], rse, rsi)[0].acumulado > 1e-9)
  // Começa depois da maior série de meses sem condensação; se condensar em todos, em janeiro
  const secosAntes = (i: number) => { let k = 0; while (k < 12 && !condensa[(i + 11 - k) % 12]) k++; return k }
  const inicio = condensa.reduce((melhor, c, i) => (c && secosAntes(i) > (melhor < 0 ? -1 : secosAntes(melhor)) ? i : melhor), -1)
  const feitos = correr(Math.max(inicio, 0)), ultimo = feitos[11]
  if (Math.max(...feitos.map((m) => m.acumulado)) <= desprezar) return { estado: 'livre', meses: feitos.map((m) => ({ ...m, variacao: 0, acumulado: 0, porPonto: m.porPonto.map(() => 0) })), molhados: [], secaEm: null }
  // Os pontos de uma mesma camada contam juntos
  const locais = new Map<string, { camadas: [number, number]; pontos: number[] }>()
  for (let i = 1; i < partes.length; i++) { const camadas: [number, number] = [partes[i - 1].camada, partes[i].camada], k = camadas.join(); locais.set(k, { camadas, pontos: [...(locais.get(k)?.pontos ?? []), i] }) }
  const molhados = [...locais.values()].flatMap(({ camadas, pontos }): PontoMolhado[] => {
    const ha = (m: MesBalanco) => pontos.reduce((s, i) => s + m.porPonto[i], 0), q = feitos.reduce((x, y) => (ha(y) > ha(x) ? y : x))
    return ha(q) > desprezar ? [{ camadas, maximo: ha(q), mesMaximo: q.mes, resto: ha(ultimo) }] : []
  })
  if (ultimo.acumulado > desprezar) return { estado: 'acumula', meses: feitos, molhados, secaEm: null }
  const comAgua = feitos.map((m) => m.acumulado > desprezar).lastIndexOf(true)
  return { estado: 'seca', meses: feitos, molhados, secaEm: feitos[Math.min(comAgua + 1, 11)].mes }
}

/** Temperatura interior a partir da média exterior (figura A.1): 20 °C, a subir até 25 °C no verão. */
export const temperaturaDentro = (fora: number) => 20 + Math.max(0, Math.min(5, (fora - 10) / 2))
/** Classe de humidade interior de cada uso e o excesso de pressão de vapor com 0 °C ou menos e com 20 °C ou mais, em Pa (figura A.2, limite de cima). */
export const CLASSES: Record<Uso, { classe: number; frio: number; quente: number }> = { 55: { classe: 3, frio: 810, quente: 100 }, 62: { classe: 4, frio: 1080, quente: 100 }, 70: { classe: 5, frio: 1360, quente: 200 } }
export function excesso(uso: Uso, fora: number): number { const { frio, quente } = CLASSES[uso]; return frio + (quente - frio) * Math.max(0, Math.min(1, fora / 20)) }

/** Os 12 meses de um local. Null sem os dados do ano inteiro. */
export function mesesDe(local: string, uso: Uso, cobertura: boolean): MesClima[] | null {
  const c = CLIMAS.find((k) => k.id === local)
  return c ? c.temperaturas.map((media, mes) => {
    const ar = media - DESCONTO, pressaoFora = (c.humidades[mes] / 100) * saturacao(ar), dentro = temperaturaDentro(ar)
    return { mes, fora: cobertura ? ar - DESCONTO : ar, pressaoFora, dentro, pressaoDentro: Math.min(pressaoFora + excesso(uso, ar), saturacao(dentro)) }
  }) : null
}

export interface BalancoAnual {
  /** Null se faltarem valores ou se o método não se aplicar. */
  balanco: Balanco | null
  motivo: 'terreno' | 'entreEspacos' | 'faltam' | 'semAno' | null
  /** Com o μ mais alto das fontes que dão um intervalo, se o resultado for pior. */
  noMaximo: Balanco | null
  cobertura: boolean; impermeavel: boolean; conta: Condensacao
}
const ORDEM = { livre: 0, seca: 1, acumula: 2 }

export function calcularBalancoAnual(t: Termica, linha: Pick<LinhaCalculo, 'vapor'>, conta: Condensacao): BalancoAnual {
  const v = linha.vapor ?? VAPOR_INICIAL, cobertura = t.fluxo === 'ascendente', meses = mesesDe(v.local, v.uso, cobertura), { camadas } = conta, impermeavel = camadas.some((c) => c.mu === Infinity)
  const motivo = t.terreno ? 'terreno' : t.entreEspacos ? 'entreEspacos' : camadas.some((c) => c.R === null || c.mu === null) ? 'faltam' : !meses ? 'semAno' : null
  const r: BalancoAnual = { balanco: null, motivo, noMaximo: null, cobertura, impermeavel, conta }
  if (motivo || !meses) return r
  const fazer = (maximo: boolean) => balancoDoAno(camadas.map((c) => ({ R: c.R!, sd: c.material ? (c.espessura / 1000) * Math.min((maximo && c.difusao?.ate) || c.mu!, MU_IMPERMEAVEL) : SD_CAIXA })), meses, t.rse, t.rsi, impermeavel ? DESPREZAVEL : undefined)
  const balanco = fazer(false), outro = camadas.some((c) => c.difusao?.ate) ? fazer(true) : balanco
  return { ...r, balanco, noMaximo: ORDEM[outro.estado] > ORDEM[balanco.estado] ? outro : null }
}
