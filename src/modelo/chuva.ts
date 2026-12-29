// Chuva numa cobertura invertida: a água que passa pelas juntas do isolamento corre sobre a impermeabilização e leva calor. Correção do U pela EN ISO 6946, anexo F.4.
import { CLIMAS } from './clima'
import { nutsDe } from './concelhos'
import { BBA_CHUVA, ERA5_CHUVA, F4 } from './fontes'
import { simplificar, type Material } from './materiais'
import { mudarEspessura, type MudancaEspessura } from './modelos/remodelar'
import { atravessar, type CamadaTermica, type Termica } from './termica'
import type { Documento, Juntas, LinhaCalculo } from './tipos'
import type { Textos } from '../textos/pt'

/** Chuva média de outubro a maio, em mm/dia: ERA5 (Copernicus, CC BY 4.0), valores horários de 2015 a 2024 lidos na API de open-meteo.com em 2026-12-29. */
export const CHUVAS: Record<string, number> = {
  aveiro: 3.57, beja: 1.44, braga: 5.43, braganca: 2.97, 'castelo-branco': 1.9, coimbra: 3.12, evora: 1.81, faro: 1.4, funchal: 1.48, guarda: 2.36,
  leiria: 2.57, lisboa: 1.77, 'ponta-delgada': 3.04, portalegre: 2.05, porto: 4.41, santarem: 1.97, setubal: 1.69, 'viana-do-castelo': 6.06, 'vila-real': 3.31, viseu: 4.29,
}
/** mm/dia. O valor por defeito da norma serve também de mínimo: o ERA5 dá menos chuva do que o IPMA em Lisboa e em Faro. */
export const CHUVA_MIN = 3
/** mm/dia que se podem escrever à mão. */
export const CHUVA_LIMITES = { min: 0.1, max: 20 }
/** f·x, em W·dia/(m²·K·mm): parte da água que chega à impermeabilização vezes o calor que leva (x = 0,04). */
export const FX: Record<Exclude<Juntas, 'ensaio'>, { valor: number; fonte: string }> = { topo: { valor: 0.04, fonte: F4 }, meia: { valor: 0.03, fonte: BBA_CHUVA }, fechada: { valor: 0.02, fonte: BBA_CHUVA } }
/** Um ensaio nunca dá mais do que o pior caso, e o BBA não aceita menos de 2,5% da água. */
export const FX_LIMITES = { min: 0.001, max: 0.04 }

export interface Precipitacao { valor: number; de: 'escrita' | 'cidade' | 'defeito'; /** Cidade dos dados. */ cidade: string | null; fonte: string }
export interface Chuva {
  /** «outroIsolante»: a norma só dá a correção para XPS. «semEnsaio»: falta o valor do ensaio ou a sua fonte. */
  estado: 'feito' | 'outroIsolante' | 'semEnsaio'
  isolante: Material; juntas: Juntas; p: Precipitacao; fx: number | null; fonteFx: string
  /** Resistência do XPS por cima da impermeabilização e do elemento todo, em m²·K/W. */
  R1: number; RT: number
  /** W/(m²·K). Null sem correção. */
  delta: number | null
  /** O U com que o elemento se compara: com a chuva, se houver correção. */
  U: number
  /** Índice da camada de XPS quando é só uma. */
  camada: number | null
}
const nome = (m: Material) => simplificar(m.nome)
/** Só o que não deixa passar água. */
const veda = (m: Material | null) => m?.arte === 'impermeabilizacao' && !/geotextil|filtro|drena|vapor/.test(nome(m))
/** Um telhado apara a chuva antes de ela chegar ao isolamento. */
const telhado = (m: Material | null) => !!m && (m.arte === 'serralharia' || /telha|chapa|fibrocimento/.test(nome(m)))
const eXps = (m: Material) => /\bxps\b|extrudido/.test(nome(m))
const isola = (c: CamadaTermica) => c.material?.arte === 'isolamentos' && c.R !== null

/** A cidade com dados que melhor serve ao concelho: ela própria, uma da mesma NUTS III ou, à falta delas, a do clima escolhido. */
export function precipitacaoDe(linha: LinhaCalculo, local: string): Precipitacao {
  const { valor, fonte } = linha.chuva?.precipitacao ?? {}, concelho = linha.legal?.concelho, nuts = concelho && nutsDe(concelho)
  const c = CLIMAS.find((k) => k.nome === concelho) ?? (nuts ? CLIMAS.find((k) => nutsDe(k.nome) === nuts) : undefined) ?? CLIMAS.find((k) => k.id === local), cidade = c?.nome ?? null, lida = c ? CHUVAS[c.id] : 0
  if (valor !== undefined) return { valor, de: 'escrita', cidade, fonte: fonte ?? '' }
  return lida > CHUVA_MIN ? { valor: lida, de: 'cidade', cidade, fonte: ERA5_CHUVA } : { valor: CHUVA_MIN, de: 'defeito', cidade, fonte: '' }
}

/** Null se não for uma cobertura com isolamento por cima da impermeabilização. */
export function calcularChuva(r: Termica, linha: LinhaCalculo, local: string): Chuva | null {
  if (r.U === null || r.fluxo !== 'ascendente' || r.entreEspacos || r.primeira) return null
  const i = r.camadas.findIndex((c) => veda(c.material)), cima = r.camadas.slice(0, Math.max(i, 0)), isolantes = cima.filter(isola)
  if (!isolantes.length || cima.some((c) => telhado(c.material))) return null
  const outro = isolantes.find((c) => !eXps(c.material!)), R1 = isolantes.reduce((s, c) => s + c.R!, 0), RT = r.total, ultimo = cima.lastIndexOf(isolantes[isolantes.length - 1])
  const fechada = cima.slice(0, ultimo).some((c) => c.material && (c.material.id === 'terra-vegetal' || /\bterra\b|betao/.test(nome(c.material)))), juntas = linha.chuva?.juntas ?? (fechada ? 'fechada' : 'topo'), e = linha.chuva?.ensaio
  const fx = juntas !== 'ensaio' ? FX[juntas].valor : e?.valor !== undefined && e.fonte ? e.valor : null, p = precipitacaoDe(linha, local), delta = outro || fx === null ? null : p.valor * fx * (R1 / RT) ** 2
  return { estado: outro ? 'outroIsolante' : fx === null ? 'semEnsaio' : 'feito', isolante: (outro ?? isolantes[0]).material!, juntas, p, fx, fonteFx: juntas === 'ensaio' ? e?.fonte ?? '' : FX[juntas].fonte, R1, RT, delta, U: r.U + (delta ?? 0), camada: !outro && isolantes.length === 1 && isolantes[0].condutibilidade !== undefined ? ultimo : null }
}

const ESPESSURAS = [80, 100, 120, 140, 160, 180, 200]
export interface OpcaoChuva { espessura: number; semChuva: number; comChuva: number | null; atual: boolean }
/** O U da mesma cobertura com outras espessuras de XPS. */
export function opcoesChuva(r: Termica, c: Chuva): OpcaoChuva[] {
  if (c.camada === null) return []
  const { espessura: agora, condutibilidade } = r.camadas[c.camada]
  return [...new Set([...ESPESSURAS, agora])].sort((a, b) => a - b).map((espessura) => {
    const R1 = espessura / 1000 / condutibilidade!, RT = c.RT - c.R1 + R1
    return { espessura, semChuva: 1 / RT, comChuva: c.fx === null ? null : 1 / RT + c.p.valor * c.fx * (R1 / RT) ** 2, atual: espessura === agora }
  })
}

/** Muda a espessura do XPS que a linha atravessa. Num modelo muda o detalhe todo; numa peça solta, o que está por cima dela sobe. */
export function usarEspessura(doc: Documento, linha: LinhaCalculo, de: number, espessura: number, t: Textos): Exclude<MudancaEspessura, { tipo: 'peca' }> | { tipo: 'peca'; doc: Documento } | { tipo: 'bloqueado' } | null {
  for (const o of doc.objetos) {
    if (o.tipo !== 'elemento' || o.direcao !== 'horizontal' || linha.a.x < o.x || linha.a.x > o.x + o.comprimento) continue
    const i = o.camadas.findIndex((c) => c.espessura === de && (c.materialId === 'xps' || doc.materiais.some((m) => m.id === c.materialId && eXps(m))))
    if (i < 0) continue
    if (doc.layers.find((l) => l.id === o.layerId)?.bloqueado) return { tipo: 'bloqueado' }
    const m = mudarEspessura(doc, o.id, i, espessura, t)
    if (m && m.tipo !== 'peca') return m
    const novo = { ...doc, objetos: doc.objetos.map((x) => (x === o ? { ...o, camadas: o.camadas.map((c, k) => (k === i ? { ...c, espessura } : c)) } : x)) }
    // Só serve se a linha passar mesmo por essa camada
    if (atravessar(novo, linha)?.trocos.some((q) => q.materialId === o.camadas[i].materialId && Math.abs(q.espessura - espessura) < 0.01)) return { tipo: 'peca', doc: novo }
  }
  return null
}
