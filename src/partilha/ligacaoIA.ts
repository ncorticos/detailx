// Pormenor feito numa conversa com uma IA, escrito numa ligação que abre a app já com ele à vista. Vai depois do #, que não chega ao servidor.
import { comprimir, descomprimir, ENDERECO } from './ligacao'

/** Servidor MCP que se junta à IA de cada pessoa (pasta `servidor/`). */
export const SERVIDOR = 'https://detalhes-construtivos.ncorticos.workers.dev/ligar'
const MARCA = '#ia='
/** `resposta` é o objeto que a IA escreveu, em JSON. A app volta a verificá-lo ao abrir. */
export interface DaIA { frase: string; resposta: string }

export const escreverLigacaoIA = async ({ frase, resposta }: DaIA) => `${ENDERECO}app/${MARCA}${await comprimir(JSON.stringify([frase, resposta]))}`

/** Null se a ligação for outra; «estragada» se não se conseguir ler. */
export async function lerLigacaoIA(hash: string): Promise<DaIA | 'estragada' | null> {
  if (!hash.startsWith(MARCA)) return null
  try {
    const v: unknown = JSON.parse(await descomprimir(hash.slice(MARCA.length)))
    return Array.isArray(v) && typeof v[0] === 'string' && typeof v[1] === 'string' ? { frase: v[0].slice(0, 1000), resposta: v[1] } : 'estragada'
  } catch { return 'estragada' }
}
