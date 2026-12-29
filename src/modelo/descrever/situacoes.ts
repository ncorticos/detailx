// Lê uma descrição e propõe sempre uma situação do catálogo: o que a frase diz entra, o que não diz fica com o valor de partida.
import type { Textos } from '../../textos/pt'
import { acertar, ajustesDe, criarSituacao, ligacaoDe, LIMITES, serve, todasEscolhas, type Eixo, type Escolha, type NomeEixo, type NomeLigacao, type TipoLigacao } from '../catalogo'
import { pecasDe } from '../pecas'
import type { Documento } from '../tipos'
import { propor, type Falta, type Interpretacao, type Origem } from './interpretacao'
import { corrigida, lerDescricao, lerFachada, medidasDe, mencoesDe, type Leitura } from './regras'

export interface LeituraSituacao {
  ligacao: { valor: NomeLigacao; origem: Origem }
  /** O que foi dito ou escolhido. O resto é o valor de partida. */
  escolha: Partial<Record<NomeEixo, { valor: string; origem: Origem }>>
  faltas: Falta[]; porVerificar: Interpretacao['porVerificar']; semUso: string[]
}
export type LinhaSituacao = { id: NomeEixo; valor: string; opcoes: string[]; origem: Origem }

const ENU = 'garage(m|ns)|caves?|arrecadac(ao|oes)|arrumos|espacos? nao (util|uteis)|zonas? tecnicas?|estacionamentos?|desvao sanitario|caixa de ar ventilada', CASA = 'espacos? (interior(es)?|uteis|util|habitados?)|salas?|quartos?|cozinhas?|lojas?|compartimentos?|zona habitada|interior'
const SOBRE = '(sobre|por cima d[eoa]s?|em cima d[eoa]s?|acima d[eoa]s?)( (o|a|os|as|um|uma|uns|umas))?'
/** Tipos de ligação, do mais específico para o mais geral: vale o primeiro que servir. */
const TIPOS: [NomeLigacao, RegExp][] = [
  ['caixaEstore', /(caixas? de )?(estores?|persianas?)|blackouts?/], ['soleira', /soleiras?/], ['soleira', /(portas?|vaos?|janelas?( de sacada)?|envidracados?|caixilh[a-z]+)\b.*?\b(varandas?|terracos?)|(varandas?|terracos?)\b.*?\b(portas?|vaos?|janelas?|envidracados?|caixilh[a-z]+)|janelas? de sacada|portas?[ -]janelas?/],
  ['cobertura', /beira(l|is|do|dos)\b.*\btelh[a-z]+|telh[a-z]+.*\bbeira(l|is|do|dos)/], ['vao', /peitori(l|s)|ombreiras?|padieiras?|vergas?|caixilh(o|os|aria|arias)|janelas?|vaos?|envidracados?|portas?/], ['coberturaPlatibanda', /platibandas?|acroterios?|muretes?/], ['coberturaContinua', /beira(l|is)|beirad(o|os)|palas?|coberturas? (que )?(continua|avanca|prolonga|sai)[a-z]*|consola da cobertura/],
  ['varandaNaoUtil', new RegExp(`(varandas?|terracos?)\\b.*\\b(${ENU})`)], ['varandaInterior', new RegExp(`(varandas?|terracos?)\\b.*\\b${SOBRE} (${CASA})|terracos? acessive(l|is)`)], ['fachadaVaranda', /varandas?/],
  ['cobertura', /coberturas?|telhados?|terracos?|ultimo piso|desvao|sotaos?|aguas furtadas/], ['sobreNaoUtil', new RegExp(`${SOBRE} (${ENU})|(lajes?|pisos?|pavimentos?|tetos?)\\b.*\\b(${ENU})`)],
  ['naoUtil', new RegExp(`paredes?\\b.*\\b(${ENU}|escadas? comu(m|ns)|caixa de escadas?|patamar)`)], ['recuado', /pisos? que avanca|avanc(a|ado|o|ada)|corpo (balancado|saliente|em consola)|laje em (consola|balanco)|recuad[oa]/], ['sobreExterior', /(sobre|para) o exterior|pilotis|piso vazado|passagem (coberta|exterior)|pavimentos? exterior(es)?|por baixo e exterior/],
  ['sobreNaoUtil', new RegExp(ENU)], ['terreo', /terre[oa]s?|terrenos?|solo|fundac(ao|oes)|sapatas?|massame|enterrad[oa]s?|arranque|embasamento|ensoleiramento/], ['divisoria', /divisorias?|paredes? interior(es)?|paredes? (que )?(separa|entre)[a-z]*/], ['cunhal', /cunha(l|is)|cantos?|esquinas?|pilar(es)?/], ['intermedio', /lajes?|vigas?|entre pisos|pisos? intermedios?|pisos?|pavimentos?/],
]
/** Só o catálogo tem desenhos com isto. */
const SO_NO_CATALOGO = /\blsf\b|aco leve|estrutura (leve )?(de |em )?aco|steel fram[a-z]*|paine(l|is)|\bclt\b|madeira lamelada|estrutura (de |em )?madeira|canhamo|bloco termico|blocos? (de betao (leve )?)?termo-?acusticos?|(paredes?|panos?) dupl[oa]s?|caixas? de ar|intersticial|intercalar|intercalad[oa]|interposto|entre (os )?(dois )?panos|tetos? falsos?|vigas? invertidas?|ombreiras?|telhas?|telhados?|beira(l|is)|palas?|divisorias?|soleiras?/
/** Ainda não há desenho: faz-se o mais parecido e diz-se. */
/** A guarda, a escada e o corrimão têm modelo próprio, mas não entram no desenho de outra ligação. */
const motivoDe = (trecho: string) => (/^(guardas?(?!.*escada)|escadas?|corrim)/i.test(trecho) ? 'aParte' : 'semDesenho') as 'aParte' | 'semDesenho'
const SEM_DESENHO = /(?<!caixas? d[ae]s? )escadas?(?! comu)|corrimaos?|corrimoes|guarda-?corpos?|guardas?( (d[ae]|em|metalicas?)( (vidro|ferro|aco|inox|aluminio|madeira|betao|varanda))?)|rampas?|floreiras?|(fachadas?|paredes?) cortina|fachadas?-cortina|claraboias?|chamines?|lareiras?|piscinas?|elevador(es)?|caleiras?|algeroz(es)?|port(ao|oes)|pergulas?|muros?|pocos? de luz|juntas? de dilatacao|brise-?soleil|lanternins?/

/** «isolamento … por dentro», sem outra coisa pelo meio. */
const isolado = (onde: string) => `isola[a-z]*((?! e | mas | fora| exterior| dentro| interior| reboco)[^.;,]){0,34} (pelo|por|do lado de|do lado|do) (lado )?(${onde})|isolamento (${onde})`
const PAREDE: [string, string][] = [
  ['aco', '\\blsf\\b|aco leve|estrutura (leve )?(de |em )?aco|steel fram[a-z]*|perfis (de )?aco'], ['canhamo', 'canhamo'], ['painel', 'paine(l|is)( sanduiche| de (madeira|poliuretano|clt))?|\\bclt\\b|madeira lamelada( cruzada| colada)?|(estrutura|parede|casa) (de |em )?madeira'], ['termico', 'blocos? termicos?|blocos? (de betao (leve )?)?termo-?acusticos?|termoargila|ytong|betao celular'],
  ['dupla', '(paredes?|panos?|alvenarias?|fachadas?) dupl[oa]s?|dois panos|caixas? de ar|isola[a-z]* (termico )?(intersticial|intercalar|intercalad[oa]|interposto|(no meio|dentro) da (parede|alvenaria)|(entre|no meio) (os |dos )?(dois )?panos)'], ['exterior', `etics|capoto|${isolado('fora|exterior')}`], ['interior', isolado('dentro|interior')], ['betao', 'paredes? (de |em )?betao( armado)?( a vista)?'],
]
const EIXOS: Partial<Record<NomeEixo, [string, string][]>> = {
  parede: PAREDE,
  painel: [['cortica', 'cortica'], ['lamelada', 'clt|lamelada'], ['poliuretano', 'poliuretano|\\bpir\\b|\\bpur\\b|sanduiche'], ['madeira', 'madeira']],
  caixa: [['vazia', '(caixa de ar|dupla) (vazia|sem isolamento)'], ['cheia', '(caixa de ar )?(cheia|preenchida|toda isolada)']], bloco: [['isolado', 'bloco (termico )?com isolamento( incorporado)?|isolamento incorporado']],
  pilar: [['sem', 'sem pilar'], ['continuo', 'pilar isolado (por fora|pelo exterior)|sem interrup[a-z]+'], ['dentro', 'pilar isolado (por dentro|pelo interior)'], ['com', 'pilar(es)?'], ['face', 'pilar(es)?( a face| a vista)?']],
  divisoria: [['leve', 'gesso cartonado|pladur|divisorias? leves?'], ['tijolo', 'tijolo']],
  separacao: [['dupla', 'dupla'], ['dentro', '(por|do lado de) dentro|pelo interior'], ['fora', 'do lado d[ao] [a-z ]+']],
  chao: [['volta', '(ate|por fora) (a|da) (base da )?(fundacao|sapata)'], ['sob', 'isola[a-z]* (por baixo|sob|debaixo) d?[ao] (laje|massame)'], ['sobre', 'isola[a-z]* (termico )?(d[eo]|no|sob o|sob a|por baixo da|sobre a|por cima da) (pavimento|chao|betonilha|laje|massame)( terreo)?|(pavimento|chao|massame)( terreo)? (com isolamento|isolado)'], ['sem', '(pavimento|chao)( terreo)? sem isolamento']],
  pavimento: [['sem', '(pavimento|chao|laje) sem isolamento'], ['fora', 'isola[a-z]* (termico )?(por baixo|debaixo) da laje|isola[a-z]* (termico )?(no|do) teto|teto (da garagem )?(com isolamento|isolado)'], ['dentro', 'isola[a-z]* (termico )?(d[eo]|no|sob o|sob a|por baixo da|sobre a|por cima da) (pavimento|chao|betonilha|laje)|(pavimento|chao) (com isolamento|isolado)']],
  viga: [['invertida', 'vigas? invertidas?'], ['sem', 'sem vigas?'], ['com', 'vigas?']], teto: [['sem', 'sem teto falso'], ['com', 'tetos? falsos?|tetos? suspensos?|teto (em |de )?(pladur|gesso cartonado)']], capoto: [['com', 'capoto|etics|isola[a-z]* (pelo|por) (fora|exterior)']],
  corte: [['sem', 'sem cortes? termicos?'], ['com', 'cortes? termicos?|isokorb']], topo: [['continuo', 'isola[a-z]* continuo'], ['fora', 'topo da laje isolado|isola[a-z]* (no|do) topo( da laje)?|forra (no|do) topo'], ['sem', 'topo da laje sem isolamento']],
  descida: [['para', 'isola[a-z]* (para|acaba|termina|ate) (n?a|em cima da) laje'], ['continuo', 'isola[a-z]* continua']], baixo: [['forra', 'forra|pano de tijolo'], ['betao', 'paredes? de betao']],
  varanda: [['sem', 'varanda sem isolamento'], ['sobre', 'varanda isolada|isola[a-z]* (na|da) varanda']], cobertura: [['dentro', 'isola[a-z]* (termico )?(por baixo da laje|pelo interior|por dentro|no teto)'], ['fora', '(cobertura|plana) invertida|isola[a-z]* (termico )?(por cima|sobre|em cima) d?a (laje|cobertura)']],
  platibanda: [['volta', 'platibanda (toda )?(isolada|forrada)( a toda a volta)?|toda a volta'], ['sem', 'platibanda sem isolamento']], revestimento: [['telha', 'telhas?|telhados?'], ['chapa', 'chapas?|zinco|camarinha']], desvao: [['sem', 'sem desvao'], ['com', 'desvao|sotaos?|telhas?|telhados?']],
  sitio: [['ombreira', 'ombreiras?|em planta'], ['peitoril', 'peitoril']], caixilho: [['afastado', '(afastado|sem tocar)[a-z ]*'], ['contacto', '(encostad[oa]|em contacto|alinhad[oa]|a tocar|junto) (a|ao|com|com o|no) isolamento|sem pontes? termicas?']],
  estore: [['volta', 'caixa( de estore)?( toda)? (isolada|com isolamento)|estore isolado|sem pontes? termicas?']], sob: [['fora', 'parede (em|por) baixo']],
}
/** Se a frase falar disto e o tipo não o tiver, diz-se. */
const DIZER: NomeEixo[] = ['parede', 'viga', 'teto', 'corte', 'desvao', 'revestimento']

const espacos = (t: string) => ' '.repeat(t.length)
const procurar = (s: string, re: RegExp | string) => { for (const m of s.matchAll(new RegExp(re, 'g'))) if (!/[a-z0-9]/.test(s[m.index - 1] ?? ' ') && !/[a-z0-9]/.test(s[m.index + m[0].length] ?? ' ')) return { de: m.index, ate: m.index + m[0].length }; return null }
/** «sem viga» não pede viga. */
const semNegados = (s: string) => s.replace(/(^|[^a-z])sem (tetos? falsos?|caixas? de ar|cortes? termicos?|pontes? termicas?|[a-z]+)/g, espacos)
function preparar(frase: string) {
  const original = frase.normalize('NFC'), { s, pos } = corrigida(original)
  return { s, trecho: (x: { de: number; ate: number }) => original.slice(pos[x.de], pos[x.ate]).trim() }
}
export function tipoDe(frase: string): { id: NomeLigacao; trecho: string } | null {
  const { s, trecho } = preparar(frase), limpo = semNegados(s)
  for (const [id, re] of TIPOS) { const m = procurar(limpo, re); if (m) return { id, trecho: trecho(m) } }
  return null
}
const ajustado = (l: TipoLigacao, e: Escolha): Eixo[] => [...l.eixos(e), ...ajustesDe(l, e)]
const valores = (e: LeituraSituacao['escolha']): Escolha => Object.fromEntries(Object.entries(e).map(([k, v]) => [k, v.valor]))

/** Parede de partida, se a do catálogo não for a que melhor serve à frase: só as coberturas leves são inclinadas. */
const partidaDe = (l: TipoLigacao, s: string): Escolha => (l.id === 'recuado' ? { parede: 'exterior' } : l.id === 'cobertura' && procurar(s, /telhas?|telhados?|inclinad[oa]s?|duas aguas|sotaos?/) ? { parede: 'painel' } : {})
/** `desenhada` é a escolha que já está no desenho, se for uma alteração. */
export function lerSituacaoDescrita(frase: string, l: TipoLigacao, origem: Origem, desenhada?: Escolha): LeituraSituacao {
  const { s, trecho } = preparar(frase), limpo = semNegados(s), base = desenhada ?? {}, usados: string[] = []
  const partida = desenhada ? undefined : partidaDe(l, limpo).parede
  const r: LeituraSituacao = { ligacao: { valor: l.id, origem }, escolha: partida ? { parede: { valor: partida, origem: { tipo: 'partida' } } } : {}, faltas: [], porVerificar: [], semUso: [] }, atual = () => acertar(l, { ...base, ...valores(r.escolha) }), vistos = new Set<NomeEixo>()
  // Umas escolhas abrem outras: repete-se até não haver mais nenhuma por ler
  for (let mudou = true; mudou;) {
    mudou = false
    for (const [k, o] of l.eixos(atual())) {
      if (vistos.has(k)) continue
      vistos.add(k)
      for (const [v, re] of EIXOS[k] ?? []) {
        const m = o.includes(v) ? procurar(re.startsWith('sem ') || v === 'sem' || v === 'vazia' || re.includes('sem ') ? s : limpo, re) : null
        if (!m) continue
        r.escolha[k] = { valor: v, origem: { tipo: 'frase', trecho: trecho(m) } }; usados.push(trecho(m), ...[...limpo.matchAll(new RegExp(re, 'g'))].map((x) => trecho({ de: x.index, ate: x.index + x[0].length }))); mudou = true
        break
      }
      if (mudou) break
    }
  }
  // Um produto só serve nas espessuras em que se vende: tem de estar escolhido antes de se lerem as medidas
  const produto = mencoesDe(frase).find((m) => m.material === 'bloco-termoacustico' || m.material === 'tijolo-termico')
  if (produto && ajustado(l, atual()).some(([k, o]) => k === 'alvenaria' && o.includes(produto.material!))) { const o: Origem = { tipo: 'frase', trecho: trecho(produto) }; r.escolha.alvenaria = { valor: produto.material!, origem: o }; usados.push(o.trecho) }
  const feita = atual(), tem = (k: NomeEixo) => ajustado(l, feita).some(([x]) => x === k)
  for (const k of DIZER) if ((r.escolha[k]?.origem.tipo ?? 'partida') === 'partida' && !(k === 'corte' && l.grupo === 'vaos')) { const m = EIXOS[k]!.filter(([v]) => v !== 'sem' && v !== feita[k] && !(k === 'parede' && v === 'betao')).map(([, re]) => procurar(limpo, re)).find(Boolean); if (m && !usados.some((u) => u.includes(trecho(m)))) { r.faltas.push({ trecho: trecho(m), motivo: 'semOpcao' }); usados.push(trecho(m)) } }
  if (origem.tipo === 'frase') usados.push(origem.trecho)
  const sem = procurar(limpo, SEM_DESENHO)
  if (sem) { r.faltas.unshift({ trecho: trecho(sem), motivo: motivoDe(trecho(sem)) }); usados.push(trecho(sem)) }

  // Medidas e materiais da fachada
  const i = lerFachada(frase, (_, p) => (p === 'isolamento' ? LIMITES('isolamento', feita) : p === 'alvenaria' ? LIMITES('espessura', feita) : p === 'laje' || p === 'betonilha' ? [10, 1000] : null))
  const pôr = (k: NomeEixo, valor: string, o: Origem, material?: string) => {
    const eixo = ajustado(l, atual()).find(([x]) => x === k), t = o.tipo === 'frase' ? o.trecho : ''
    if (eixo && serve(k, eixo[1], valor, feita)) r.escolha[k] = { valor, origem: o }
    else if (material) r.porVerificar.push({ trecho: t, material, ...(/^\d+$/.test(valor) ? { medidas: [+valor] } : {}) })
    else r.faltas.push({ trecho: t, motivo: 'semOpcao' })
  }
  const { alvenaria, isolamento, laje, betonilha } = i.medidas, mat = i.materiais
  // «betão» sozinho é o da estrutura: a parede só é de betão se a frase o disser, ou se for um pedido para a trocar
  if (mat.alvenaria?.valor === 'betao-armado' && !desenhada && !procurar(limpo, /(paredes?|fachadas?|panos?)( (exterior(es)?|d[ea]|da|em|toda|simples|fachada))* betao/)) { r.porVerificar.push({ trecho: (mat.alvenaria.origem as { trecho: string }).trecho, material: 'betao-armado' }); delete mat.alvenaria }
  if (mat.alvenaria && !(l.id === 'cunhal' && feita.parede === 'termico') && !usados.some((u) => u.includes((mat.alvenaria!.origem as { trecho: string }).trecho))) pôr('alvenaria', mat.alvenaria.valor, mat.alvenaria.origem, mat.alvenaria.valor)
  if (mat.isolamento) pôr('isolante', mat.isolamento.valor, mat.isolamento.origem, mat.isolamento.valor)
  if (mat.pavimento) r.porVerificar.push({ trecho: (mat.pavimento.origem as { trecho: string }).trecho, material: mat.pavimento.valor })
  if (alvenaria) pôr('espessura', String(alvenaria.valor), alvenaria.origem, mat.alvenaria?.valor ?? 'tijolo')
  if (isolamento) pôr('isolamento', String(isolamento.valor), isolamento.origem)
  for (const [v, m] of [[laje, 'betao-armado'], [betonilha, 'betonilha']] as const) if (v) r.porVerificar.push({ trecho: (v.origem as { trecho: string }).trecho, material: m, medidas: [v.valor] })
  // O que já entrou por outro caminho não volta a aparecer como falta
  const entrou = (t: string) => usados.some((u) => u.includes(t) || t.includes(u))
  r.faltas.push(...i.faltas.filter((f) => f.motivo !== 'sem' || !entrou(f.trecho)))
  r.porVerificar.push(...i.porVerificar.filter((v) => v.medidas || !entrou(v.trecho)))
  r.semUso = i.semUso.filter((w) => !entrou(w) && !(tem('parede') && procurar(limpo, SO_NO_CATALOGO) && usados.some((u) => u.includes(w))))
  return r
}

export function proporSituacao(i: LeituraSituacao, t: Textos): { doc: Documento; escolha: Escolha; linhas: LinhaSituacao[]; faltas: Falta[] } {
  const l = ligacaoDe(i.ligacao.valor)!, escolha = acertar(l, valores(i.escolha)), doc = criarSituacao(l, escolha, t), partida: Origem = { tipo: 'partida' }
  const materiais = new Set(doc.objetos.flatMap(pecasDe).map((p) => p.materialId)), camadas = doc.objetos.flatMap((o) => (o.tipo === 'elemento' ? o.camadas : []))
  const faltas = i.porVerificar.flatMap(({ trecho, material, medidas: v }): Falta[] => !materiais.has(material) ? [{ trecho, motivo: 'material' }] : v && !camadas.some((c) => c.materialId === material && v.includes(c.espessura)) ? [{ trecho, motivo: 'fixo' }] : [])
  const linhas = ajustado(l, escolha).filter(([k, o]) => o.length > 1 || i.escolha[k]).map(([id, o, inicial = o[0]]): LinhaSituacao => {
    const valor = escolha[id] ?? inicial, dito = i.escolha[id]
    return { id, valor, opcoes: o.includes(valor) ? o : [...o, valor].sort((a, b) => +a - +b), origem: dito?.valor === valor ? dito.origem : partida }
  })
  return { doc, escolha, linhas, faltas: [...i.faltas, ...faltas] }
}

export type LeituraGeral = { situacao: LeituraSituacao } | Leitura
/** Lê a frase e fica com o desenho que melhor lhe serve. Só não propõe nada se a frase não falar de construção. */
export function lerFrase(frase: string, t: Textos): LeituraGeral {
  const r = lerDescricao(frase), { s, trecho } = preparar(frase), limpo = semNegados(s), tipo = tipoDe(frase), so = procurar(limpo, SO_NO_CATALOGO), isolada = EIXOS.parede!.find(([v]) => v === 'interior')![1]
  const sem = procurar(limpo, SEM_DESENHO)
  const modelo = 'interpretacao' in r ? r.interpretacao.modelo.valor : 'qual' in r ? r.qual[0] : undefined
  if (modelo?.startsWith('guarda') || modelo?.startsWith('escada') || modelo?.startsWith('corrimao') || modelo === 'claraboia' || modelo === 'coberturaAjardinada') return r
  if (!sem && modelo?.startsWith('ventilada')) return r
  // «escada em consola»: tirando o que não sei desenhar, não sobra nenhuma ligação
  const resto = sem ? tipoDe(limpo.slice(0, sem.de) + espacos(limpo.slice(sem.de, sem.ate)) + limpo.slice(sem.ate)) ?? (/cobertura/.test(limpo.slice(sem.de, sem.ate)) ? tipo : null) : tipo
  const situacao = resto && tipo ? lerSituacaoDescrita(frase, ligacaoDe(resto.id)!, { tipo: 'frase', trecho: resto.id === tipo.id ? tipo.trecho : resto.trecho }) : null
  if ('interpretacao' in r && !so && !sem) {
    // Os dois sabem desenhar: fica o que deixa menos coisas de fora
    const i = r.interpretacao, perde = (faltas: Falta[], semUso: string[]) => faltas.length * 2 + semUso.length
    return situacao && perde(proporSituacao(situacao, t).faltas, situacao.semUso) < perde(propor(i, t).faltas, i.semUso) ? { situacao } : r
  }
  if (situacao) return { situacao }
  if (so || procurar(limpo, isolada)) return { situacao: lerSituacaoDescrita(frase, ligacaoDe('intermedio')!, { tipo: 'partida' }) }
  if ('interpretacao' in r) return r
  // Sem ligação dita, mas com materiais ou uma parede: fachada e laje, que é a mais corrente
  if (procurar(limpo, /paredes?|fachadas?/) || (!sem && mencoesDe(frase).length)) {
    const p = lerDescricao(frase, 'parede')
    if ('interpretacao' in p) return { interpretacao: { ...p.interpretacao, modelo: { valor: 'parede', origem: { tipo: 'partida' } }, faltas: [...(sem ? [{ trecho: trecho(sem), motivo: motivoDe(trecho(sem)) }] : []), ...p.interpretacao.faltas] } }
  }
  return r
}

/** Lê um pedido de alteração sobre uma situação já desenhada. */
export function alterarSituacao(pedido: string, id: NomeLigacao, atual: Escolha): LeituraSituacao {
  // «troca o tijolo por bloco»: só conta o que vem depois de «por»
  const frase = /(?:troca|substitui|muda)\S*\s.*?\s(?:por|para)\s+(?!\d|os\s+\d)(.+)$/is.exec(pedido)?.[1] ?? pedido
  const l = ligacaoDe(id)!, r = lerSituacaoDescrita(frase, l, { tipo: 'escolha' }, atual), { s } = preparar(frase), medidas = medidasDe(frase)
  const sinal = /(^| )(mais|aumenta[a-z]*|engrossa[a-z]*|acrescenta[a-z]*|sobe) /.test(s) ? 1 : /(^| )(menos|reduz[a-z]*|diminui[a-z]*|tira[a-z]*|baixa[a-z]*) /.test(s) ? -1 : 0
  if (sinal && medidas.length === 1 && !/ (para|ate) (os |uns )?$/.test(s.slice(0, medidas[0].de))) {
    const k: NomeEixo = /tijolo|bloco|alvenaria|pedra|betao/.test(s) ? 'espessura' : 'isolamento', eixo = ajustado(l, atual).find(([x]) => x === k), trecho = frase.trim()
    delete r.escolha[k]; r.faltas = r.faltas.filter((f) => f.motivo !== 'limites' && f.motivo !== 'solto')
    if (!eixo) r.faltas.push({ trecho, motivo: 'semOpcao' })
    else { const antes = +(atual[k] ?? eixo[2] ?? eixo[1][0]), novo = String(antes + sinal * medidas[0].mm[0]), lim = LIMITES(k, atual)!; if (serve(k, eixo[1], novo, atual)) r.escolha[k] = { valor: novo, origem: { tipo: 'frase', trecho } }; else r.faltas.push({ trecho, motivo: 'limites', min: lim[0], max: lim[1] }) }
  }
  return r
}

/** Todos os valores que cada eixo de um tipo pode ter. Para o pedido à IA e para conferir a resposta. */
export function opcoesDe(l: TipoLigacao): Map<NomeEixo, string[]> {
  const r = new Map<NomeEixo, string[]>()
  for (const e of todasEscolhas(l)) for (const [k, o] of ajustado(l, e)) r.set(k, [...new Set([...(r.get(k) ?? []), ...o])])
  return r
}
