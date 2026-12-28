// Projeto: vários detalhes com artes e materiais em comum. O editor trabalha sobre a vista de um só detalhe.
import { documentoVazio } from './exemplo'
import { novoId, type Detalhe, type Documento, type Projeto } from './tipos'

const daqui = ({ modelo, ligacao, linhas, fundo, comentarios }: Pick<Detalhe, 'modelo' | 'ligacao' | 'linhas' | 'fundo' | 'comentarios'>) => ({ ...(modelo ? { modelo } : {}), ...(ligacao ? { ligacao } : {}), ...(linhas ? { linhas } : {}), ...(fundo ? { fundo } : {}), ...(comentarios?.length ? { comentarios } : {}) })

/** Vista de um detalhe com o que é comum ao projeto. */
export function documentoDe(p: Projeto, id: string): Documento {
  const d = p.detalhes.find((x) => x.id === id) ?? p.detalhes[0]
  return { codigo: d.codigo, nome: d.nome, projeto: p.nome, escala: d.escala, layers: d.layers, objetos: d.objetos, artes: p.artes, arteDeMaterial: p.arteDeMaterial, materiais: p.materiais, ...daqui(d) }
}
/** Devolve ao projeto a vista alterada de um detalhe. */
export const comDocumento = (p: Projeto, id: string, d: Documento): Projeto => ({
  ...p, nome: d.projeto, artes: d.artes, arteDeMaterial: d.arteDeMaterial, materiais: d.materiais,
  detalhes: p.detalhes.map((x) => {
    if (x.id !== id) return x
    // O fundo e os comentários podem ter sido retirados: não se herda o que lá estava
    const { fundo: _, comentarios: __, ...resto } = x
    return { ...resto, nome: d.nome, escala: d.escala, layers: d.layers, objetos: d.objetos, ...daqui(d) }
  }),
})
const detalheDe = (d: Documento, codigo: string): Detalhe => ({ id: novoId(), codigo, nome: d.nome, nota: '', escala: d.escala, layers: d.layers, objetos: d.objetos, ...daqui(d) })
/** Projeto com um único detalhe. */
export const projetoDe = (d: Documento): Projeto => ({ versao: 2, nome: d.projeto, detalhes: [detalheDe(d, 'D01')], artes: d.artes, arteDeMaterial: d.arteDeMaterial, materiais: d.materiais })
export const projetoVazio = (nomeDetalhe: string) => projetoDe(documentoVazio(nomeDetalhe))

/** Código sem a letra da variante. */
const familia = (codigo: string) => codigo.replace(/-[A-Z]+$/, '')
export function proximoCodigo(p: Projeto): string {
  const n = Math.max(0, ...p.detalhes.map((d) => Number(/^D(\d+)/.exec(d.codigo)?.[1] ?? 0)))
  return `D${String(n + 1).padStart(2, '0')}`
}
/** 0 é A, 25 é Z, 26 é AA. */
export const letras = (n: number): string => (n < 26 ? '' : letras(Math.floor(n / 26) - 1)) + String.fromCharCode(65 + (n % 26))

/** Junta um detalhe no fim. Se o projeto só tiver um detalhe vazio, ocupa o lugar dele. */
export function acrescentar(p: Projeto, doc: Documento): { projeto: Projeto; id: string } {
  const unico = p.detalhes.length === 1 && !p.detalhes[0].objetos.length
  const novo = detalheDe(doc, unico ? p.detalhes[0].codigo : proximoCodigo(p))
  return { projeto: { ...p, detalhes: unico ? [novo] : [...p.detalhes, novo] }, id: novo.id }
}
/** Cópia independente, colocada a seguir às da mesma família. */
export function comVariante(p: Projeto, id: string): Projeto {
  const o = p.detalhes.find((d) => d.id === id)
  if (!o) return p
  // Os comentários e as versões contam a história do original, não a da cópia
  // e o ψ é do original: a cópia contava duas vezes o mesmo sítio
  const { comentarios: _, versoes: __, qr: ___, psi: ____, ...copia } = o
  const f = familia(o.codigo), usados = new Set(p.detalhes.map((d) => d.codigo))
  let n = 1
  while (usados.has(`${f}-${letras(n)}`)) n++
  const ultimo = p.detalhes.reduce((u, d, i) => (familia(d.codigo) === f ? i : u), 0)
  return { ...p, detalhes: [...p.detalhes.slice(0, ultimo + 1), { ...copia, id: novoId(), codigo: `${f}-${letras(n)}`, varianteDe: id }, ...p.detalhes.slice(ultimo + 1)] }
}
/** Retira um detalhe; as variantes dele ficam, sem a referência. O último não se apaga. */
export function semDetalhe(p: Projeto, id: string): Projeto {
  if (p.detalhes.length < 2 || !p.detalhes.some((d) => d.id === id)) return p
  return { ...p, detalhes: p.detalhes.filter((d) => d.id !== id).map((d) => { if (d.varianteDe !== id) return d; const { varianteDe: _, ...resto } = d; return resto }) }
}
export const nomeCompleto = (d: { codigo: string; nome: string }) => [d.codigo, d.nome].filter(Boolean).join(' ')
