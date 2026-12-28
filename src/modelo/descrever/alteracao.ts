// Lê um pedido de alteração a um pormenor já desenhado: «passa o isolamento para 12 cm e troca o EPS por cortiça».
import { material as fichaDe } from '../materiais'
import type { Medidas, NomeParametro, NomeParte, Trocas } from '../modelos'
import type { Atual } from '../modelos/remodelar'
import { limitesDe, modeloDe, type Falta, type Interpretacao, type Motivo, type Origem } from './interpretacao'
import { foraDe, lerDescricao, medidasDe, mencoesDe, simples, type Medida } from './regras'

const MAIS = 'aument|engross|sub[ai]|sob[ea]|alarg|acrescent|adicion|junt', MENOS = 'reduz|diminu|baix[ae]|encolh|estreit|tir[ae]|retir', TIRAR = 'tir[ae]|retir|remov|apag|elimin|acrescent|adicion|junt'
const TROCAR = 'troc|troqu|substitu|mud|pass|convert|alter'
const VERBO = `(${[MAIS, MENOS, TIRAR, TROCAR].join('|')}|poe|ponha|met[ea]|coloc|coloqu|us[ae]|deix|quer|faz|faca)[a-z]*`
const comeca = (s: string, v: string) => new RegExp(`(^|\\s)(${v})[a-z]*(?=\\s)`).test(`${s} `)

interface Frase { texto: string; s: string; verbo: string }
/** Uma frase por alteração. Sem verbo próprio, vale o da anterior: «troca o EPS por cortiça e o tijolo por bloco». */
function separar(original: string): Frase[] {
  const s = simples(original), cortes = [...s.matchAll(new RegExp(`[;\\n]|[.,](?!\\d)|\\s+e\\s+(?=(${VERBO}|mais|menos|[oa]s?)\\s)`, 'g'))]
  let de = 0, verbo = ''
  return [...cortes.map((m) => ({ ate: m.index, seguinte: m.index + m[0].length })), { ate: s.length, seguinte: s.length }].flatMap(({ ate, seguinte }) => {
    const texto = original.slice(de, ate); de = seguinte
    if (!texto.trim()) return []
    const f = simples(texto), v = new RegExp(`(?:^|\\s)(${VERBO})(?=\\s|$)`).exec(f)
    if (v) verbo = v[1]
    return [{ texto, s: f, verbo }]
  })
}
/** Troca um troço por espaços, para as posições não mudarem. */
const tapar = (texto: string, re: RegExp) => { const s = simples(texto); let r = texto; for (const m of s.matchAll(re)) r = r.slice(0, m.index) + ' '.repeat(m[0].length) + r.slice(m.index + m[0].length); return r }

const familia = (m: string) => (m.startsWith('tijolo') ? 'tijolo' : m.startsWith('bloco') ? 'bloco' : m === 'pedra-natural' ? 'pedra' : m)
/** «o tijolo» serve para tijolo maciço; «o tijolo furado» não. */
const condiz = (dito: string, tem?: string) => !!tem && (dito === tem || (familia(dito) === familia(tem) && (dito === 'tijolo' || dito === 'bloco-betao' || dito === 'pedra-natural')))

export function lerAlteracao(frase: string, atual: Atual): Interpretacao {
  const { id } = atual, m = modeloDe(id), original = frase.normalize('NFC')
  const r: Interpretacao = { modelo: { valor: id, origem: { tipo: 'escolha' } }, medidas: {}, materiais: {}, perguntas: [], faltas: [], porVerificar: [], semUso: [] }
  const falta = (trecho: string, motivo: Motivo, mais: Partial<Falta> = {}) => { r.faltas.push({ trecho: trecho.trim(), motivo, ...mais }) }
  const porMedida = (p: NomeParametro, valor: number, origem: Origem, trecho: string) => {
    const l = limitesDe(id, p)
    if (!l) falta(trecho, 'fixo')
    else if (valor < l[0] || valor > l[1]) falta(trecho, 'limites', { min: l[0], max: l[1] })
    else if (r.medidas[p] && r.medidas[p].valor !== valor) falta(trecho, 'repetido')
    else r.medidas[p] = { valor, origem }
  }
  const porMaterial = (p: NomeParte, valor: string, trecho: string) => {
    if (r.materiais[p] && r.materiais[p].valor !== valor) falta(trecho, 'repetido')
    else r.materiais[p] = { valor, origem: { tipo: 'frase', trecho: trecho.trim() } }
  }
  let isolamento = false

  for (const c of separar(original)) {
    const trecho = c.texto.trim(), origem: Origem = { tipo: 'frase', trecho }
    // «… e o da parede para 10»: continua a falar do isolamento
    if (isolamento && /^\s*o\s+d[ao]\s/.test(c.s)) { c.texto = c.texto.replace(/^\s*o\s/i, 'isolamento '); c.s = simples(c.texto) }
    isolamento ||= mencoesDe(c.texto).some((x) => x.palavra?.startsWith('isolamento'))
    const fora = foraDe(c.texto, id)
    if (fora) { falta(fora, 'foraModelo'); continue }

    // Trocas: «troca X por Y», «põe Y em vez de X»
    const vez = /^(.+?)\s(?:em vez d[eoa]s?|no lugar d[eoa]s?)\s(.+)$/.exec(c.s)
    const por = comeca(c.verbo, TROCAR) ? new RegExp(`^(?:.*?(?:${TROCAR})[a-z]*\\s+)?(.+?)\\s(?:por|pel[oa]s?|para)\\s(.+)$`).exec(c.s) : null
    const antes = /^\s*(?:em vez|no lugar) d[eoa]s?\s(.+?)\s(?:quero|poe|usa|mete|coloca|com)\s(.+)$/.exec(c.s), ser = /^(.+?)\s(?:passa|muda)[a-z]* (?:a ser|para)\s(.+)$/.exec(c.s)
    const troca = antes ?? ser ?? por
    const [velho, novo] = vez && !antes ? [vez[2], vez[1]] : troca ? [troca[1], troca[2]] : ['', '']
    const nv = novo ? mencoesDe(novo) : [], destino = nv.find((x) => x.material)?.material
    if (destino && mencoesDe(velho).length && !medidasDe(velho).length) {
      const mv = mencoesDe(velho), mat = mv.find((x) => x.material)?.material, pal = mv.find((x) => x.palavra)?.palavra
      const xpsFixo = pal === 'isolamentoCobertura' || pal === 'isolamentoPavimento'
      const parte = xpsFixo ? undefined : m.partes.find((p) => (mat ? condiz(mat, atual.materiais[p.id]) : pal?.startsWith('isolamento') ? p.id === 'isolamento' : pal === 'pavimento' ? p.id === 'pavimento' : (pal === 'alvenaria' || pal === 'parede') && p.id === 'alvenaria'))
      if (!parte) { const ausente = !!mat && !atual.tem.some((x) => condiz(mat, x)); falta(ausente ? velho : trecho, ausente ? 'ausente' : 'naoMuda'); continue }
      const certo = parte.id === 'alvenaria' && destino === 'pedra-natural' ? 'pedra' : destino
      if (!parte.opcoes.includes(certo)) { falta(trecho, 'material'); continue }
      porMaterial(parte.id, certo, trecho)
      const medidas = medidasDe(novo)
      if (medidas.length > 1) falta(trecho, 'solto')
      else if (medidas.length) {
        if (parte.id === 'pavimento') falta(trecho, 'fixo')
        else { const l = limitesDe(id, parte.id), x = medidas[0]; porMedida(parte.id, x.mm.find((v) => l && v >= l[0] && v <= l[1]) ?? x.mm[0], origem, trecho) }
      }
      const outros = nv.filter((x) => x.material && x.material !== destino)
      for (const o of outros) falta(novo.slice(o.de, o.ate), 'repetido')
      continue
    }

    // «de 8 para 12 cm»: conta só o valor novo
    const N = '\\d+(?:[.,]\\d+)?\\s*(?:mm|cm|m)?'
    let texto = tapar(c.texto, new RegExp(`(?<![a-z0-9])(?:de|dos|das)\\s+${N}\\s+(?=(?:para|a)\\s+(?:os\\s+)?\\d)`, 'g'))
    const medidas = medidasDe(texto), s = simples(texto)
    const sinal = medidas.length !== 1 ? 0 : relativo(s, medidas[0], c.verbo)
    if (!sinal && comeca(c.verbo, TIRAR) && !/\spara\s/.test(s)) { falta(trecho, 'acrescentar'); continue }
    texto = tapar(texto, new RegExp(`(?<![a-z0-9])(?:${VERBO})(?![a-z0-9])`, 'g'))

    if (sinal) {
      // Experimenta o valor atual de cada medida no lugar do número: a que servir é a pedida
      const x = medidas[0], limpo = simples(tapar(texto, /(?<![a-z0-9])(mais|menos|a mais|a menos|outros?|outras?)(?![a-z0-9])/g))
      const candidatos = new Set<NomeParametro>()
      let dito: Interpretacao | null = null
      for (const p of m.parametros) {
        const valor = atual.medidas[p.id] ?? p.inicial
        const l = lerDescricao(`${limpo.slice(0, x.de)}${valor} mm${limpo.slice(x.ate).replace(/^\s+(ao|aos|as?)\s+(?=[a-z])/, ' da ')}`, id)
        if (!('interpretacao' in l)) continue
        const i = l.interpretacao, qual = i.perguntas.find((q) => q.tipo === 'qualIsolamento')
        if (i.medidas[p.id]?.valor === valor || (qual?.tipo === 'qualIsolamento' && qual.opcoes.some((o) => o.parametro === p.id))) { candidatos.add(p.id); dito = i }
      }
      if (comeca(c.verbo, 'alarg|estreit') && candidatos.has('sapataLargura')) candidatos.delete('sapataAltura')
      if ((id === 'cobertura' || id === 'coberturaAjardinada' || id === 'ventiladaTopo') && candidatos.has('isolamentoCobertura') && soIsolamento(texto)) candidatos.add('isolamento')
      const mats = Object.entries(dito?.materiais ?? {}) as [NomeParte, { valor: string }][], errado = mats.find(([p, v]) => !condiz(v.valor, atual.materiais[p]))
      if (errado) { falta(fichaDe(errado[1].valor, []).nome, 'ausente'); continue }
      if (!candidatos.size) { falta(trecho, comeca(c.verbo, TIRAR) ? 'acrescentar' : mencoesDe(texto).length ? 'naoMuda' : 'solto'); continue }
      const opcoes = [...candidatos].map((p) => ({ parametro: p, valor: Math.round(((atual.medidas[p] ?? 0) + sinal * x.mm[0]) * 10) / 10 }))
      if (opcoes.length === 1) porMedida(opcoes[0].parametro, opcoes[0].valor, origem, trecho)
      else {
        const cabem = opcoes.filter((o) => { const l = limitesDe(id, o.parametro)!; return o.valor >= l[0] && o.valor <= l[1] })
        if (cabem.length) r.perguntas.push({ tipo: 'qualIsolamento', opcoes: cabem }); else falta(trecho, 'solto')
      }
      if (dito) r.semUso.push(...dito.semUso)
      continue
    }

    const l = lerDescricao(texto, id)
    if (!('interpretacao' in l)) continue
    const i = l.interpretacao, usados = Object.values(i.medidas).map((v) => (v.origem.tipo === 'frase' ? v.origem.trecho : ''))
    // «passa o tijolo para 15 cm» fala do que lá está; «tijolo de 15» pede tijolo
    let ausente = false
    for (const [p, v] of Object.entries(i.materiais) as [NomeParte, { valor: string; origem: Origem }][]) {
      const dito = v.origem.tipo === 'frase' ? v.origem.trecho : '', onde = simples(texto).indexOf(simples(dito))
      const referido = medidas.length > 0 && /(^|\s)(o|a|os|as|d[oa]s?|n[oa]s?)\s+$/.test(simples(texto).slice(0, onde)) && /(^|\s)(para|com|a|em|tem|ter)\s/.test(simples(texto).slice(onde + dito.length))
      if (referido && !condiz(v.valor, atual.materiais[p])) { falta(dito, 'ausente'); ausente = true }
      else if (!referido && !(medidas.length && condiz(v.valor, atual.materiais[p]))) porMaterial(p, v.valor, dito)
    }
    if (!ausente) for (const [p, v] of Object.entries(i.medidas) as [NomeParametro, { valor: number; origem: Origem }][]) {
      const parede = limitesDe(id, 'isolamento')
      if ((id === 'cobertura' || id === 'coberturaAjardinada' || id === 'ventiladaTopo') && p === 'isolamentoCobertura' && soIsolamento(texto) && parede && v.valor >= parede[0] && v.valor <= parede[1]) r.perguntas.push({ tipo: 'qualIsolamento', opcoes: [{ parametro: p, valor: v.valor }, { parametro: 'isolamento', valor: v.valor }] })
      else porMedida(p, v.valor, v.origem, v.origem.tipo === 'frase' ? v.origem.trecho : trecho)
    }
    r.perguntas.push(...i.perguntas.filter((q) => q.tipo === 'qualIsolamento'))
    r.faltas.push(...i.faltas)
    for (const v of i.porVerificar) if (!usados.some((u) => u.includes(v.trecho)) && !r.faltas.some((f) => f.trecho === v.trecho)) falta(v.trecho, 'naoMuda')
    const servidas = [...Object.keys(i.medidas), ...Object.keys(i.materiais)].map((k) => k.slice(0, 6))
    for (const x of i.semValor ?? []) if (!servidas.includes(simples(x).slice(0, 6))) falta(x, 'semValor')
    r.semUso.push(...i.semUso)
  }
  r.semUso = [...new Set(r.semUso)]
  return r
}

/** 1 para somar, -1 para tirar, 0 se o número é o valor final. */
function relativo(s: string, x: Medida, verbo: string): 1 | -1 | 0 {
  const antes = s.slice(0, x.de), depois = s.slice(x.ate)
  if (/(^|\s)mais\s+(uns\s+)?$/.test(antes) || /^\s*(a )?mais(\s|$)/.test(depois)) return 1
  if (/(^|\s)menos\s+(uns\s+)?$/.test(antes) || /^\s*(a )?menos(\s|$)/.test(depois)) return -1
  if (/(^|\s)(para|ate)\s+(os\s+|uns\s+)?$/.test(antes)) return 0
  return comeca(verbo, MAIS) ? 1 : comeca(verbo, MENOS) ? -1 : 0
}
/** Diz «isolamento» sem dizer de que material nem de onde. */
const soIsolamento = (texto: string) => { const l = mencoesDe(texto); return l.some((x) => x.palavra === 'isolamento') && !l.some((x) => x.material || (x.palavra !== 'isolamento' && x.palavra !== 'laje')) }

export interface Troco { tipo: 'medida' | 'material'; id: NomeParametro | NomeParte; antes: number | string; depois: number | string; duvidosa: boolean }
/** Só o que fica diferente do que está desenhado. */
export function diferencas(i: Interpretacao, atual: Atual): { linhas: Troco[]; medidas: Medidas; materiais: Trocas } {
  const m = modeloDe(atual.id), linhas: Troco[] = [], medidas: Medidas = {}, materiais: Trocas = {}
  const duvida = (o: Origem) => o.tipo === 'ia' && !!o.duvidosa
  for (const p of m.partes) { const v = i.materiais[p.id], antes = atual.materiais[p.id] ?? p.inicial; if (v && v.valor !== antes) { materiais[p.id] = v.valor; linhas.push({ tipo: 'material', id: p.id, antes, depois: v.valor, duvidosa: duvida(v.origem) }) } }
  for (const p of m.parametros) { const v = i.medidas[p.id], antes = atual.medidas[p.id] ?? p.inicial; if (v && v.valor !== antes) { medidas[p.id] = v.valor; linhas.push({ tipo: 'medida', id: p.id, antes, depois: v.valor, duvidosa: duvida(v.origem) }) } }
  return { linhas, medidas, materiais }
}
/** Uma IA devolve o valor final: «mais 2 cm» sobre 80 dá 100, e o 100 não está na frase. */
export function conferirIA(i: Interpretacao, frase: string, atual: Atual): Interpretacao {
  const ditas = medidasDe(frase), passos: number[] = []
  const medidas = Object.fromEntries(Object.entries(i.medidas).map(([k, v]) => {
    const antes = atual.medidas[k as NomeParametro] ?? 0, passo = Math.abs(v.valor - antes), certo = v.valor === antes || ditas.some((x) => x.mm.includes(v.valor) || x.mm.includes(passo))
    passos.push(v.valor, antes, passo)
    return [k, { valor: v.valor, origem: { tipo: 'ia', ...(certo ? {} : { duvidosa: true }) } as Origem }]
  }))
  return { ...i, medidas, faltas: ditas.filter((x) => !x.mm.some((v) => passos.includes(v))).map((x) => ({ trecho: frase.normalize('NFC').slice(x.de, x.ate), motivo: 'solto' })) }
}
