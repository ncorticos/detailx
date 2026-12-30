// Pormenor desenhado de raiz por uma IA: lê a lista de peças, verifica-a e avalia-a. Só entra o que a app sabe desenhar.
import { citado, EN } from '../../textos/idioma'
import type { Textos } from '../../textos/pt'
import { CLIMAS } from '../clima'
import { calcularCondensacao } from '../condensacao'
import { comporFolha } from '../folha'
import { construirLegenda } from '../legenda'
import { materiais, simplificar } from '../materiais'
import { area, circulo, cotasH, cotasV, etiqueta, laje, montar, parede, ret, rotura, texto, traco } from '../modelos/pecasModelo'
import { pecaEm, pecasDe, type Peca } from '../pecas'
import { relatorioCondensacao } from '../relatorioCondensacao'
import { relatorioTermico } from '../relatorioTermico'
import { calcularTermica } from '../termica'
import { calcularExigencias } from '../exigencias'
import { relatorioExigencias } from '../relatorioExigencias'
import { ESCALAS, novoId, VENTILACOES, type Documento, type LinhaCalculo, type Objeto, type Ponto } from '../tipos'
import { medidasDe } from './regras'

export type TipoProblema = keyof Textos['descrever']['livre']['problemas']
/** `peca` conta a partir de 1, como na lista que a IA escreveu. */
export interface Problema { tipo: TipoProblema; peca?: number; de?: string; x?: string }
export interface EscolhaIA { parte: string; valor: string; /** «duvidosa»: a IA diz que foi pedido, mas a medida não está na frase. */ origem: 'pedido' | 'ia' | 'duvidosa' }
export interface DesenhoLivre { doc: Documento; escolhas: EscolhaIA[]; /** Não impedem o desenho. */ avisos: Problema[] }
export type LeituraDesenho = { desenho: DesenhoLivre } | { problemas: Problema[] }

type P = [x: number, y: number]
type Dados = Record<string, unknown>
const MAX_PECAS = 400, MAX_PONTOS = 200, LONGE = 20_000, MAX_PROBLEMAS = 12
/** Número da etiqueta e do espaço à volta, em mm de papel. */
const ENTRE_NUMEROS = 4.6
/** Uma folha ou um varão podem atravessar outra peça; duas camadas grossas não. */
const FINA = 15
const eObjeto = (v: unknown): v is Dados => !!v && typeof v === 'object' && !Array.isArray(v)
const curto = (v: unknown, max: number) => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '')

class Mau extends Error { constructor(readonly tipo: TipoProblema, readonly x?: string) { super(tipo) } }
const conhecidos = new Set(materiais.map((m) => m.id))
const parecidos = (id: string) => {
  const partes = simplificar(id).split(/[^a-z0-9]+/).filter((p) => p.length > 2)
  return materiais.filter((m) => partes.some((p) => m.id.includes(p) || simplificar(m.nome).includes(p))).slice(0, 4).map((m) => m.id)
}
const mat = (v: unknown): string => {
  if (typeof v === 'string' && conhecidos.has(v)) return v
  const id = curto(v, 40), s = parecidos(id)
  throw new Mau(s.length ? 'materialParecido' : 'material', s.length ? `${id}» («${s.join('», «')}` : id)
}
const num = (o: Dados, k: string): number => { const v = o[k]; if (typeof v !== 'number' || !(Math.abs(v) <= LONGE)) throw new Mau('numero', k); return v }
const nums = (o: Dados, k: string): number[] => { const v = o[k]; if (!Array.isArray(v) || v.length < 2 || v.length > MAX_PONTOS || !v.every((n) => typeof n === 'number' && Math.abs(n) <= LONGE)) throw new Mau('numero', k); return [...new Set(v as number[])].sort((a, b) => a - b) }
const par = (v: unknown, k: string): P => { if (!Array.isArray(v) || v.length !== 2 || !v.every((n) => typeof n === 'number' && Math.abs(n) <= LONGE)) throw new Mau('ponto', k); return v as P }
const pares = (o: Dados, k: string, min: number): P[] => { const v = o[k]; if (!Array.isArray(v) || v.length < min || v.length > MAX_PONTOS) throw new Mau('pontos', String(min)); return v.map((q) => par(q, k)) }
const camadas = (o: Dados): [string, number][] => {
  const v = o.camadas
  if (!Array.isArray(v) || !v.length || v.length > 40) throw new Mau('camadas')
  return v.map((c) => { if (!Array.isArray(c)) throw new Mau('camadas'); const id = mat(c[0]); if (typeof c[1] !== 'number' || !(c[1] > 0 && c[1] <= LONGE)) throw new Mau('espessura', id); return [id, c[1]] })
}
const entre = (o: Dados, a: string, b: string): [number, number] => { const m = num(o, a), n = num(o, b); if (m === n) throw new Mau('semTamanho'); return [Math.min(m, n), Math.max(m, n)] }

/** Verdadeiro se dois lados que não se seguem se cruzarem. */
function cruzado(p: P[]): boolean {
  const lado = (a: P, b: P, c: P) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])), n = p.length
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue
    const a = p[i], b = p[i + 1], c = p[j], d = p[(j + 1) % n]
    if (lado(a, b, c) * lado(a, b, d) < 0 && lado(c, d, a) * lado(c, d, b) < 0) return true
  }
  return false
}
const areaDe = (p: P[]) => Math.abs(p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y }, 0)) / 2

const LEITORES: Record<string, (o: Dados) => Objeto[]> = {
  parede: (o) => { const [a, b] = entre(o, 'y1', 'y2'); return [parede(curto(o.nome, 60) || 'Parede', num(o, 'x'), a, b, camadas(o))] },
  laje: (o) => { const [a, b] = entre(o, 'x1', 'x2'); return [laje(curto(o.nome, 60) || 'Laje', a, b, num(o, 'topo'), camadas(o))] },
  retangulo: (o) => { const [a, b] = entre(o, 'x1', 'x2'), [c, d] = entre(o, 'y1', 'y2'); return [ret(o.material == null ? undefined : mat(o.material), a, c, b, d)] },
  poligono: (o) => {
    const m = mat(o.material), p = pares(o, 'pontos', 3)
    if (p.length > 3 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1]) p.pop()
    if (cruzado(p)) throw new Mau('cruzado')
    if (areaDe(p) < 1) throw new Mau('semTamanho')
    return [area(m, p)]
  },
  circulo: (o) => { const r = num(o, 'raio'); if (r <= 0) throw new Mau('semTamanho'); const c = circulo(...par(o.centro, 'centro'), r); return [o.material == null ? c : { ...c, materialId: mat(o.material) } as Objeto] },
  linha: (o) => [traco(...pares(o, 'pontos', 2))],
  rotura: (o) => { const a = par(o.de, 'de'), b = par(o.ate, 'ate'); if (a[0] === b[0] && a[1] === b[1]) throw new Mau('semTamanho'); return [rotura(a, b)] },
  texto: (o) => { const s = curto(o.texto, 60); if (!s) throw new Mau('semTexto'); return [texto(s, ...par(o.em, 'em'))] },
  etiqueta: (o) => [etiqueta(...par(o.ponto, 'ponto'), ...par(o.numero, 'numero'))],
  cotaH: (o) => cotasH(num(o, 'y'), num(o, 'de'), nums(o, 'x')),
  cotaV: (o) => cotasV(num(o, 'x'), num(o, 'de'), nums(o, 'y')),
}
export const TIPOS_PECA = Object.keys(LEITORES)

function lerCalculo(v: unknown): LinhaCalculo | null {
  if (!eObjeto(v)) return null
  const p = (q: unknown): Ponto | null => (Array.isArray(q) && q.length === 2 && q.every((n) => typeof n === 'number' && Math.abs(n) <= LONGE) ? { x: q[0], y: q[1] } : null)
  const a = p(v.fora), b = p(v.dentro), local = CLIMAS.find((c) => c.id === v.local)?.id, ventilacao = VENTILACOES.find((x) => x === v.ventilacao)
  if (!a || !b || (a.x === b.x) === (a.y === b.y)) return null
  return { id: novoId(), a, b, ...(v.entreEspacos === true ? { entreEspacos: true } : {}), ...(ventilacao ? { ventilacao } : {}), ...(local ? { vapor: { local, uso: 55 } } : {}) }
}

/** O que a IA diz que foi pedido só conta como tal se as medidas estiverem mesmo na frase. */
function lerEscolhas(v: unknown, frase: string): EscolhaIA[] {
  const ditas = medidasDe(frase).flatMap((m) => m.mm)
  return (Array.isArray(v) ? v : []).filter(eObjeto).slice(0, 20).map((e) => {
    const valor = curto(e.valor, 80), falta = medidasDe(valor).some((m) => !m.mm.some((n) => ditas.includes(n)))
    return { parte: curto(e.parte, 60), valor, origem: e.origem !== 'pedido' ? 'ia' as const : falta ? 'duvidosa' as const : 'pedido' as const }
  }).filter((e) => e.parte && e.valor)
}

/** Pares de materiais que se sobrepõem, sem repetir. */
function sobrepostas(pecas: Peca[]): string[] {
  const pares = new Set<string>(), r = pecas.filter((p) => p.ret), dentroDe = (a: Peca['ret'] & {}, b: Peca['ret'] & {}) => a.x >= b.x - 0.01 && a.y >= b.y - 0.01 && a.x + a.l <= b.x + b.l + 0.01 && a.y + a.a <= b.y + b.a + 0.01
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) {
    const a = r[i].ret!, b = r[j].ret!
    if (r[i].objetoId === r[j].objetoId || r[i].materialId === r[j].materialId || dentroDe(a, b) || dentroDe(b, a)) continue
    if (Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > FINA && Math.min(a.y + a.a, b.y + b.a) - Math.max(a.y, b.y) > FINA) pares.add(`${r[i].materialId}» e «${r[j].materialId}`)
  }
  return [...pares].slice(0, 3)
}

function verificar(doc: Documento, t: Textos): Problema[] {
  const r: Problema[] = [], { objetos, escala } = doc, folha = comporFolha(doc, t, new Date(0)), legenda = construirLegenda(doc).flatMap((g) => g.itens.map((i) => i.material))
  if (!folha.desenhoCabe) { const outra = ESCALAS.find((e) => e > escala && comporFolha({ ...doc, escala: e }, t, new Date(0)).desenhoCabe); r.push(outra ? { tipo: 'escala', x: String(outra) } : { tipo: 'naoCabe' }) }
  if (!folha.legendaCabe) r.push({ tipo: 'legenda' })
  const etiquetas = objetos.filter((o) => o.tipo === 'etiqueta'), apontados = new Set(etiquetas.map((e) => pecaEm(objetos, e.a)?.materialId))
  const xy = (p: Ponto) => `[${p.x}, ${p.y}]`
  for (const e of etiquetas) {
    if (!pecaEm(objetos, e.a)) r.push({ tipo: 'etiquetaVazia', x: xy(e.a) })
    if (pecaEm(objetos, e.b)) r.push({ tipo: 'numeroSobre', x: xy(e.b) })
  }
  etiquetas.forEach((e, i) => { if (etiquetas.slice(i + 1).some((f) => Math.hypot(e.b.x - f.b.x, e.b.y - f.b.y) < ENTRE_NUMEROS * escala)) r.push({ tipo: 'numerosJuntos', x: xy(e.b) }) })
  for (const o of objetos) {
    if (o.tipo === 'texto' && pecaEm(objetos, o.pos)) r.push({ tipo: 'textoSobre', x: o.conteudo })
    if (o.tipo === 'cota') { const p = o.direcao === 'horizontal' ? { x: (o.a.x + o.b.x) / 2, y: o.pos.y } : { x: o.pos.x, y: (o.a.y + o.b.y) / 2 }; if (pecaEm(objetos, p)) r.push({ tipo: 'cotaSobre', x: xy(p) }) }
  }
  const semNumero = legenda.filter((m) => !apontados.has(m.id)).map((m) => m.id)
  if (semNumero.length) r.push({ tipo: 'semEtiqueta', x: semNumero.join('», «') })
  for (const x of sobrepostas(objetos.flatMap(pecasDe))) r.push({ tipo: 'sobrepostas', x })
  return r
}

export function lerDesenhoLivre(v: unknown, frase: string, t: Textos): LeituraDesenho {
  if (!eObjeto(v) || !Array.isArray(v.pecas) || !v.pecas.length) return { problemas: [{ tipo: 'semPecas' }] }
  if (v.pecas.length > MAX_PECAS) return { problemas: [{ tipo: 'demais', x: String(MAX_PECAS) }] }
  const problemas: Problema[] = [], objetos: Objeto[] = []
  v.pecas.forEach((o: unknown, i) => {
    const de = eObjeto(o) ? curto(o.tipo, 30) : ''
    try {
      if (!eObjeto(o) || !Object.hasOwn(LEITORES, de)) throw new Mau('tipoPeca', TIPOS_PECA.join('», «'))
      objetos.push(...LEITORES[de](o))
    } catch (e) { if (!(e instanceof Mau)) throw e; problemas.push({ tipo: e.tipo, peca: i + 1, de, x: e.x }) }
  })
  if (problemas.length) return { problemas: problemas.slice(0, MAX_PROBLEMAS) }
  if (!objetos.some((o) => pecasDe(o).length)) return { problemas: [{ tipo: 'semMaterial' }] }
  const escala = ESCALAS.find((e) => e === v.escala), { lugares: _, ...feito } = montar(curto(v.nome, 80) || t.descrever.livre.semNome, escala ?? 10, objetos)
  const linha = lerCalculo(v.calculo), avisos: Problema[] = escala ? [] : [{ tipo: 'semEscala' }]
  const doc: Documento = linha && calcularTermica(feito, linha) ? { ...feito, linhas: [linha] } : feito
  avisos.push(...verificar(doc, t))
  if (v.calculo != null && !doc.linhas) avisos.push({ tipo: 'calculo' })
  const escolhas = lerEscolhas(v.escolhas, frase)
  if (!escolhas.length) avisos.push({ tipo: 'semEscolhas' })
  return { desenho: { doc, escolhas, avisos: avisos.slice(0, MAX_PROBLEMAS) } }
}

export const dizerProblema = (p: Problema, t: Textos) => {
  const x = t.descrever.livre
  return `${p.peca ? `${x.peca} ${p.peca}${p.de ? `, ${citado(p.de)}` : ''}: ` : ''}${x.problemas[p.tipo].replace('{x}', () => (EN ? p.x?.replaceAll('«', '“').replaceAll('»', '”') : p.x) ?? '')}`
}
/** O que se cola na conversa para a IA corrigir o que fez. */
export const escreverCorrecao = (l: Problema[], t: Textos) => `${t.descrever.livre.corrigir}\n${l.map((p) => `- ${dizerProblema(p, t)}`).join('\n')}`

/** Contas da app sobre a linha que a IA marcou. Null se não houver linha. */
export function avaliar(doc: Documento, t: Textos) {
  const linha = doc.linhas?.[0], r = linha && calcularTermica(doc, linha)
  if (!linha || !r) return null
  const legais = calcularExigencias(r, linha)
  return { termica: relatorioTermico(r, t, legais.chuva), condensacao: relatorioCondensacao(calcularCondensacao(r, linha), t), exigencias: relatorioExigencias(legais, t) }
}
