// Condensações num elemento em janeiro, pelo diagrama de Glaser. Método do DA DB-HE/2 do Código Técnico espanhol, baseado na EN ISO 13788.
import { CLIMAS } from './clima'
import { ERA5 } from './fontes'
import type { Difusao, Material } from './materiais'
import type { CamadaTermica, Termica } from './termica'
import type { LinhaCalculo, Uso, Vapor } from './tipos'

export const INTERIOR = 20
/** Material da barreira de vapor da biblioteca e a espessura com que se põe no desenho, em mm. */
export const BARREIRA = 'barreira-vapor'
export const ESPESSURA_BARREIRA = 0.2
/** Local e uso de partida, enquanto não se escolhe outro. */
export const VAPOR_INICIAL: Vapor = { local: 'lisboa', uso: 55 }

/** Pressão de saturação do vapor de água, em Pa (DA DB-HE/2, p. 3). */
export const saturacao = (t: number) => 610.5 * Math.exp(t >= 0 ? (17.269 * t) / (237.3 + t) : (21.875 * t) / (265.5 + t))

export interface CamadaVapor extends CamadaTermica { /** Null se faltar. */ mu: number | null; /** Espessura de ar equivalente, em m. */ sd: number | null; difusao?: Difusao }
export interface PontoGlaser { /** Espessura percorrida, em mm. */ x: number; /** Sd percorrido, em m. */ z: number; temperatura: number; /** Pa */ pressao: number; saturacao: number; /** Índice da camada. */ camada: number }
export interface ClimaJaneiro { nome: string; altitude?: number; temperatura: number; humidade: number; fonte: string }
export type EstadoVapor = 'feito' | 'terreno' | 'entreEspacos' | 'faltam' | 'semClima' | 'impermeaveis'
export interface Condensacao {
  estado: EstadoVapor; camadas: CamadaVapor[]; clima: ClimaJaneiro | null; uso: Uso
  /** Vazio se o diagrama não se puder fazer. */
  pontos: PontoGlaser[]
  /** Índices das camadas onde a pressão chega à saturação. */
  risco: number[]
  /** Só há risco com o μ mais alto das fontes que dão um intervalo. */
  riscoNoMaximo: boolean
  /** Sd mínimo de uma barreira do lado quente do isolamento para não haver risco, em m. Null se não houver isolamento ou se nenhuma chegar. */
  barreiraMinima: number | null
  isolamento: number | null; temBarreira: boolean
  /** Número, na tabela, da primeira camada das contas, menos um. */
  primeira: number
  sd: number; pressaoFora: number; pressaoDentro: number
  /** Fator de temperatura da superfície e o mínimo para não haver bolor. */
  fator: number; fatorMinimo: number
}

export function climaDe(v: Vapor): ClimaJaneiro | null {
  if (v.local !== 'outro') { const c = CLIMAS.find((x) => x.id === v.local); return c ? { nome: c.nome, altitude: c.altitude, temperatura: c.temperaturas[0], humidade: c.humidades[0], fonte: ERA5 } : null }
  const { temperatura, humidade, fonte } = v.outro ?? {}
  // Com o ar de fora tão quente como o de dentro não há diagrama
  return temperatura === undefined || temperatura >= INTERIOR || !humidade || !fonte?.trim() ? null : { nome: '', temperatura, humidade, fonte: fonte.trim() }
}

const PARTES = 40
interface Fatia { espessura: number; R: number; sd: number }
interface Ares { fora: number; pressaoFora: number; pressaoDentro: number; rse: number; rsi: number }
function percorrer(fatias: Fatia[], a: Ares): PontoGlaser[] {
  const total = a.rse + a.rsi + fatias.reduce((s, c) => s + c.R, 0), sd = fatias.reduce((s, c) => s + c.sd, 0)
  // Uma camada impermeável segura toda a diferença de pressão
  const peso = (c: Fatia) => (sd === Infinity ? (c.sd === Infinity ? 1 : 0) : sd ? c.sd / sd : 0)
  const pontos: PontoGlaser[] = []
  let r = a.rse, x = 0, z = 0, p = 0
  fatias.forEach((c, camada) => {
    for (let i = 0; i <= PARTES; i++) {
      const k = i / PARTES, temperatura = a.fora + ((r + c.R * k) / total) * (INTERIOR - a.fora)
      pontos.push({ x: x + c.espessura * k, z: z + (k ? c.sd * k : 0), camada, temperatura, saturacao: saturacao(temperatura), pressao: a.pressaoFora + (p + peso(c) * k) * (a.pressaoDentro - a.pressaoFora) })
    }
    r += c.R; x += c.espessura; z += c.sd; p += peso(c)
  })
  return pontos
}
// Meio pascal de folga, para não chamar risco a um arredondamento
const emRisco = (p: PontoGlaser[]) => [...new Set(p.filter((q) => q.pressao > q.saturacao + 0.5).map((q) => q.camada))]

const eIsolamento = (m: Material | null) => m?.arte === 'isolamentos' && m.id !== 'banda-resiliente'
/** Camada de isolamento mais perto do interior: a barreira fica do lado de dentro dela. */
export const ultimoIsolamento = (materiais: (Material | null)[]) => { const i = materiais.map(eIsolamento).lastIndexOf(true); return i < 0 ? null : i }

export function calcularCondensacao(t: Termica, linha: Pick<LinhaCalculo, 'vapor'>): Condensacao {
  const v = linha.vapor ?? VAPOR_INICIAL, clima = climaDe(v)
  // O que está para fora de uma caixa de ar muito ventilada não entra (EN ISO 13788, 6.2)
  const camadas = t.camadas.slice(t.primeira).map((c): CamadaVapor => {
    // O ar parado é a referência: μ = 1
    const difusao = c.material?.propriedades.difusao, mu = c.material ? difusao?.valor ?? null : 1
    return { ...c, mu, sd: mu === null ? null : (c.espessura / 1000) * mu, ...(difusao ? { difusao } : {}) }
  })
  const r: Condensacao = {
    estado: 'feito', primeira: t.primeira, camadas, clima, uso: v.uso, pontos: [], risco: [], riscoNoMaximo: false, barreiraMinima: null, isolamento: ultimoIsolamento(camadas.map((c) => c.material)), temBarreira: camadas.some((c) => c.material?.id === BARREIRA),
    sd: camadas.reduce((s, c) => s + (c.sd ?? 0), 0), pressaoFora: 0, pressaoDentro: (v.uso / 100) * saturacao(INTERIOR), fator: 0, fatorMinimo: 0,
  }
  const semDiagrama = t.terreno ? 'terreno' : t.entreEspacos ? 'entreEspacos' : camadas.some((c) => c.R === null || c.mu === null) ? 'faltam' : !clima ? 'semClima' : camadas.filter((c) => c.mu === Infinity).length > 1 ? 'impermeaveis' : null
  if (semDiagrama || !clima) return { ...r, estado: semDiagrama ?? 'semClima' }

  r.pressaoFora = (clima.humidade / 100) * saturacao(clima.temperatura)
  const ares: Ares = { fora: clima.temperatura, pressaoFora: r.pressaoFora, pressaoDentro: r.pressaoDentro, rse: t.rse, rsi: t.rsi }
  const fatias = camadas.map((c): Fatia => ({ espessura: c.espessura, R: c.R!, sd: c.sd! })), maximo = camadas.map((c, i): Fatia => ({ ...fatias[i], sd: (c.espessura / 1000) * (c.difusao?.ate ?? c.mu!) }))
  r.pontos = percorrer(fatias, ares); r.risco = emRisco(r.pontos)
  const noMaximo = emRisco(percorrer(maximo, ares)).length > 0
  r.riscoNoMaximo = !r.risco.length && noMaximo
  if ((r.risco.length || noMaximo) && r.isolamento !== null) {
    const com = (sd: number) => [fatias, maximo].some((f) => emRisco(percorrer([...f.slice(0, r.isolamento! + 1), { espessura: 0, R: 0, sd }, ...f.slice(r.isolamento! + 1)], ares)).length > 0)
    let a = 0, b = 2000
    if (!com(b)) { for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (com(m)) a = m; else b = m } r.barreiraMinima = b }
  }
  // Bolor: à superfície a humidade não pode passar de 80% (DA DB-HE/2, p. 4 a 6)
  const l = Math.log(r.pressaoDentro / 0.8 / 610.5), minima = (237.3 * l) / (17.269 - l)
  r.fator = 1 - 0.25 / t.total; r.fatorMinimo = Math.max(0, (minima - clima.temperatura) / (INTERIOR - clima.temperatura))
  return r
}
