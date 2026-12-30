// Térmica de um elemento pela linha de cálculo: camadas atravessadas, resistências e U-value (EN ISO 6946, método simplificado).
import { objetosVisiveis } from './legenda'
import { material, type Material, type Propriedade } from './materiais'
import { pecaEm, pecasDe } from './pecas'
import { dentro as contem } from './tramas'
import { MANUAL, MANUAL_VENTILADA, REVISAO } from './fontes'
import type { Documento, LinhaCalculo, Ponto, Ventilacao } from './tipos'

/** Resistências superficiais, em m²·K/W: Manual SCE, tabela 23, p. 50. */
export const RSI = { horizontal: 0.13, ascendente: 0.1, descendente: 0.17 } as const
export const RSE = 0.04
export type Fluxo = keyof typeof RSI

/** Troço de um só material; null é um espaço vazio entre camadas. */
export interface Troco { materialId: string | null; espessura: number }
export interface Travessia { trocos: Troco[]
  /** Faces de fora e de dentro do elemento. */
  de: Ponto; ate: Ponto }

const FOLGA = 0.01
/** Uma película até esta espessura, desenhada por cima de uma peça, não lhe tira espessura. Em mm. */
const PELICULA = 0.5
/** Parte da linha dentro de uma só peça. `de` e `ate` são posições ao longo da linha. */
export interface Parte { de: number; ate: number; chave: string | null; materialId: string | null }
export interface Partes { partes: Parte[]; deitada: boolean; sentido: number; em(v: number): Ponto }
/** Segue a linha de `a` para `b` e prolonga-a até às duas faces do elemento. Null se não tocar em nenhum material. */
export function partesDe(doc: Documento, { a, b }: Pick<LinhaCalculo, 'a' | 'b'>): Partes | null {
  const objetos = objetosVisiveis(doc), deitada = a.y === b.y
  // Um nada ao lado, para nunca correr em cima da junta entre duas peças
  const fixo = (deitada ? a.y : a.x) + 0.001, sentido = Math.sign(deitada ? b.x - a.x : b.y - a.y) || 1
  const em = (v: number): Ponto => (deitada ? { x: v, y: fixo } : { x: fixo, y: v })
  const cortes = objetos.flatMap(pecasDe).flatMap(({ poligono }) => poligono.flatMap((p, i) => {
    const q = poligono[(i + 1) % poligono.length], [p1, p2, q1, q2] = deitada ? [p.x, p.y, q.x, q.y] : [p.y, p.x, q.y, q.x]
    return p2 > fixo !== q2 > fixo ? [p1 + ((q1 - p1) * (fixo - p2)) / (q2 - p2)] : []
  })).sort((m, n) => (m - n) * sentido)
  const partes: Parte[] = []
  for (let i = 0, de = cortes[0]; i < cortes.length; i++) {
    const ate = cortes[i]
    if (Math.abs(ate - de) < FOLGA) continue
    const p = pecaEm(objetos, em((de + ate) / 2)), u = partes[partes.length - 1]
    // Uma aresta escondida atrás da mesma peça não divide a camada
    if (u && u.chave === (p?.chave ?? null)) u.ate = ate
    else partes.push({ de, ate, chave: p?.chave ?? null, materialId: p?.materialId ?? null })
    de = ate
  }
  // Fica o que a linha toca, mais o que lhe está encostado
  const [m, n] = deitada ? [a.x, b.x] : [a.y, b.y], toca = (p: (typeof partes)[number]) => p.chave !== null && (p.ate - m) * sentido > FOLGA && (n - p.de) * sentido > FOLGA
  let i = partes.findIndex(toca), j = partes.map(toca).lastIndexOf(true)
  if (i < 0) return null
  while (partes[i - 1]?.chave) i--
  while (partes[j + 1]?.chave) j++
  return { partes: partes.slice(i, j + 1), deitada, sentido, em }
}

export function atravessar(doc: Documento, linha: Pick<LinhaCalculo, 'a' | 'b'>): Travessia | null {
  const r = partesDe(doc, linha)
  if (!r) return null
  const { partes: dentro, deitada, em } = r, { a } = linha, medidas = dentro.map((p) => Math.abs(p.ate - p.de))
  const pecas = dentro.some((_, i) => medidas[i] <= PELICULA) ? objetosVisiveis(doc).flatMap(pecasDe) : []
  dentro.forEach((p, i) => {
    if (medidas[i] > PELICULA || !p.chave) return
    const meio = em((p.de + p.ate) / 2), j = [i + 1, i - 1].find((k) => dentro[k]?.chave && dentro[k].chave !== p.chave && pecas.some((q) => q.chave === dentro[k].chave && contem(q.poligono, meio)))
    if (j !== undefined) medidas[j] += Math.abs(p.ate - p.de)
  })
  const face = (v: number): Ponto => (deitada ? { x: v, y: a.y } : { x: a.x, y: v })
  return { trocos: dentro.map((p, i) => ({ materialId: p.materialId, espessura: Math.round(medidas[i] * 1e3) / 1e3 })), de: face(dentro[0].de), ate: face(dentro[dentro.length - 1].ate) }
}

/** Resistência de uma caixa de ar não ventilada, em mm e m²·K/W: Manual SCE, tabela 24, p. 50. Entre duas linhas da tabela interpola-se. */
const CAIXA: Record<Fluxo, [espessura: number, valor: number][]> = {
  horizontal: [[5, 0.11], [7, 0.13], [10, 0.15], [15, 0.17], [25, 0.18], [300, 0.18]],
  ascendente: [[5, 0.11], [7, 0.13], [10, 0.15], [15, 0.16], [300, 0.16]],
  descendente: [[5, 0.11], [7, 0.13], [10, 0.15], [15, 0.17], [25, 0.19], [50, 0.21], [100, 0.22], [300, 0.23]],
}
/** Null acima de 300 mm, que a tabela não cobre. */
export function resistenciaCaixa(espessura: number, fluxo: Fluxo): number | null {
  const l = CAIXA[fluxo], i = l.findIndex(([e]) => espessura <= e)
  if (espessura < 5) return 0
  if (i < 0) return null
  const [e2, r2] = l[i], [e1, r1] = l[i - 1] ?? l[i]
  return e2 === e1 ? r2 : r1 + ((r2 - r1) * (espessura - e1)) / (e2 - e1)
}

export type Falta = 'vazio' | 'semValor' | 'outraEspessura'
export interface CamadaTermica {
  material: Material | null; espessura: number
  /** m²·K/W; sem valor não entra na conta. */
  R: number | null
  /** De onde vem `R`: da condutibilidade ou de um valor para a espessura inteira. */
  condutibilidade?: number; fonte?: Propriedade; falta?: Falta
  /** Fica na caixa de ar muito ventilada ou para fora dela: não conta e `R` é null. */
  fora?: true
}
export interface Termica {
  camadas: CamadaTermica[]; fluxo: Fluxo; entreEspacos: boolean; rsi: number; rse: number
  /** Soma das camadas com valor, e com as superfícies. */
  soma: number; total: number
  /** W/(m²·K). Null se nenhuma camada tiver valor ou se o elemento tocar no terreno. */
  U: number | null
  terreno: boolean; faltam: CamadaTermica[]; travessia: Travessia
  /** Null se não houver caixa de ar que possa ventilar para o exterior. */
  caixa: { ventilacao: Ventilacao | null } | null
  /** Índice da primeira camada que conta. */
  primeira: number
}
/** Com pouca ventilação, a caixa vale isto se o que está para fora dela resistir mais; senão vale metade da tabela 24. Em m²·K/W. */
const POUCO_VENTILADA = 0.15

export function resistencia(m: Material, espessura: number): Omit<CamadaTermica, 'material' | 'espessura'> {
  // O valor da peça inteira é medido com os furos: vale mais do que a condutibilidade
  const inteira = m.resistencias?.find((r) => Math.abs(r.espessura - espessura) < 0.5), l = m.propriedades.condutibilidade
  if (inteira) return { R: inteira.valor, fonte: inteira }
  if (l) return { R: espessura / 1000 / l.valor, condutibilidade: l.valor, fonte: l }
  return { R: null, falta: m.resistencias?.length ? 'outraEspessura' : 'semValor' }
}

/** Do lado de fora em cima, o calor sobe; do lado de fora em baixo, desce (estação de aquecimento). */
export const fluxoDe = ({ a, b }: Pick<LinhaCalculo, 'a' | 'b'>): Fluxo => (a.y === b.y ? 'horizontal' : a.y > b.y ? 'ascendente' : 'descendente')
/** O que toca no solo calcula-se por outra norma, a EN ISO 13370. */
const TERRENO = new Set(['terreno', 'aterro'])

export function calcularTermica(doc: Documento, linha: LinhaCalculo): Termica | null {
  const travessia = atravessar(doc, linha)
  if (!travessia) return null
  const fluxo = fluxoDe(linha)
  const camadas = travessia.trocos.map(({ materialId, espessura }): CamadaTermica => {
    if (materialId === null) {
      const R = resistenciaCaixa(espessura, fluxo)
      return R === null ? { material: null, espessura, R, falta: 'vazio' } : { material: null, espessura, R, fonte: { valor: R, fonte: MANUAL, revisao: REVISAO } }
    }
    const m = material(materialId, doc.materiais)
    return { material: m, espessura, ...resistencia(m, espessura) }
  })
  const entreEspacos = !!linha.entreEspacos, rsi = RSI[fluxo], vazio = entreEspacos ? -1 : camadas.findIndex((c) => !c.material), ventilacao = (vazio >= 0 && linha.ventilacao) || null
  const primeira = ventilacao === 'forte' ? vazio + 1 : 0, rse = entreEspacos || primeira ? rsi : RSE
  for (let i = 0; i < primeira; i++) camadas[i] = { material: camadas[i].material, espessura: camadas[i].espessura, R: null, fora: true }
  if (ventilacao === 'fraca' && camadas[vazio].R !== null) { const c = camadas[vazio], antes = camadas.slice(0, vazio).reduce((s, k) => s + (k.R ?? 0), 0), R = antes > POUCO_VENTILADA ? POUCO_VENTILADA : c.R! / 2; camadas[vazio] = { ...c, R, fonte: { valor: R, fonte: MANUAL_VENTILADA, revisao: REVISAO } } }
  const soma = camadas.reduce((s, c) => s + (c.R ?? 0), 0), total = rsi + soma + rse, terreno = travessia.trocos.some((x) => TERRENO.has(x.materialId ?? ''))
  return { camadas, fluxo, entreEspacos, rsi, rse, soma, total, U: terreno || !soma ? null : 1 / total, terreno, faltam: camadas.filter((c) => c.R === null && !c.fora), travessia, caixa: vazio < 0 ? null : { ventilacao }, primeira }
}
