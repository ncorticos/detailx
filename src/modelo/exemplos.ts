// Exemplos públicos: três modelos com medidas para as quais as fontes trazem valores.
import type { Textos } from '../textos/pt'
import { modelos, type Medidas } from './modelos'
import type { Documento } from './tipos'

export const EXEMPLOS = ['parede', 'cobertura', 'caixilho'] as const
export type Exemplo = (typeof EXEMPLOS)[number]
const MEDIDAS: Record<Exemplo, Medidas> = { parede: { isolamento: 80, alvenaria: 150 }, cobertura: {}, caixilho: { alvenaria: 150 } }

export const criarExemplo = (id: Exemplo, t: Textos): Documento => ({ ...modelos.find((m) => m.id === id)!.criar(MEDIDAS[id], t), projeto: t.documento.exemplo })
/** O exemplo pedido no endereço da app: «#exemplo=parede». */
export const exemploPedido = (hash: string): Exemplo | null => EXEMPLOS.find((e) => hash === `#exemplo=${e}`) ?? null
