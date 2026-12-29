// Isolamento ao som aéreo, estimado pela massa da folha mais pesada que a linha de cálculo atravessa (lei da massa do CTE DB-HR).
import { material, type Material, type Propriedade } from './materiais'
import { atravessar } from './termica'
import type { Documento, LinhaCalculo } from './tipos'

/** Porque é que uma camada fica fora da conta. */
export type ForaSom = 'vazio' | 'solto' | 'isolamento' | 'membrana' | 'outraFolha'
export interface CamadaSom {
  material: Material | null; espessura: number
  /** kg/m³, com a fonte. */
  massaVolumica?: Pick<Propriedade, 'valor' | 'fonte'>
  /** kg/m². Null fora da folha ou sem massa volúmica. */
  massa: number | null
  fora?: ForaSom; falta?: true
}
export interface ContaSom {
  camadas: CamadaSom[]; faltam: CamadaSom[]; terreno: boolean
  /** kg/m² da folha. Null sem folha ou se faltar a massa de alguma camada. */
  massa: number | null
  /** dBA. */
  RA: number | null
}

/** CTE DB-HR, expressões A.15 e A.16. */
export const leiDaMassa = (m: number) => (m <= 150 ? 16.6 * Math.log10(m) + 5 : 36.5 * Math.log10(m) - 38.5)

export const massaVolumicaDe = (m: Material): CamadaSom['massaVolumica'] => {
  const c = m.propriedades.carbono
  return m.propriedades.massaVolumica ?? (c?.massaVolumica ? { valor: c.massaVolumica, fonte: c.fonte } : undefined)
}
// O que é solto ou mole separa as folhas; uma membrana não separa, mas também não pesa
export const POR_ARTE: Record<string, ForaSom> = { terreno: 'solto', isolamentos: 'isolamento', impermeabilizacao: 'membrana' }

export function calcularSom(doc: Documento, linha: LinhaCalculo): ContaSom | null {
  const travessia = atravessar(doc, linha)
  if (!travessia) return null
  const camadas = travessia.trocos.map(({ materialId, espessura }): CamadaSom => {
    if (materialId === null) return { material: null, espessura, massa: null, fora: 'vazio' }
    const m = material(materialId, doc.materiais), fora = POR_ARTE[m.arte]
    return { material: m, espessura, massa: null, ...(fora ? { fora } : { massaVolumica: massaVolumicaDe(m) }) }
  })
  const folhas: CamadaSom[][] = [[]]
  for (const c of camadas) { if (!c.fora) folhas[folhas.length - 1].push(c); else if (c.fora !== 'membrana') folhas.push([]) }
  const grossura = (f: CamadaSom[]) => f.reduce((s, c) => s + c.espessura, 0), pesar = (c: CamadaSom) => (c.espessura / 1000) * (c.massaVolumica?.valor ?? 0), peso = (f: CamadaSom[]) => f.reduce((s, c) => s + pesar(c), 0)
  const cheias = folhas.filter((f) => f.length).sort((a, b) => peso(b) - peso(a))
  // Uma folha mais grossa e sem massa conhecida pode ser a mais pesada: é essa que falta completar
  const duvidosa = cheias.filter((f) => f.some((c) => !c.massaVolumica) && grossura(f) >= grossura(cheias[0])).sort((a, b) => grossura(b) - grossura(a))[0]
  const folha = duvidosa ?? cheias[0] ?? []
  for (const c of cheias.flat()) {
    if (!folha.includes(c)) { c.fora = 'outraFolha'; delete c.massaVolumica }
    else if (c.massaVolumica) c.massa = pesar(c)
    else c.falta = true
  }
  const faltam = camadas.filter((c) => c.falta), terreno = travessia.trocos.some((x) => x.materialId === 'terreno' || x.materialId === 'aterro')
  const massa = folha.length && !faltam.length ? peso(folha) : null
  return { camadas, faltam, terreno, massa, RA: massa === null || terreno ? null : leiDaMassa(massa) }
}
