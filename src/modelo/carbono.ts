// Carbono incorporado por m² de elemento, no fabrico dos materiais (módulos A1 a A3), pelas camadas que a linha de cálculo atravessa.
import { material, type Carbono, type Material } from './materiais'
import { atravessar } from './termica'
import type { Documento, LinhaCalculo } from './tipos'

export interface CamadaCarbono {
  material: Material | null; espessura: number
  /** kg CO₂e/m²; sem valor não entra na conta. */
  fossil: number | null; biogenico: number | null
  fator?: Carbono
  /** kg/m³ usados quando o fator é por kg. */
  massaVolumica?: number
  falta?: 'semValor' | 'semMassa' | 'outraEspessura'
}
export interface ContaCarbono {
  camadas: CamadaCarbono[]
  /** Camadas que deviam contar: todas menos os vazios e o terreno natural, que não se fabricam. */
  contaveis: CamadaCarbono[]; faltam: CamadaCarbono[]
  /** Null se nenhuma camada tiver valor. */
  fossil: number | null; biogenico: number
}

function camada(m: Material, espessura: number): CamadaCarbono {
  const base = { material: m, espessura, fossil: null, biogenico: null }, f = m.propriedades.carbono
  if (!f) return { ...base, falta: 'semValor' }
  const massaVolumica = f.massaVolumica ?? m.propriedades.massaVolumica?.valor
  if (f.por === 'kg' && massaVolumica === undefined) return { ...base, fator: f, falta: 'semMassa' }
  if (f.por === 'm²' && f.espessura !== undefined && Math.abs(f.espessura - espessura) >= 0.5) return { ...base, fator: f, falta: 'outraEspessura' }
  // Quantidade por m² de elemento: m³, kg, ou uma camada do produto
  const q = f.por === 'm³' ? espessura / 1000 : f.por === 'kg' ? (espessura / 1000) * massaVolumica! : 1
  return { ...base, fator: f, ...(f.por === 'kg' ? { massaVolumica } : {}), fossil: f.valor * q, biogenico: f.biogenico === undefined ? null : f.biogenico * q }
}

export function calcularCarbono(doc: Documento, linha: LinhaCalculo): ContaCarbono | null {
  const travessia = atravessar(doc, linha)
  if (!travessia) return null
  const camadas = travessia.trocos.map(({ materialId, espessura }): CamadaCarbono =>
    materialId === null || materialId === 'terreno' ? { material: materialId ? material(materialId, doc.materiais) : null, espessura, fossil: null, biogenico: null } : camada(material(materialId, doc.materiais), espessura))
  const contaveis = camadas.filter((c) => c.falta || c.fossil !== null), faltam = camadas.filter((c) => c.falta), soma = (k: 'fossil' | 'biogenico') => camadas.reduce((s, c) => s + (c[k] ?? 0), 0)
  return { camadas, contaveis, faltam, fossil: contaveis.length > faltam.length ? soma('fossil') : null, biogenico: soma('biogenico') }
}
