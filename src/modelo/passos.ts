// Som dos passos num pavimento entre dois espaços: L'nT,w pelo método simplificado da EN 12354-2:2000, com as camadas que a linha de cálculo atravessa.
import { CTE_FLUTUANTE, ISEP_CORTICA } from './fontes'
import { material, simplificar, type Material } from './materiais'
import { massaVolumicaDe, POR_ARTE, type ForaSom } from './som'
import { atravessar } from './termica'
import { novoId, type Camada, type Documento, type Edificio, type LinhaCalculo, type Passos } from './tipos'

/** Camada elástica com ensaio publicado. `betonilha` é a espessura do ensaio, em mm: com menos, o valor não serve. */
export interface Elastica { materialId: string; espessura: number; delta: number; betonilha: number; fonte: string }
const linhas = (materialId: string, betonilha: number, fonte: string, l: [espessura: number, delta: number][]) => l.map(([espessura, delta]): Elastica => ({ materialId, espessura, delta, betonilha, fonte }))
export const ELASTICAS: Elastica[] = [
  // O valor mais baixo de cada espessura
  ...linhas('cortica', 40, ISEP_CORTICA, [[10, 18], [20, 20]]),
  ...linhas('polietileno-reticulado', 50, CTE_FLUTUANTE, [[3, 18], [5, 19], [10, 21]]), ...linhas('la-mineral', 50, CTE_FLUTUANTE, [[12, 27], [20, 30], [30, 33]]),
]
/** K, em dB: som que passa pelas paredes. Linhas pela massa da laje, colunas pela massa média das paredes em baixo, em kg/m². */
const LAJES = [100, 150, 200, 250, 300, 350, 400, 450, 500, 600], PAREDES = [100, 150, 200, 250, 300, 350, 400, 450, 500]
const K = ['100000000', '110000000', '211000000', '211100000', '321110000', '321111000', '422111100', '432211111', '432211111', '543221111']
/** kg/m² das paredes do quarto em baixo, com as massas volúmicas da app: tijolo de 150 e de 220 mm e betão de 200 mm, rebocados. */
export const MASSA_PAREDES: Record<NonNullable<Passos['paredes']>, number> = { tijolo150: 140, tijolo220: 180, betao200: 514 }
export const VOLUME = { inicial: 30, min: 10, max: 200 }
/** Limites do método, em kg/m². Uma laje mais pesada conta como 600. */
export const MASSA = { min: 100, max: 600 }
/** dB a deixar entre a estimativa e o limite. */
export const FOLGA = 3

export type EstadoPassos = 'cumpre' | 'junto' | 'acima'
export const estadoPassos = (L: number, limite: number): EstadoPassos => { const r = Math.round(L); return r > limite ? 'acima' : r > limite - FOLGA ? 'junto' : 'cumpre' }

interface Peca { material: Material | null; espessura: number }
export interface ContaPassos {
  /** «outra»: a laje não é de betão e só serve um ensaio. «semMassa» e «leve»: o método não se aplica. «semDelta»: falta o valor da camada elástica. */
  estado: 'feito' | 'outra' | 'semMassa' | 'leve' | 'semDelta'
  limite: number; volume: number; paredes: number
  /** Camadas da laje que pesam, em kg/m². */
  parcelas: { material: Material; massa: number }[]; massa: number
  base: number; K: number; linhaK: number; colunaK: number
  /** Camada por baixo do piso flutuante. Null se a betonilha estiver ligada à laje. */
  elastica: Peca | null
  /** Espessura da betonilha por cima da laje, em mm. */
  betonilha: number
  /** Há mais do que uma camada mole seguida: nenhum ensaio da lista serve. */
  composta: boolean
  delta: number | null; fonteDelta: string; tabelada: Elastica | null
  /** Ln,w do conjunto, dado pelo fabricante. */
  ensaio: { valor: number; fonte: string } | null
  /** A laje devia pesar pelo menos o dobro do piso flutuante. */
  poucaLaje: boolean
  correcao: number
  /** L'nT,w, em dB. */
  L: number | null
}
const nome = (m: Material) => simplificar(m.nome), eBetao = (m: Material | null) => m?.arte === 'estruturas' && /betao/.test(nome(m)) && !/limpeza/.test(nome(m)), eBetonilha = (m: Material | null) => !!m && /betonilha|argamassa/.test(nome(m))
const foraDe = (m: Material | null): ForaSom | undefined => (m ? POR_ARTE[m.arte] : 'vazio'), separa = (p: Peca | undefined) => { const f = p && foraDe(p.material); return !!f && f !== 'membrana' }
const pesar = ({ material: m, espessura }: Peca) => (m && !foraDe(m) && m.arte !== 'carpintaria' ? ((massaVolumicaDe(m)?.valor ?? 0) * espessura) / 1000 : 0)

/** A mais grossa espessura com ensaio que caiba na que está desenhada: mais grossa corta mais. */
const tabelar = (e: Peca, betonilha: number) => ELASTICAS.filter((o) => o.materialId === e.material?.id && o.espessura <= e.espessura + 0.01 && o.betonilha <= betonilha + 0.01).sort((a, b) => b.espessura - a.espessura)[0] ?? null

/** `pecas` de cima para baixo. */
function contar(pecas: Peca[], passos: Passos, limite: number): ContaPassos {
  const volume = passos.volume ?? VOLUME.inicial, paredes = MASSA_PAREDES[passos.paredes ?? 'tijolo150'], correcao = 10 * Math.log10(0.032 * volume)
  const betoes = pecas.filter((p) => eBetao(p.material)).sort((a, b) => b.espessura - a.espessura), laje = pecas.indexOf(betoes[0]), outra = laje < 0 || pecas.some((p) => p.material?.arte === 'estruturas' && !/betao/.test(nome(p.material)))
  const e = passos.ensaio, ensaio = outra && e?.valor !== undefined && e.fonte ? { valor: e.valor, fonte: e.fonte } : null
  const nada: ContaPassos = { estado: 'outra', limite, volume, paredes, parcelas: [], massa: 0, base: 0, K: 0, linhaK: 0, colunaK: 0, elastica: null, betonilha: 0, composta: false, delta: null, fonteDelta: '', tabelada: null, ensaio, poucaLaje: false, correcao, L: ensaio ? ensaio.valor - correcao : null }
  if (outra) return ensaio ? { ...nada, estado: 'feito' } : nada
  let i = laje, j = laje
  while (i > 0 && !separa(pecas[i - 1])) i--
  while (j < pecas.length - 1 && !separa(pecas[j + 1])) j++
  const elastica = i > 0 ? pecas[i - 1] : null, composta = !!elastica && separa(pecas[i - 2])
  let topo = elastica ? i - 1 : laje
  while (topo > 0 && !separa(pecas[topo - 1])) topo--
  const cima = pecas.slice(topo, elastica ? i - 1 : laje), betonilha = cima.reduce((s, p) => s + (eBetonilha(p.material) ? p.espessura : 0), 0)
  const parcelas = pecas.slice(i, j + 1).filter((p) => pesar(p) > 0).map((p) => ({ material: p.material!, massa: pesar(p) })), massa = parcelas.reduce((s, p) => s + p.massa, 0)
  const comum = { ...nada, parcelas, massa, elastica, betonilha, composta, poucaLaje: !!elastica && massa < 2 * cima.reduce((s, p) => s + pesar(p), 0) }
  if (!pesar(pecas[laje])) return { ...comum, estado: 'semMassa' }
  if (massa < MASSA.min) return { ...comum, estado: 'leve' }
  const m = Math.min(massa, MASSA.max), l = LAJES.findIndex((x) => x >= m - 1e-9), c = PAREDES.filter((x) => x <= paredes).length - 1
  const tabelada = elastica && !composta ? tabelar(elastica, betonilha) : null, d = passos.delta
  // O valor escrito à mão só vale para a camada para que foi escrito
  const meu = elastica && d?.valor !== undefined && d.fonte && d.materialId === (elastica.material?.id ?? '') && d.espessura === elastica.espessura ? { delta: d.valor, fonte: d.fonte } : null
  const delta = !elastica ? 0 : tabelada?.delta ?? meu?.delta ?? null, base = 169 - 35 * Math.log10(m), k = Number(K[l][c])
  return { ...comum, estado: delta === null ? 'semDelta' : 'feito', base, K: k, linhaK: LAJES[l], colunaK: PAREDES[c], delta, fonteDelta: tabelada?.fonte ?? meu?.fonte ?? '', tabelada, L: delta === null ? null : base + k - delta - correcao }
}

/** O mesmo pavimento com outra camada elástica. Null sem betonilha, que é o que faz o piso flutuante. */
function comElastica<T extends Peca>(pecas: T[], nova: T): T[] | null {
  const laje = pecas.reduce((m, p, i) => (eBetao(p.material) && (m < 0 || p.espessura > pecas[m].espessura) ? i : m), -1)
  if (laje < 1) return null
  let i = laje
  while (i > 0 && !separa(pecas[i - 1])) i--
  if (i > 0) return separa(pecas[i - 2]) || !pecas.slice(0, i - 1).some((p) => eBetonilha(p.material)) ? null : pecas.map((p, n) => (n === i - 1 ? nova : p))
  const b = pecas.slice(0, laje).map((p) => eBetonilha(p.material)).lastIndexOf(true)
  return b < 0 ? null : [...pecas.slice(0, b + 1), nova, ...pecas.slice(b + 1)]
}

/** dB que a lei pede: comércio por cima de habitação 50, o resto 60. */
export const limitePassos = (edificio: Edificio, passos: Passos) => (edificio !== 'servicos' && passos.cima === 'comercio' ? 50 : 60)

export interface OpcaoPassos { elastica: Elastica; material: Material; /** Null se a betonilha for mais fina do que a do ensaio. */ L: number | null; atual: boolean }
export interface RelatoPassos { conta: ContaPassos; opcoes: OpcaoPassos[] }
/** Null se a linha não for vertical, se o pavimento tocar no terreno ou se não separar dois espaços interiores. */
export function calcularPassos(doc: Documento, linha: LinhaCalculo): RelatoPassos | null {
  const travessia = linha.a.y !== linha.b.y && linha.entreEspacos ? atravessar(doc, linha) : null
  if (!travessia || travessia.trocos.some((x) => x.materialId === 'terreno' || x.materialId === 'aterro')) return null
  const trocos = travessia.trocos.map((x): Peca => ({ material: x.materialId === null ? null : material(x.materialId, doc.materiais), espessura: x.espessura })), pecas = linha.a.y > linha.b.y ? trocos : trocos.reverse()
  const passos = linha.passos ?? {}, limite = limitePassos(linha.legal?.edificio ?? 'habitacao', passos), conta = contar(pecas, passos, limite)
  const opcoes = conta.estado === 'outra' || conta.ensaio ? [] : ELASTICAS.flatMap((elastica): OpcaoPassos[] => {
    const m = material(elastica.materialId, doc.materiais), nova = comElastica(pecas, { material: m, espessura: elastica.espessura })
    if (!nova) return []
    const r = contar(nova, passos, limite)
    return [{ elastica, material: m, L: r.tabelada === elastica ? r.L : null, atual: conta.elastica?.material?.id === m.id && Math.abs(conta.elastica.espessura - elastica.espessura) < 0.01 }]
  })
  return { conta, opcoes }
}

/** Troca ou acrescenta a camada elástica no desenho; o que está por cima sobe. Null se as camadas não forem todas do mesmo elemento. */
export function usarElastica(doc: Documento, linha: LinhaCalculo, nova: Elastica): { doc: Documento } | { erro: 'bloqueado' } | null {
  for (const e of doc.objetos) {
    if (e.tipo !== 'elemento' || e.direcao !== 'horizontal' || linha.a.x < e.x || linha.a.x > e.x + e.comprimento) continue
    const pecas = e.camadas.map((camada) => ({ camada, material: material(camada.materialId, doc.materiais) as Material | null, espessura: camada.espessura }))
    const camada: Camada = { id: novoId(), materialId: nova.materialId, espessura: nova.espessura }, r = comElastica(pecas, { camada, material: material(nova.materialId, doc.materiais), espessura: nova.espessura })
    if (!r) continue
    const outro = { ...doc, objetos: doc.objetos.map((o) => (o === e ? { ...e, camadas: r.map((p) => p.camada) } : o)) }
    // Só serve se a linha passar mesmo a atravessar a camada nova
    const agora = calcularPassos(outro, linha)?.conta.elastica
    if (agora?.material?.id !== nova.materialId || Math.abs(agora.espessura - nova.espessura) > 0.01) continue
    return doc.layers.find((l) => l.id === e.layerId)?.bloqueado ? { erro: 'bloqueado' } : { doc: outro }
  }
  return null
}
