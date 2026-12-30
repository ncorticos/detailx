// Passa para a língua da interface os nomes que a app escreveu num projeto. O que a pessoa escreveu não se traduz.
import { en } from './en'
import { EN } from './idioma'
import { pt } from './pt'
import { NOMES } from './soltos'

/** Pares português e inglês, com `{n}` no lugar das medidas. */
export const PARES: [pt: string, en: string][] = [
  ...Object.entries(NOMES),
  ...Object.keys(pt.modelos.lista).map((k): [string, string] => [pt.modelos.lista[k as keyof typeof pt.modelos.lista].nome, en.modelos.lista[k as keyof typeof pt.modelos.lista].nome]),
  ...Object.keys(pt.catalogo.lista).map((k): [string, string] => [pt.catalogo.lista[k as keyof typeof pt.catalogo.lista].nome, en.catalogo.lista[k as keyof typeof pt.catalogo.lista].nome]),
  ...Object.entries(pt.modelos.textos).map(([k, v]): [string, string] => [v, en.modelos.textos[k as keyof typeof pt.modelos.textos]]),
  [pt.documento.semNome, en.documento.semNome], [pt.documento.exemplo, en.documento.exemplo], [pt.descrever.livre.semNome, en.descrever.livre.semNome],
]
const semNumero = (s: string) => s.replace(/\d+(?:[.,]\d+)?/, '{n}')
/** `paraIngles` existe para os testes: a app usa sempre a língua da interface. */
export function nomeNaLingua(nome: string, paraIngles = EN): string {
  const de = paraIngles ? 0 : 1, exato = PARES.find((p) => p[de] === nome)
  if (exato) return exato[1 - de]
  const molde = semNumero(nome), par = molde === nome ? undefined : PARES.find((p) => p[de] === molde)
  return par ? par[1 - de].replace('{n}', /\d+(?:[.,]\d+)?/.exec(nome)![0]) : nome
}
/** Percorre o projeto e devolve o mesmo objeto se nada mudar. */
export function projetoNaLingua<T>(v: T, paraIngles = EN): T {
  if (Array.isArray(v)) { const l = v.map((x) => projetoNaLingua(x, paraIngles)); return l.some((x, i) => x !== v[i]) ? (l as T) : v }
  if (!v || typeof v !== 'object') return v
  let mudou = false
  const r = Object.fromEntries(Object.entries(v).map(([k, x]) => {
    // Os materiais próprios são da pessoa, mesmo que tenham um nome conhecido
    const y = k === 'materiais' ? x : typeof x === 'string' ? (k === 'nome' || k === 'conteudo' ? nomeNaLingua(x, paraIngles) : x) : projetoNaLingua(x, paraIngles)
    mudou ||= y !== x
    return [k, y]
  }))
  return mudou ? (r as T) : v
}
