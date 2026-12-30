// Passa um pedido escrito em inglês para as palavras portuguesas que as regras conhecem, e guarda de onde veio cada uma.
import { simplificar } from '../materiais'
import type { Falta } from './interpretacao'

/** Um «f:» antes da palavra diz que é feminina, para «the slab» dar «a laje». */
const PALAVRAS: Record<string, string> = {
  // Verbos
  'change|set|make|turn': 'passa', 'replace|swap|substitute|exchange|switch': 'troca', 'raise|increase|heighten|enlarge': 'sobe', 'lower|reduce|decrease|shorten': 'reduz', 'widen': 'alarga', 'narrow': 'estreita', 'thicken': 'engrossa', 'thin': 'reduz',
  'put|place|use|want': 'põe', 'add': 'põe', 'remove|delete|take away|take out': 'tira', 'keep': 'deixa',
  // Ligações
  'instead of|in place of|rather than': 'em vez de', 'in front of': 'à frente de', 'to|into|as': 'para', 'with': 'com', 'and': 'e', 'of|from': 'de', 'in|on|at|inside of': 'em', 'by': '', 'without|no': 'sem', 'more|extra|additional|thicker|higher|wider|taller': 'mais', 'less|thinner|narrower|shorter': 'menos', 'than now|than it is': '', 'an': 'um', 'the': 'o', 'please': '', 'should be|must be|is|be': 'com', 'under|below|underneath|beneath': 'por baixo de', 'above|on top of|over': 'por cima de',
  'on the outside|outside|externally': 'por fora', 'on the inside|inside|internally': 'por dentro', 'thick|deep|long': '', 'thickness': 'espessura', 'wide': 'de largura', 'high|tall': 'de altura', 'only|just': 'só', 'not': 'não', 'all around': 'a toda a volta',
  // Isolamento
  'roof insulation|insulation (?:of|on|in) the roof|insulation above the slab': 'isolamento da cobertura', '(?:ground )?floor insulation|insulation (?:of|in|under) the (?:ground )?floor|slab insulation': 'isolamento do pavimento', '(?:exterior |outside )?wall insulation|facade insulation|insulation (?:of|on) the (?:wall|facade)': 'isolamento da parede', 'curb insulation|insulation of the curb': 'isolamento do murete', 'parapet insulation': 'isolamento da platibanda', 'insulation|insulating layer|insulating': 'isolamento', 'insulated': 'isolada',
  // Medidas e peças
  '(?:tread|step|board) thickness|thickness of the (?:treads?|steps?|boards?)': 'f:espessura dos cobertores', 'treads?(?: depth| width)?|going|step depth|run': 'cobertor', 'risers?(?: height)?|step height|rise': 'espelho', 'waist(?: slab)?|stair slab|throat': 'f:garganta', 'stringers?(?: height| depth)?': 'f:perna', '(?:steel )?plates?(?: thickness)?|(?:steel )?sheets?': 'f:chapa', '(?:handrail|railing|guardrail|guard) height|height of the (?:handrail|railing|guardrail)': 'f:altura do corrimão', 'handrails?': 'corrimão', 'clearance|distance (?:to|from) the wall|gap to the wall': 'afastamento', 'diameter(?: of the handrail)?': 'diâmetro',
  'footings?(?: width)?|foundations?': 'f:sapata', 'height of the footing|footing height|footing depth': 'f:altura da sapata', 'parapet(?: wall)?(?: height)?|height of the parapet': 'f:platibanda', 'curbs?(?: height)?|kerbs?|upstands?': 'murete', 'overhang|projection': 'balanço', 'slabs?': 'f:laje', 'slab edge': 'topo da laje', 'screeds?|leveling layer|topping': 'f:betonilha', 'air (?:gap|space|cavity)|ventilated cavity|cavity': 'f:caixa de ar', 'soil(?: layer)?|topsoil|substrate|growing medium': 'f:terra', 'height': 'f:altura', 'width': 'f:largura',
  'thermal breaks?': 'corte térmico', 'thermal bridges?': 'f:ponte térmica', 'walls?': 'f:parede', 'facades?': 'f:fachada', 'masonry|block ?work|brick ?work': 'f:alvenaria', 'roofs?': 'f:cobertura', '(?:ground )?floors?|flooring|floor finish': 'pavimento', 'balcon(?:y|ies)': 'f:varanda', 'columns?': 'pilar', 'beams?': 'f:viga', 'steps?': 'degrau', 'stairs?|staircase|stairway': 'f:escada', 'railings?|guardrails?|guards?|balustrades?': 'f:guarda',
  'upstand beams?|inverted beams?': 'f:viga invertida', '(?:suspended|dropped|false) ceilings?': 'teto falso', 'ceilings?': 'teto', 'attics?|lofts?': 'desvão', 'cavity walls?|double walls?': 'f:parede dupla', 'exterior insulation|external insulation|etics|eifs': 'isolamento pelo exterior', 'interior insulation|internal insulation': 'isolamento pelo interior', 'light steel framing|light gauge steel|steel framing|lsf': 'aço leve', 'sills?': 'peitoril', 'jambs?': 'f:ombreira', 'lintels?': 'f:padieira', 'windows?': 'f:janela', 'doors?': 'f:porta', 'roller shutter box|shutter box': 'f:caixa de estore', 'unconditioned space': 'espaço não útil', 'garage': 'f:garagem', 'basement': 'f:cave',
  // Materiais
  '(?:expanded )?cork(?: board)?': 'f:cortiça', 'expanded polystyrene': 'poliestireno expandido', 'extruded polystyrene': 'poliestireno extrudido', 'polyisocyanurate|polyiso': 'poliisocianurato', 'mineral wool|rock ?wool|stone wool|glass wool|fiberglass': 'f:lã mineral', 'wood fib(?:er|re)(?: board)?': 'f:fibra de madeira',
  'thermal bricks?|thermal clay bricks?': 'tijolo térmico', 'solid (?:clay )?bricks?': 'tijolo maciço', '(?:hollow )?(?:clay )?bricks?(?: walls?)?': 'tijolo', 'thermal[- ]acoustic (?:lightweight )?blocks?': 'bloco termoacústico', 'thermal (?:lightweight )?blocks?': 'bloco térmico', 'light(?:weight)? (?:concrete )?blocks?': 'bloco leve', '(?:concrete|cement|cinder) blocks?|cmu|blocks?': 'bloco de betão', '(?:natural )?stone|granite|marble|limestone': 'f:pedra', 'hemp(?:crete)?(?: blocks?)?': 'cânhamo',
  'light(?:weight)? concrete': 'betão leve', '(?:reinforced )?concrete': 'betão', 'cross[- ]laminated timber': 'clt', 'glulam|glued laminated timber': 'f:madeira lamelada', 'gravel': 'f:brita', 'ceramic tiles?|ceramic|tiles?': 'cerâmico', 'roof tiles?|clay tiles?': 'f:telha', 'solid wood|hardwood|timber|wood(?:en)?': 'f:madeira', 'plywood': 'contraplacado', 'gypsum board|drywall|plasterboard': 'gesso cartonado', 'plaster|render|stucco': 'reboco', 'alumin(?:i)?um': 'alumínio', 'zinc': 'zinco', 'stainless steel': 'aço inox', 'steel|metal': 'aço', 'glass': 'vidro', 'laminated': 'laminado', 'tempered': 'temperado', 'layers?': 'f:camada',
  // Números e unidades
  'millimet(?:er|re)s?': 'mm', 'centimet(?:er|re)s?': 'cm', 'met(?:er|re)s?': 'm', 'one': 'um', 'two': 'dois', 'three': 'três', 'four': 'quatro', 'five': 'cinco', 'six': 'seis', 'seven': 'sete', 'eight': 'oito', 'nine': 'nove', 'ten': 'dez', 'twelve': 'doze', 'fifteen': 'quinze', 'twenty': 'vinte',
}
const ENTRADAS = Object.entries(PALAVRAS).map(([de, para]) => ({ re: new RegExp(`(?:${de})(?![\\p{L}\\d])`, 'iuy'), para }))
/** Palavras que não existem em português: sem nenhuma, a frase já está em português e não se mexe. */
const E_INGLES = /(?<!\p{L})(?:the|to|with|of|and|change|set|make|replace|swap|raise|lower|widen|add|remove|more|less|increase|reduce|insulation|brick|cork|slab|wall|roof|screed|glass|concrete)(?!\p{L})/iu

export interface Traduzida { pt: string; /** Passa um troço da frase portuguesa para o que a pessoa escreveu. */ original(trecho: string): string }
export function paraPortugues(frase: string): Traduzida {
  frase = frase.normalize('NFC')
  if (!E_INGLES.test(frase)) return { pt: frase, original: (s) => s }
  const partes: { texto: string; de: number; ate: number; fem: boolean }[] = []
  let i = 0, troca = false
  while (i < frase.length) {
    const letra = /\p{L}/u.test(frase[i]) && !/\p{L}/u.test(frase[i - 1] ?? ' ')
    // Vale a entrada mais comprida: «floor insulation» antes de «floor»
    let melhor: { n: number; para: string } | null = null
    if (letra) for (const { re, para } of ENTRADAS) { re.lastIndex = i; const m = re.exec(frase); if (m && m[0].length > (melhor?.n ?? 0)) melhor = { n: m[0].length, para } }
    const n = melhor?.n ?? (letra ? /^\p{L}+/u.exec(frase.slice(i))![0].length : 1), dito = frase.slice(i, i + n)
    let texto = melhor ? melhor.para : dito
    if (texto === 'troca') troca = true
    else if (/^[.;\n]$/.test(dito) && !/\d/.test(frase[i + 1] ?? '')) troca = false
    else if (troca && /^(with|by|for|to)$/i.test(dito)) { texto = 'por'; troca = false }
    partes.push({ texto: texto.replace(/^f:/, ''), de: i, ate: i + n, fem: texto.startsWith('f:') })
    i += n
  }
  const cheias = partes.filter((p) => p.texto && !/^\s+$/.test(p.texto))
  cheias.forEach((p, k) => { if (/^the$/i.test(frase.slice(p.de, p.ate))) p.texto = cheias[k + 1]?.fem ? 'a' : 'o' })
  // «de o» junta-se em «do», «em a» em «na»
  for (let k = 0; k + 1 < cheias.length; k++) {
    const a = cheias[k], b = cheias[k + 1], prep = /(^|\s)(de|em)$/.exec(a.texto)
    if (prep && /^[oa]$/.test(b.texto) && /^the$/i.test(frase.slice(b.de, b.ate))) { a.texto = a.texto.slice(0, a.texto.length - 2) + (prep[2] === 'de' ? 'd' : 'n') + b.texto; a.ate = b.ate; cheias.splice(k + 1, 1) }
  }
  let pt = ''
  const mapa = cheias.map((p, k) => {
    if (k && !/^[.,;:!?)]/.test(p.texto) && (cheias[k - 1].ate < p.de)) pt += ' '
    const inicio = pt.length
    pt += p.texto
    return { inicio, fim: pt.length, de: p.de, ate: p.ate }
  })
  const s = simplificar(pt)
  return {
    pt,
    original(trecho) {
      const em = s.indexOf(simplificar(trecho.trim()))
      if (em < 0 || !trecho.trim()) return trecho
      const tocadas = mapa.filter((m) => m.fim > em && m.inicio < em + trecho.trim().length)
      return tocadas.length ? frase.slice(tocadas[0].de, tocadas[tocadas.length - 1].ate) : trecho
    },
  }
}
/** O que ficou por fazer, nas palavras da pessoa. */
export const comoEscrito = <T extends { faltas: Falta[]; semUso: string[] }>(i: T, { original }: Traduzida): T =>
  ({ ...i, faltas: i.faltas.map((f) => ({ ...f, trecho: original(f.trecho) })), semUso: i.semUso.map(original) })
