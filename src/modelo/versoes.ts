// Versões e comentários de um detalhe: guardar, comparar com o desenho atual e repor.
import { citado } from '../textos/idioma'
import { material } from './materiais'
import { formatarMm } from './numeros'
import { documentoDe, letras } from './projeto'
import { novoId, type Comentario, type DesenhoGuardado, type Detalhe, type Documento, type Objeto, type Ponto, type Projeto, type Versao } from './tipos'
import type { Textos } from '../textos/pt'

const guardar = ({ escala, layers, objetos, modelo, ligacao, linhas }: DesenhoGuardado): DesenhoGuardado => ({ escala, layers, objetos, ...(modelo ? { modelo } : {}), ...(ligacao ? { ligacao } : {}), ...(linhas ? { linhas } : {}) })
/** Compara pelo conteúdo, sem ligar à ordem dos campos. */
const canonico = (v: unknown) => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x))
export const mesmoDesenho = (a: DesenhoGuardado, b: DesenhoGuardado) => canonico(guardar(a)) === canonico(guardar(b))
const alterarDetalhe = (p: Projeto, id: string, f: (d: Detalhe) => Detalhe): Projeto => {
  const detalhes = p.detalhes.map((d) => (d.id === id ? f(d) : d))
  return detalhes.every((d, i) => d === p.detalhes[i]) ? p : { ...p, detalhes }
}

export const proximaVersao = (d: Detalhe) => Math.max(0, ...(d.versoes ?? []).map((v) => v.numero)) + 1
export const comVersao = (p: Projeto, id: string, nota: string, data: Date) => alterarDetalhe(p, id, (d) =>
  ({ ...d, versoes: [...(d.versoes ?? []), { numero: proximaVersao(d), data: data.toISOString(), nota: nota.trim(), ...guardar(d) }] }))
/** Troca o desenho pelo da versão. O atual fica guardado antes, a não ser que já haja uma versão igual. */
export function reporVersao(p: Projeto, id: string, numero: number, nota: string, data: Date): Projeto {
  const d = p.detalhes.find((x) => x.id === id), v = d?.versoes?.find((x) => x.numero === numero)
  if (!d || !v || mesmoDesenho(d, v)) return p
  const q = d.versoes!.some((x) => mesmoDesenho(x, d)) ? p : comVersao(p, id, nota, data)
  return alterarDetalhe(q, id, ({ modelo: _, linhas: __, ligacao: ___, ...resto }) => ({ ...resto, ...guardar(v) }))
}
/** Desenho de uma versão, com as artes e os materiais atuais do projeto. */
export function documentoDaVersao(p: Projeto, id: string, v: Versao): Documento {
  const { modelo: _, linhas: __, fundo: ___, comentarios: ____, ligacao: _____, ...d } = documentoDe(p, id)
  return { ...d, ...guardar(v) }
}

/** A letra a seguir à mais alta em uso: A, B, …, Z, AA. */
export function novoComentario(atuais: Comentario[], ponto: Ponto, texto: string, data: Date): Comentario {
  // Mais comprida é mais alta; com o mesmo comprimento, vale a ordem alfabética
  const alta = atuais.map((c) => c.letra).reduce((m, l) => (l.length > m.length || (l.length === m.length && l > m) ? l : m), '')
  const indice = [...alta].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0)
  return { id: novoId(), letra: letras(indice), ponto, texto: texto.trim(), data: data.toISOString(), resolvido: false }
}

export interface Mudanca { oque: string; antes: string; depois: string }
/** Lista curta do que mudou, em linguagem de obra: camadas, materiais, medidas e textos. O resto conta-se. */
export function mudancas(a: Documento, b: Documento, t: Textos): Mudanca[] {
  const x = t.revisao, r: Mudanca[] = [], mm = (v: number) => `${formatarMm(v)} mm`
  const nome = (id: string | undefined, d: Documento) => (id ? material(id, d.materiais).nome : x.semMaterial), min = (s: string) => (/^.[a-zà-ú]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s)
  const junta = (oque: string, antes: string, depois: string) => { if (antes !== depois) r.push({ oque, antes, depois }) }
  junta(t.barra.escala, `1:${a.escala}`, `1:${b.escala}`)
  const antigos = new Map(a.objetos.map((o) => [o.id, o])), novos = new Set(b.objetos.map((o) => o.id))
  const titulo = (o: Objeto, d: Documento) => (o.tipo === 'elemento' ? o.nome || t.tipos.elemento : 'materialId' in o && o.materialId ? `${t.tipos[o.tipo]}, ${min(nome(o.materialId, d))}` : t.tipos[o.tipo])
  const tamanho = (o: Objeto): string => {
    switch (o.tipo) {
      case 'retangulo': return `${formatarMm(o.largura)} × ${mm(o.altura)}`
      case 'circulo': return `${x.raio} ${mm(o.raio)}`
      case 'elemento': return mm(o.camadas.reduce((s, c) => s + c.espessura, 0))
      default: return x.existe
    }
  }
  let mexidos = 0
  const contagem = new Map<Objeto['tipo'], [number, number]>()
  const conta = (o: Objeto, i: 0 | 1) => { const c = contagem.get(o.tipo) ?? [0, 0]; c[i]++; contagem.set(o.tipo, c) }
  const importa = (o: Objeto) => o.tipo === 'elemento' || ('materialId' in o && !!o.materialId)
  for (const o of a.objetos) { if (!importa(o)) conta(o, 0); if (!novos.has(o.id)) { if (importa(o)) junta(titulo(o, a), tamanho(o), x.nada); else if (o.tipo === 'texto') junta(t.tipos.texto, citado(o.conteudo), x.nada) } }
  for (const o of b.objetos) {
    if (!importa(o)) conta(o, 1)
    const v = antigos.get(o.id)
    if (!v || v.tipo !== o.tipo) { if (importa(o)) junta(titulo(o, b), x.nada, tamanho(o)); else if (o.tipo === 'texto') junta(t.tipos.texto, x.nada, citado(o.conteudo)); continue }
    if (canonico(v) === canonico(o)) continue
    const n = r.length
    if (o.tipo === 'elemento' && v.tipo === 'elemento') {
      junta(x.nome, v.nome, o.nome)
      const ca = new Map(v.camadas.map((c) => [c.id, c])), cb = new Set(o.camadas.map((c) => c.id))
      for (const c of v.camadas) if (!cb.has(c.id)) junta(`${o.nome}, ${min(nome(c.materialId, a))}`, mm(c.espessura), x.nada)
      for (const c of o.camadas) {
        const k = ca.get(c.id)
        if (k && k.materialId !== c.materialId) junta(`${o.nome}, ${x.material}`, `${nome(k.materialId, a)}, ${mm(k.espessura)}`, `${nome(c.materialId, b)}, ${mm(c.espessura)}`)
        else junta(`${o.nome}, ${min(nome(c.materialId, b))}`, k ? mm(k.espessura) : x.nada, mm(c.espessura))
      }
      if (r.length === n && v.camadas.map((c) => c.id).join() !== o.camadas.map((c) => c.id).join()) r.push({ oque: `${o.nome}, ${x.ordem}`, antes: v.camadas.map((c) => nome(c.materialId, a)).join(', '), depois: o.camadas.map((c) => nome(c.materialId, b)).join(', ') })
      junta(`${o.nome}, ${x.comprimento}`, mm(v.comprimento), mm(o.comprimento))
    } else if (o.tipo === 'texto' && v.tipo === 'texto') junta(t.tipos.texto, citado(v.conteudo), citado(o.conteudo))
    else if ('materialId' in o || 'materialId' in v) {
      const [m, k] = ['materialId' in v ? v.materialId : undefined, 'materialId' in o ? o.materialId : undefined]
      if (m !== k) junta(`${t.tipos[o.tipo]}, ${x.material}`, nome(m, a), nome(k, b))
      if (importa(o)) junta(titulo(o, b), tamanho(v), tamanho(o))
    }
    // As cotas repetem o que já se disse; o resto só mudou de sítio, ou de uma forma que não se diz numa linha
    if (r.length === n) mexidos++
  }
  for (const [tipo, [i, j]] of contagem) if (tipo !== 'texto') junta(`${t.tipos[tipo]}, ${x.quantidade}`, String(i), String(j))
  if (mexidos) r.push({ oque: x.mexidos, antes: '', depois: String(mexidos) })

  if (canonico(a.layers) !== canonico(b.layers)) r.push({ oque: t.layers.titulo, antes: '', depois: x.mudaram })
  if (canonico(a.linhas ?? []) !== canonico(b.linhas ?? [])) r.push({ oque: x.linhas, antes: '', depois: x.mudaram })
  // Mesmas peças, outra ordem: muda o que fica à frente
  const comuns = (d: Documento, s: Set<string>) => d.objetos.filter((o) => s.has(o.id)).map((o) => o.id).join()
  if (comuns(a, novos) !== comuns(b, new Set(antigos.keys()))) r.push({ oque: x.frente, antes: '', depois: x.mudaram })
  return r
}
