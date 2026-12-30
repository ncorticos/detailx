// Pedido para uma IA de conversa e leitura do que ela responde. A resposta só vale depois de verificada contra os modelos.
import { modelos, type NomeModelo, type NomeParametro, type NomeParte } from '../modelos'
import type { Atual } from '../modelos/remodelar'
import type { Textos } from '../../textos/pt'
import { ligacoes, LIMITES, type NomeEixo } from '../catalogo'
import { limitesDe, modeloDe, type Interpretacao } from './interpretacao'
import { opcoesDe, type LeituraSituacao } from './situacoes'
import { medidasDe } from './regras'
import { CLIMAS } from '../clima'
import { material, materiais } from '../materiais'
import { lerDesenhoLivre, type DesenhoLivre, type Problema } from './desenhoLivre'
import { escreverExemplo } from './exemploDesenho'

/** Modelos e situações do catálogo, com os nomes e os limites que a app aceita. */
export function escreverModelos(t: Textos): string {
  const x = t.modelos
  const lista = modelos.map((m) => [
    `- "${m.id}": ${x.lista[m.id].nome}`,
    `  medidas: ${m.parametros.map((p) => `"${p.id}" (${x.parametros[p.id]}, ${p.opcoes[0]} a ${p.opcoes[p.opcoes.length - 1]})`).join(', ')}`,
    `  materiais: ${m.partes.map((p) => `"${p.id}": ${p.opcoes.map((o) => `"${o}"`).join(' | ')}`).join('; ')}`,
  ].join('\n')).join('\n')
  const dizer = (k: NomeEixo, v: string) => t.catalogo.opcoes[k]?.[v] ?? material(v, []).nome
  const situacoes = ligacoes.map((l) => [`- "${l.id}": ${t.catalogo.lista[l.id].nome}`, ...[...opcoesDe(l)].map(([k, o]) => { const m = LIMITES(k, {}); return `  "${k}" (${t.catalogo.eixos[k]}): ${m ? `${t.descrever.pedido.de} ${m[0]} ${t.descrever.pedido.a} ${m[1]}` : o.map((v) => `"${v}" = ${dizer(k, v)}`).join(' | ')}` })].join('\n')).join('\n')
  return `${t.descrever.pedido.modelos}
${lista}

${t.descrever.pedido.situacoes}
${situacoes}`
}

/** Como se desenha de raiz. `inicio` diz por onde se entrega o desenho e `regras` é o texto de `docs/regras-da-app.md`. */
export const escreverRegras = (inicio: string, regras: string, t: Textos) => { const p = t.descrever.livre.pedido; return `${inicio}

${regras.trim().replace('{locais}', CLIMAS.map((c) => c.id).join(', '))}

${p.exemplo}
${escreverExemplo()}

${p.materiais} ${materiais.map((m) => `"${m.id}" = ${m.nome}`).join('; ')}` }

export function escreverPedido(frase: string, regrasDaApp: string, t: Textos): string {
  return `${t.descrever.pedido.inicio}

{"modelo": "parede", "medidas": {"isolamento": 80}, "materiais": {"isolamento": "cortica"}, "duvidas": []}

${t.descrever.pedido.regras}

${escreverRegras(t.descrever.livre.pedido.inicio, regrasDaApp, t)}

${escreverModelos(t)}

${t.descrever.pedido.frase}
"""
${frase.trim()}
"""
`
}

/** Pedido para alterar um pormenor já desenhado. Leva só o modelo, as medidas e os materiais que tem. */
export function escreverPedidoAlteracao(frase: string, atual: Atual, t: Textos): string {
  const x = t.modelos, m = modeloDe(atual.id), p = t.alterar.pedido, nome = (o: string) => material(o, []).nome
  return `${p.inicio}

{"modelo": "${m.id}", "medidas": {}, "materiais": {}, "duvidas": []}

${p.regras}

${p.agora}
- "modelo": "${m.id}" (${x.lista[m.id].nome})
${m.parametros.map((q) => `- medida "${q.id}" (${x.parametros[q.id]}): ${atual.medidas[q.id] ?? q.inicial}; pode ir de ${q.opcoes[0]} a ${q.opcoes[q.opcoes.length - 1]}`).join('\n')}
${m.partes.map((q) => { const a = atual.materiais[q.id] ?? q.inicial; return `- material "${q.id}": ${q.opcoes.includes(a) ? `"${a}"` : 'outro'}; pode ser ${q.opcoes.map((o) => `"${o}"`).join(' | ')}` }).join('\n')}

${p.materiais} ${[...new Set(m.partes.flatMap((q) => q.opcoes))].map((o) => `"${o}" = ${nome(o)}`).join('; ')}

${p.frase}
"""
${frase.trim()}
"""
`
}

export type ErroResposta = 'ilegivel' | 'modelo' | 'medida' | 'limites' | 'material'
/** Limite do texto colado: um desenho grande cabe bem. */
const MAX_RESPOSTA = 200_000
export type LeituraResposta = { desenho: DesenhoLivre; duvidas: string[] } | { problemas: Problema[] } | { situacao: LeituraSituacao; duvidas: string[] } | { interpretacao: Interpretacao; duvidas: string[] } | { nenhum: true; duvidas: string[] } | { erro: ErroResposta; onde?: string; min?: number; max?: number }
const objeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** Aceita texto à volta e blocos de código: procura o objeto que traz «modelo». */
function extrair(texto: string): Record<string, unknown> | null {
  for (let de = texto.indexOf('{'); de >= 0; de = texto.indexOf('{', de + 1)) for (let ate = texto.lastIndexOf('}'), n = 0; ate > de && n < 50; ate = texto.lastIndexOf('}', ate - 1), n++) {
    try { const v: unknown = JSON.parse(texto.slice(de, ate + 1)); if (objeto(v) && ('modelo' in v || 'ligacao' in v || 'desenho' in v)) return v } catch { /* tenta um troço mais curto */ }
  }
  return null
}

function lerLigacao(id: string, escolha: unknown, frase: string, duvidas: string[]): LeituraResposta {
  const l = ligacoes.find((x) => x.id === id), naFrase = medidasDe(frase)
  if (!l) return { erro: 'modelo', onde: id.slice(0, 60) }
  if (escolha !== undefined && !objeto(escolha)) return { erro: 'ilegivel' }
  const opcoes = opcoesDe(l), i: LeituraSituacao = { ligacao: { valor: l.id, origem: { tipo: 'ia' } }, escolha: {}, faltas: [], porVerificar: [], semUso: [] }, ditas: number[] = []
  for (const [k, bruto] of Object.entries(escolha ?? {})) {
    if (bruto === null) continue
    const o = opcoes.get(k as NomeEixo), m = LIMITES(k as NomeEixo, {}), v = String(bruto)
    if (!o) return { erro: 'medida', onde: k.slice(0, 60) }
    if (m && !(/^\d+$/.test(v) && +v >= Math.min(m[0], +o[0]) && +v <= m[1])) return { erro: 'limites', onde: `${k}: ${v.slice(0, 20)}`, min: m[0], max: m[1] }
    if (!m && !o.includes(v)) return { erro: 'material', onde: `${k}: ${v}`.slice(0, 80) }
    if (m) ditas.push(+v)
    i.escolha[k as NomeEixo] = { valor: v, origem: { tipo: 'ia', ...(m && !naFrase.some((x) => x.mm.includes(+v)) ? { duvidosa: true } : {}) } }
  }
  i.faltas = naFrase.filter((x) => !x.mm.some((v) => ditas.includes(v))).map((x) => ({ trecho: frase.normalize('NFC').slice(x.de, x.ate), motivo: 'solto' }))
  return { situacao: i, duvidas }
}

export function lerResposta(texto: string, frase: string, t: Textos): LeituraResposta {
  const r = extrair(texto.slice(0, MAX_RESPOSTA).replace(/[“”]/g, '"'))
  return r ? lerObjeto(r, frase, t) : { erro: 'ilegivel' }
}

/** O mesmo, quando a resposta já vem como objeto. */
export function lerObjeto(r: Record<string, unknown>, frase: string, t: Textos): LeituraResposta {
  const duvidas = Array.isArray(r.duvidas) ? r.duvidas.filter((d): d is string => typeof d === 'string' && !!d.trim()).slice(0, 5).map((d) => d.trim().slice(0, 300)) : []
  if (r.desenho != null) { const l = lerDesenhoLivre(r.desenho, frase, t); return 'desenho' in l ? { ...l, duvidas } : l }
  if (typeof r.ligacao === 'string') return lerLigacao(r.ligacao, r.escolha, frase, duvidas)
  if (r.modelo === null || r.modelo === 'nenhum') return { nenhum: true, duvidas }
  const m = modelos.find((x) => x.id === r.modelo)
  if (!m) return { erro: 'modelo', onde: String(r.modelo).slice(0, 60) }
  if ((r.medidas !== undefined && !objeto(r.medidas)) || (r.materiais !== undefined && !objeto(r.materiais))) return { erro: 'ilegivel' }
  const naFrase = medidasDe(frase), id: NomeModelo = m.id
  const i: Interpretacao = { modelo: { valor: id, origem: { tipo: 'ia' } }, medidas: {}, materiais: {}, perguntas: [], faltas: [], porVerificar: [], semUso: [] }
  for (const [k, v] of Object.entries(r.medidas ?? {})) {
    if (v === null) continue
    const limites = limitesDe(id, k as NomeParametro)
    if (!limites) return { erro: 'medida', onde: k.slice(0, 60) }
    if (typeof v !== 'number' || !(v >= limites[0] && v <= limites[1])) return { erro: 'limites', onde: `${k}: ${String(v).slice(0, 20)}`, min: limites[0], max: limites[1] }
    i.medidas[k as NomeParametro] = { valor: v, origem: { tipo: 'ia', ...(naFrase.some((x) => x.mm.includes(v)) ? {} : { duvidosa: true }) } }
  }
  for (const [k, v] of Object.entries(r.materiais ?? {})) {
    if (v === null) continue
    const parte = modeloDe(id).partes.find((p) => p.id === k)
    if (!parte || typeof v !== 'string' || !parte.opcoes.includes(v)) return { erro: 'material', onde: `${k}: ${String(v)}`.slice(0, 80) }
    i.materiais[k as NomeParte] = { valor: v, origem: { tipo: 'ia' } }
  }
  // Medidas da frase que a IA deixou de fora
  const usadas = Object.values(i.medidas).map((x) => x.valor)
  i.faltas = naFrase.filter((x) => !x.mm.some((v) => usadas.includes(v))).map((x) => ({ trecho: frase.normalize('NFC').slice(x.de, x.ate), motivo: 'solto' }))
  return { interpretacao: i, duvidas }
}
