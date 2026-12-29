// Vocabulário português das regras que leem descrições. Sem acentos e em minúsculas, como fica o texto depois de `simplificar`.
import type { NomeModelo } from '../modelos'

/** Pontes térmicas com modelo próprio. Valem mais do que `FORA`, que tem algumas das mesmas palavras. */
export const PONTES: [NomeModelo, RegExp][] = [
  ['pilar', /pilar(es)?/g], ['viga', /vigas?/g], ['varanda', /varandas?/g], ['estore', /(caixas? de )?estores?/g],
  ['pavimento', /espacos? nao (util|uteis)|sobre (a |uma )?(garage(m|ns)|caves?)/g], ['platibanda', /platibandas? (em|de) betao( armado)?/g],
]
export const VENTILADA = /(fachadas?|paredes?)( (exterior(es)?|em|de|com))*( (pedra|granito|marmore|calcario|tijolo))? ventiladas?|(fachadas?|paredes?) (com |de )?(uma )?caixa de ar (muito )?ventilada|revestimento ventilado/g
/** Cobertura ajardinada, também dita verde. */
export const AJARDINADA = /(coberturas?|telhados?|terracos?)( (planas?|invertidas?|extensivas?))*( em)? (ajardinad[oa]s?|verdes?|com (jardim|relva|plantas|vegetacao))( (extensiv|intensiv|invertid)[oa]s?)?|jardi(m|ns) (na|sobre a|em) (cobertura|laje)/g
/** Guarda de varanda. A de uma escada tem modelos próprios. */
export const GUARDA = /guarda-?corpos?|guardas?( metalicas?)?( (d[ae]|em|na|para)( a)?( (vidro|ferro|aco|inox|aluminio|madeira|betao|varandas?))?)?( (d[ae]|em|na)( (vidro|varandas?))?)?/g
export const GUARDAS: [NomeModelo, RegExp][] = [
  ['guardaFrente', /(a|na|pela|de|por) (face|frente)( da (laje|varanda))?|fixacao (frontal|lateral)|topo da laje|sem furar|bordo da laje|de lado/g], ['guardaTopo', /(por|em) cima( da (laje|varanda))?|sobre a (laje|varanda)|(no|ao) (pavimento|chao)|chapa de base/g],
]
/** Escada interior. A parede ou a porta de uma caixa de escada não são a escada. */
export const ESCADA = /escadas?( interior(es)?)?|lancos?( d[ae] escadas?)?|degraus?/g
/** A escada toda de madeira. «Degraus de madeira» pode ser só o forro de uma escada de betão. */
export const ESCADA_MADEIRA = /(escadas?|lancos?)( interior(es)?)?( (toda|feita))? (de|em) madeira/
export const ESCADA_METALICA = /(escadas?|lancos?)( interior(es)?)?( (toda|feita))? (metalicas?|(de|em) (aco|ferro|metal|chapa( de aco)?))/g
/** Guarda do patamar: tem um só desenho, o corte pela frente da laje. */
export const GUARDA_PATAMAR = /(n[oa]s?|d[oa]s?|de|em|ao|pelo) patamar(es)?( superior(es)?)?|(a|pela|na) frente da laje/g
/** Na guarda só conta «escada de madeira»: em «guarda da escada em madeira», a madeira é a da guarda. */
export const GUARDA_MADEIRA = /(escadas?|lancos?)( interior(es)?)? de madeira/g
export const GUARDA_METALICA = /(escadas?|lancos?)( interior(es)?)? (metalicas?|de (aco|ferro|metal|chapa))/g
export const NAO_ESCADA = /(paredes?|fachadas?|portas?|janelas?|caixas?|guardas?|guarda-?corpos?|corrima(o|os)|corrimoes)\b.*escadas?|escadas? comu(m|ns)|escadas? (rolantes?|exterior(es)?)|rampas?/
export const ESCADAS: [NomeModelo, RegExp][] = [
  ['escadaArranque', /arranque|primeiros? degraus?|inicio|base|em baixo|(pe|parte de baixo) da escada/g], ['escadaChegada', /chegada|ultimos? degraus?|topo|cimo|em cima|parte de cima|patamar( superior)?/g],
]
/** Guarda de escada: com estas palavras, é o corte pela fixação. */
export const GUARDA_CORTE = /suportes?|fixac(ao|oes)|fixad[oa]s?|cortes?(?! termicos?)|chumbador(es)?|(de lado|a face)( d[oa] (lanco|escada))?/g
/** Corrimão de escada. Com «parede» ou «suporte», é o corte pela fixação. */
export const CORRIMAO = /corrima(o|os)|corrimoes/g
export const CORRIMAOS: [NomeModelo, RegExp][] = [
  ['corrimaoParede', /(n?a |a |da )?paredes?|suportes?|fixac(ao|oes)|fixad[oa]s?|bracos?/g], ['corrimaoEscada', /(d[ae]s? |n[ao] |ao longo da )?(escadas?|lancos?)|degraus?/g],
]
export const CLARABOIA = /claraboias?|lanternins?/g
/** Remates da fachada ventilada, quando a frase fala dela. */
export const REMATES: [NomeModelo[], RegExp][] = [
  [['ventiladaTopo'], /platibandas?|topo(?! da laje)|coroamento|capeamento|rufo|coberturas?/g], [['ventiladaArranque'], /arranque|embasamento|fundac(ao|oes)|sapatas?|terreno|(pavimento|chao|piso) terreo/g],
  [['ventiladaPeitoril'], /peitor(il|is)/g], [['ventiladaPadieira'], /padieiras?|vergas?/g], [['ventiladaOmbreira'], /ombreiras?/g], [['ventiladaPeitoril', 'ventiladaPadieira', 'ventiladaOmbreira'], /janelas?|vaos?|caixilh(o|os|aria|arias)/g],
]
/** Palavras que identificam o pormenor. «parede» só decide quando não há outra mais específica. */
export const MODELOS: [NomeModelo, RegExp][] = [
  ['banho', /casas? de banho|duches?|poliban|chuveiros?|base de chuveiro|instalacao sanitaria/g],
  ['fundacao', /sapatas?|fundac(ao|oes)|pavimento terreo|massame|arranque d[ae]s? paredes?|(no|ao|com o|sobre o) (terreno|solo)|chao terreo|pavimento do res[ -]do[ -]chao/g],
  ['cobertura', /coberturas?|topo do edificio|remate superior|terracos?|platibandas?|acroterio/g],
  ['caixilho', /peitori(l|s)|parapeito da janela|(do|no) vao|caixilh(o|os|aria)|janelas?/g],
  ['ventilada', VENTILADA],
  ['parede', /paredes?|fachadas?|capoto|etics|topo da laje/g],
  ...PONTES,
]
/** O que ainda não há modelo para desenhar. */
export const FORA = /corrima(o|os)|rampas?|floreiras?|poco de luz|estores?|palas?|guardas? (de|da)|juntas? de dilatacao|port(ao|oes)|pergulas?|isolamentos?( termicos?)? (pelo |por |no |do lado )?(interior|dentro)|divisorias?|paredes? (interior(es)?|divisorias?|duplas?|entre|que separa)|caixas? de ar|coberturas? inclinadas?|varandas?|escadas?|(?<!sem )degraus?|telhados?|claraboias?|chamines?|lareiras?|piscinas?|muros?|caves?|portas?|soleiras?|elevador(es)?|paredes? cortina|fachadas? cortina|caleiras?|algeroz(es)?|vigas?|pilar(es)?|tetos? falsos?/

export type Palavra = 'isolamentoParede' | 'isolamentoCobertura' | 'isolamentoPavimento' | 'isolamento' | 'alvenaria' | 'parede' | 'laje' | 'sapata' | 'platibanda' | 'largura' | 'altura' | 'balanco' | 'pavimento' | 'cobertura' | 'corteTermico' | 'caixaAr' | 'terra' | 'espelho' | 'cobertor' | 'garganta' | 'degrau' | 'murete' | 'prancha' | 'perna' | 'chapa' | 'diametro' | 'afastamento' | 'isolamentoMurete'
const ISOL = 'isolamentos?( termicos?)?( exterior| pelo exterior)?'
export const PALAVRAS: [Palavra, RegExp][] = [
  ['isolamentoParede', new RegExp(`(${ISOL}|isolantes?) (d[ae] |na |das |nas |por fora da )?(paredes?|fachadas?|platibanda)|(paredes?|fachadas?) (exterior )?((com|tem|leva|de) )?(o |um )?(isolad[oa]s?|${ISOL})|capoto|etics`, 'g')],
  ['isolamentoCobertura', new RegExp(`(${ISOL}|isolantes?) (d[ae] |na )?cobertura|coberturas? isoladas?|(${ISOL}|isolantes?) (sobre|por cima|em cima) (d?[ao] )?(laje( de cobertura)?|tela|impermeabilizacao)`, 'g')],
  ['isolamentoPavimento', new RegExp(`(${ISOL}|isolantes?) (d[oe] |no )?(pavimento|chao|massame)( terreo)?|(pavimento|chao)( terreo)? isolado|(${ISOL}|isolantes?) (sob|por baixo|debaixo) (d?[ao] )?(chao|pavimento|massame|laje|betonilha)( terre[oa])?`, 'g')],
  ['isolamentoMurete', new RegExp(`(${ISOL}|isolantes?) (d[eo] |no )?muretes?`, 'g')], ['murete', /(altura d[eo] )?muretes?/g],
  ['isolamento', new RegExp(`${ISOL}|isolantes?|isolad[oa]s?`, 'g')],
  ['alvenaria', /((parede|pano) de )?alvenarias?/g], ['parede', /paredes?|fachadas?/g], ['laje', /lajes?( de piso| macica| intermedia)?/g], ['sapata', /sapatas?/g], ['platibanda', /platibandas?|(altura ((da )?platibanda )?)?acima (da )?brita|altura (da )?platibanda/g],
  ['largura', /largura( da sapata)?|largo/g], ['altura', /altura( (da sapata|do corrimao))?|alto/g], ['prancha', /(espessura|grossura) d[eo]s? (cobertor(es)?|degraus?|pranchas?)|pranchas?/g], ['chapa', /(espessura d[ae]s? )?chapas?( (dobradas?|quinadas?|de aco))*/g], ['perna', /(altura d[ae]s? )?(pernas?|longarinas?)/g], ['diametro', /diametro( do corrimao)?/g], ['afastamento', /afastamento( (a|da) parede)?|afastad[oa]s?( (a|da) parede)?|folga( (a|ate a) parede)?/g], ['balanco', /balanco( (d[ae] )?(pedra|peitoril|capeamento))?|saliencia( da pedra)?|(pedra|peitoril|capeamento) (salientes?|a sair|sai)/g], ['pavimento', /pavimento( terreo)?|chao( terreo)?|piso/g], ['cobertura', /cobertura/g], ['corteTermico', /cortes? termicos?/g], ['espelho', /espelhos?( d[eo]s? degraus?)?|altura d[eo]s? (degraus?|espelhos?)/g], ['cobertor', /cobertor(es)?( d[eo]s? degraus?)?|(largura|profundidade) d[eo]s? (degraus?|cobertor(es)?)/g], ['garganta', /garganta( da escada)?|laje da escada|laje do lanco/g], ['degrau', /degraus?/g], ['terra', /(camada de )?(terra( vegetal)?|substrato)/g], ['caixaAr', /(caixas?|laminas?|camaras?) de ar( (muito )?ventiladas?)?/g],
]
export const MATERIAIS: [string, RegExp][] = [
  ['cortica', /(aglomerado (negro )?de )?cortica( expandida)?|\bicb\b/g], ['xps', /xps|poliestireno extrudido|roofmate|wallmate/g], ['eps', /eps( (grafitado|(100|150|200)(?!\s*(mm|cm|m\b|milim|centim))))?|poliestireno expandido|esferovite/g],
  ['pir', /pir|poliisocianurato/g], ['la-mineral', /la mineral|la (de )?(rocha|vidro|pedra)|rockwool/g], ['fibra-madeira', /fibras? (de )?madeira/g],
  ['bloco-termoacustico', /blocos? (de betao (leve )?)?termo-?acusticos?( (de |em )?betao( leve)?)?/g], ['tijolo-termico', /tijolos?( ceramicos?)? termicos?/g],
  ['tijolo-macico', /tijolos?( ceramicos?)? (macicos?|burros?)/g], ['tijolo', /tijolos?( ceramicos?)?( (furados?|vazados?))?/g],
  ['bloco-leve', /blocos? ((de )?betao leves?|leves?|(de )?(leca|argila expandida))|leca|argila expandida/g], ['bloco-betao', /blocos?( (de )?(betao|cimento))?/g], ['pedra-natural', /pedra( natural| calcaria)?|marmore|granito|calcario/g],
  ['betao-leve', /betao (leve|celular)/g], ['clt', /\bclt\b|madeira lamelada cruzada/g], ['madeira-lamelada', /madeira lamelada( colada)?/g],
  ['betao-armado', /betao( armado| a vista)?/g], ['betao-limpeza', /betao de limpeza/g], ['betonilha', /betonilha|betonia|enchimentos?/g], ['brita', /brita|godo|seixo/g], ['geotextil', /geotextil/g], ['tubo-dreno', /geodrenos?|(tubo|manilha) (de drenagem|drenante|perfurado|de dreno)/g],
  ['membrana-betuminosa', /(membrana|tela) (betuminosa|asfaltica)/g], ['membrana-pvc', /(membrana|tela) de pvc/g], ['membrana-drenante', /(membrana|tela) (drenante|pitonada)/g], ['barreira-vapor', /(barreira|para)[ -]vapor/g],
  ['reboco', /rebocos?|estuque/g], ['gesso-cartonado', /gesso cartonado|pladur/g], ['ceramico', /ceramicos?|azulejos?|ladrilhos?|mosaicos?|tijoleira|gres/g], ['telha', /telhas?/g],
  ['madeira', /madeira|soalho/g], ['osb', /\bosb\b/g], ['contraplacado', /contraplacado/g], ['aluminio', /aluminio/g], ['zinco', /zinco/g], ['aco-inox', /(aco )?inox(idavel)?/g], ['aco', /aco|metalic[oa]/g], ['vidro', /vidros?/g],
]
export const ISOLANTES = new Set(['cortica', 'xps', 'eps', 'pir', 'la-mineral', 'fibra-madeira'])
export const ALVENARIAS = new Set(['tijolo', 'tijolo-macico', 'bloco-betao', 'bloco-leve', 'bloco-termoacustico', 'tijolo-termico', 'pedra-natural'])

/** Palavras comuns que não pedem nada ao desenho. */
export const COMUNS = new Set(('fixada fixado fixar fixa presa preso quero queria preciso gostava desenha desenhar desenho desenhe faz fazer cria criar mostra pormenor pormenores detalhe detalhes corte construtivo construtiva solucao encontro ligacao remate zona parte '
  + 'com sem para por pelo pela pelos pelas entre sobre sob dentro fora cima baixo frente lado lados dois duas ambos topo base num numa uma uns umas este esta esse essa que como onde quando tambem mais menos ainda cada seu sua '
  + 'exterior exteriores interior interiores plana plano invertida invertido corrida corrido terreo terrea terreno solo acabamento acabado revestimento revestida revestido camada camadas espessura expessura medida medidas metros '
  + 'que dos das nos nas aos num uns ate mas nao tem ser sao per seu sua meu ele ela dar por via mm cm centimetros milimetros simples normal tradicional corrente termico termica continuo continua feita feito tem ter leva levar fica ficar seja deve capeamento pingadeira pavimento chao placas placa painel solicito solicita represente representasse detalhe detalhasse projete compreende compreendendo incluindo sendo mede composto composta feitos executado executada realizado realizada construida construido utilizando usando aquela aquele podias consegue sera simula simular gera gerar obsequio murete acessivel assenta uns umas tendo conta depois vem armado calcaria espessuras camada regularizacao pano carvalho ralo linear virada branco pintado favor podes pode gostaria consideranda considerando detalhado secao seccao aplicacao app software modele modelasse gere gerasse renderizasse desenhasse desenhar desenhes andar piso casa edificio moradia consola cunhal '
  + 'esquecas esqueca esquecer falar estamos falamos portanto generico generica tipo temos tenho existe havia queremos vamos ter aqui ali assim entao bem isto isso aquilo quarto quartos sala salas cozinha corredor escritorio habitacao apartamento andares primeiro segundo ultimo ja agora sao ser algum alguma alguns algumas outro outra tudo todo toda cerca volta aproximadamente mais ou menos talvez acho pode podia possa pequeno pequena grande novo nova existente reabilitacao obra projeto aula alunos exemplo obrigado olha ola faca mostra mostrar face faces remata rematar encontra encontram encosta apoia apoiada assente passa passar chega sai entra continuidade corretamente sei algo coisa rua separe separa separar sair para fazer inclinada inclinado aguas duas qualquer remata canto cantos esquina vao vaos').split(' '))

const UNIDADES = ['', 'um', 'dois', 'tres', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezasseis', 'dezassete', 'dezoito', 'dezanove', 'vinte']
const DEZENAS = ['vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa']
/** Números por extenso até noventa e nove. */
export const EXTENSO = new Map<string, number>(UNIDADES.map((p, i): [string, number] => [p, i]).slice(1))
DEZENAS.forEach((d, i) => { EXTENSO.set(d, (i + 2) * 10); for (let u = 1; u < 10; u++) EXTENSO.set(`${d} e ${UNIDADES[u]}`, (i + 2) * 10 + u) })

/** Palavras que se reconhecem mesmo com uma letra trocada, a mais ou a menos. */
export const TOLERADAS = ('cortica esferovite poliestireno extrudido expandido roofmate wallmate mineral madeira tijolo tijolos bloco blocos betao betonilha pedra granito marmore ladrilho mosaico reboco isolamento isolante capoto alvenaria parede fachada laje sapata platibanda '
  + 'largura altura balanco saliente pavimento peitoril caixilho caixilharia janela cobertura terraco fundacao duche poliban banho exterior terreno terreo massame soalho macico').split(' ')
const NAO_SAO_ERROS = new Set('cortina cortinas'.split(' '))
function umaLetra(a: string, b: string): boolean {
  if (a.length === b.length) { const d = [...a].flatMap((c, i) => (c === b[i] ? [] : [i])); return d.length === 2 ? d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]] : d.length === 1 && a.length >= 7 && d[0] < a.length - 1 }
  const [c, l] = a.length < b.length ? [a, b] : [b, a]
  if (l.length - c.length !== 1 || c.length < 5 || l === `${c}s` || l === `${c}es`) return false
  let i = 0; while (c[i] === l[i] && i < c.length) i++
  return c.slice(i) === l.slice(i + 1)
}
/** A palavra certa, se só houver uma possível. */
export function semErro(p: string): string | null {
  if (p.length < 4 || COMUNS.has(p) || NAO_SAO_ERROS.has(p) || TOLERADAS.includes(p) || TOLERADAS.includes(p.replace(/e?s$/, ''))) return null
  const l = TOLERADAS.filter((t) => umaLetra(p, t))
  return l.length === 1 ? l[0] : null
}

/** Palavras que o ditado por voz costuma trocar. */
export const DITADO: Record<string, string> = { ethics: 'etics', ethic: 'etics', etic: 'etics', etix: 'etics', eticos: 'etics', sate: 'etics', capotto: 'capoto', pladour: 'pladur', solera: 'soleira', soleiras: 'soleira', platebanda: 'platibanda', platibamda: 'platibanda', perzianas: 'persianas' }
