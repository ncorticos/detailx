// Biblioteca genérica: nome, arte, cor, trama e espessura do contorno (mm de papel).
// Propriedades físicas só entram com fonte citada; até lá mostram-se «por preencher».
import { citar, solto } from '../textos/soltos'
import { ARTEBEL, CANHAMOR, CTE_MATERIAIS, DO_U, GUIA, ITE50, MOODLAM, PRECERAM, REVISAO, REVISAO_CARBONO } from './fontes'
import { fonteRegisto, REGISTOS } from './registosCarbono'
import type { NomeTrama } from './tramas'

/** Só com fonte. `revisao` em aaaa-mm-dd. */
export interface Propriedade { valor: number; fonte: string; revisao: string }
/** Resistência térmica de uma peça não homogénea, em m²·K/W. Só vale para a espessura indicada, em mm. */
export interface Resistencia extends Propriedade { espessura: number }
export const UNIDADES_CARBONO = ['kg', 'm²', 'm³'] as const
/** Fator de carbono fóssil do fabrico (A1 a A3), em kg CO₂e por kg, m² ou m³. */
export interface Carbono extends Propriedade {
  por: (typeof UNIDADES_CARBONO)[number]
  /** Mesma unidade; pode ser negativo. */
  biogenico?: number
  /** kg/m³ da própria fonte. Sem ela usa-se a do material. */
  massaVolumica?: number
  /** Num fator por m², a única espessura a que se aplica, em mm. */
  espessura?: number
  /** Último ano de validade. */
  ate?: number
}
/** Resistência à difusão do vapor, μ, sem unidade. Num material impermeável é Infinity, que o JSON guarda como `null`. */
export interface Difusao extends Propriedade {
  /** Valor mais alto, quando a fonte dá um intervalo. */
  ate?: number
}
export const PROPRIEDADES = ['condutibilidade', 'difusao', 'massaVolumica', 'carbono'] as const
export type NomePropriedade = (typeof PROPRIEDADES)[number]
export const UNIDADES = ['m²', 'm³', 'm', 'kg', 'un'] as const
export type Unidade = (typeof UNIDADES)[number]
export interface Material {
  id: string; nome: string; arte: string; cor: string; trama: NomeTrama; contorno: number
  fabricante?: string; referencia?: string; unidade?: Unidade
  /** Espessuras comerciais, em mm. */
  espessuras?: number[]
  propriedades: Partial<Record<Exclude<NomePropriedade, 'carbono' | 'difusao'>, Propriedade>> & { difusao?: Difusao; carbono?: Carbono }
  resistencias?: Resistencia[]
}
export interface Arte { id: string; nome: string }

export const artesIniciais = (): Arte[] => [
  { id: 'terreno', nome: solto('Terreno e enchimentos') }, { id: 'estruturas', nome: solto('Estruturas') }, { id: 'alvenarias', nome: solto('Alvenarias') },
  { id: 'isolamentos', nome: solto('Isolamentos') }, { id: 'impermeabilizacao', nome: solto('Impermeabilização') }, { id: 'revestimentos', nome: solto('Revestimentos') },
  { id: 'carpintaria', nome: solto('Carpintaria') }, { id: 'serralharia', nome: solto('Serralharia') }, { id: 'vidro', nome: solto('Vidro') }, { id: 'instalacoes', nome: solto('Instalações') },
]

/** W/(m·K) e página do Guia SCE. */
const CONDUTIBILIDADES: Record<string, [valor: number, pagina: number]> = {
  cortica: [0.045, 17], 'reboco-armado': [1.8, 17], ceramico: [1.3, 17], reboco: [1.3, 21], argamassa: [1.3, 21], 'betao-armado': [2, 21], xps: [0.037, 21], betonilha: [1.3, 25],
}
/** W/(m·K) e página do catálogo espanhol: só o que nem o Guia SCE nem o ITE 50 dão. Os blocos têm no ITE 50 a resistência por espessura; isto serve às outras espessuras. */
const CONDUTIBILIDADES_CTE: Record<string, [valor: number, pagina: number, nota?: string]> = {
  'bloco-betao': [1.18, 7], 'bloco-leve': [0.45, 7], telha: [1, 12], 'terra-vegetal': [0.52, 2],
  'polietileno-reticulado': [0.072, 9, 'espuma de polietileno reticulado, de 0,038 a 0,072: conta o mais alto'],
  'membrana-drenante': [0.5, 10, 'polietileno de alta densidade maciço; o ar entre os pitões isola mais'],
}
/** W/(m·K), página do ITE 50 e o que lá está escrito. Com intervalo, conta o valor mais alto, que isola menos. */
const CONDUTIBILIDADES_ITE: Record<string, [valor: number, pagina: string, nota: string]> = {
  eps: [0.042, 'I.3', '13 a 15 kg/m³; de 0,055 a 0,037 conforme a densidade'], pir: [0.04, 'I.3', 'em placas'], 'la-mineral': [0.045, 'I.3', 'lã de rocha ou de vidro, de 0,040 a 0,045: conta o mais alto'],
  'betao-limpeza': [2, 'I.5', 'betão normal, de 1,65 a 2: conta o mais alto'], 'betao-leve': [1.05, 'I.5', 'betão estrutural de argila expandida, de 0,85 a 1,05: conta o mais alto'],
  'gesso-cartonado': [0.25, 'I.7', 'placas de gesso cartonado'], madeira: [0.15, 'I.7', 'resinosas semidensas, 435 a 520 kg/m³'], 'madeira-lamelada': [0.15, 'I.7', 'resinosas semidensas, 435 a 520 kg/m³'], contraplacado: [0.17, 'I.7', '700 kg/m³; com 500 kg/m³ é 0,13'],
  'fibra-madeira': [0.07, 'I.8', '250 kg/m³'], osb: [0.13, 'I.8', 'até 650 kg/m³'], mdf: [0.18, 'I.8', '800 kg/m³'], 'barreira-vapor': [0.33, 'I.8', 'polietileno de baixa densidade'], poliamida: [0.3, 'I.8', 'com 25% de fibra de vidro'], pvc: [0.17, 'I.8', 'cloreto de polivinilo'],
  'membrana-betuminosa': [0.23, 'I.9', 'membranas impregnadas com betume'], 'membrana-pvc': [0.14, 'I.9', 'PVC flexível'], epdm: [0.25, 'I.9', 'EPDM'], silicone: [0.5, 'I.9', 'mástique de silicone'],
  'aco-estrutural': [50, 'I.9', 'aço'], aco: [50, 'I.9', 'aço'], 'aco-inox': [17, 'I.9', 'aço inoxidável'], aluminio: [230, 'I.9', 'alumínio'], zinco: [110, 'I.9', 'zinco'], vidro: [1, 'I.10', 'sódico-calcário'],
  brita: [2, 'I.9', 'areia, gravilha, seixo, brita'], areia: [2, 'I.9', 'areia, gravilha, seixo, brita'], fibrocimento: [0.46, 'I.7', 'fibras celulósicas, 1400 a 1800 kg/m³'],
  'clt-leve': [0.13, 'I.7', 'resinosas leves, até 435 kg/m³'], clt: [0.15, 'I.7', 'resinosas semidensas, 435 a 520 kg/m³'], 'clt-denso': [0.18, 'I.7', 'resinosas densas, 520 a 610 kg/m³'],
  geotextil: [0.22, 'I.8', 'polipropileno compacto, à falta do valor do geotêxtil'],
  pedra: [3.5, 'I.4', 'gneisse ou mármore, os que isolam menos; o granito tem 2,8 e o calcário 0,85 a 2,3'], 'pedra-natural': [3.5, 'I.4', 'gneisse ou mármore, os que isolam menos; o granito tem 2,8 e o calcário 0,85 a 2,3'],
}
/** μ, página do catálogo espanhol, o valor mais alto quando há intervalo e, se o valor não estiver lá tal e qual, de onde vem. */
const DIFUSAO: Record<string, [valor: number, pagina: number, ate?: number, nota?: string]> = {
  'terra-vegetal': [50, 2, undefined, 'argila, limo, areia e gravilha, à falta do valor da terra vegetal'],
  // 500 g/m² a 910 kg/m³ são 0,55 mm de polipropileno com μ 10 000: Sd de 5,5 m, repartido por 3 mm
  geotextil: [1800, 10, undefined, 'contas da app: polipropileno com 500 g/m² em 3 mm, como se não tivesse vazios, a pior hipótese'],
  // 1200 g/m² a 980 kg/m³ são 1,22 mm de plástico com μ 100 000: Sd de 122 m, repartido por 20 mm
  'membrana-drenante': [6100, 10, undefined, 'contas da app: placa de polietileno de alta densidade com 1200 g/m² e 20 mm de altura, sem furos, a pior hipótese'],
  brita: [50, 2], areia: [50, 2], 'betao-armado': [80, 5], 'betao-limpeza': [70, 5, 80], 'betao-leve': [60, 5], 'aco-estrutural': [Infinity, 3], 'madeira-lamelada': [20, 4], clt: [20, 4, 110], 'clt-leve': [20, 4, 110], 'clt-denso': [20, 4, 110],
  tijolo: [10, 14], 'tijolo-termico': [10, 14], 'tijolo-macico': [10, 14], 'bloco-betao': [10, 16], 'bloco-leve': [6, 16], 'bloco-termoacustico': [6, 16], 'bloco-termico': [6, 16], argamassa: [10, 7],
  cortica: [5, 5], xps: [100, 9, 220], eps: [20, 9, 100], pir: [60, 9, 150], 'la-mineral': [1, 9], 'fibra-madeira': [2, 4, 6],
  'membrana-betuminosa': [50000, 11], 'membrana-pvc': [50000, 10], 'barreira-vapor': [100000, 10],
  'reboco-armado': [10, 7], reboco: [10, 7], 'gesso-cartonado': [4, 8], betonilha: [10, 7], ceramico: [30, 12], telha: [30, 12],
  madeira: [20, 4, 50], contraplacado: [70, 4, 110], osb: [30, 4], mdf: [20, 4],
  aco: [Infinity, 3], aluminio: [Infinity, 3], zinco: [Infinity, 3], 'aco-inox': [Infinity, 3], poliamida: [50000, 10], pvc: [50000, 10], epdm: [6000, 11], vidro: [Infinity, 13], silicone: [5000, 11],
}
const comPagina = (id: string): Pick<Material['propriedades'], 'condutibilidade' | 'difusao'> => {
  const l = CONDUTIBILIDADES[id], c = CONDUTIBILIDADES_CTE[id], i = CONDUTIBILIDADES_ITE[id], d = DIFUSAO[id]
  return {
    ...(l ? { condutibilidade: { valor: l[0], fonte: GUIA(l[1]), revisao: REVISAO } } : c ? { condutibilidade: { valor: c[0], fonte: CTE_MATERIAIS(c[1]) + (c[2] ? ` (${solto(c[2])})` : ''), revisao: REVISAO_CARBONO } } : i ? { condutibilidade: { valor: i[0], fonte: `${ITE50(i[1] === 'I.3' ? 'I.1' : 'I.2', i[1])} (${solto(i[2])})`, revisao: REVISAO_CARBONO } } : {}),
    ...(d ? { difusao: { valor: d[0], fonte: CTE_MATERIAIS(d[1]) + (d[3] ? ` (${solto(d[3])})` : ''), revisao: REVISAO_CARBONO, ...(d[2] ? { ate: d[2] } : {}) } } : {}),
  }
}
/** Paredes inteiras de tijolo maciço, com as juntas: mm e m²·K/W (catálogo espanhol, p. 14). */
const MACICO: [espessura: number, valor: number][] = [[115, 0.12], [130, 0.12], [240, 0.17], [280, 0.17]]
/** mm, m²·K/W e página do Guia SCE. */
const RESISTENCIAS: Record<string, [espessura: number, valor: number, pagina: number][]> = { tijolo: [[110, 0.27, 22], [150, 0.39, 21]], 'bloco-leve': [[200, 0.49, 17]] }

/** Panos de alvenaria sem reboco nem superfícies: mm e m²·K/W (ITE 50, quadro I.5). Acrescenta as espessuras que o Guia SCE e o catálogo espanhol não têm. */
const doITE = (larguras: number[][], valores: number[]): [number, number][] => larguras.flatMap((l, i) => l.map((e): [number, number] => [e, valores[i]]))
const RESISTENCIAS_ITE: Record<string, [espessura: number, valor: number][]> = {
  tijolo: doITE([[30], [40], [70], [90], [100, 110], [150], [190, 200, 220], [240, 250]], [0.07, 0.1, 0.19, 0.23, 0.27, 0.39, 0.52, 0.56]), 'tijolo-macico': doITE([[70], [100, 110]], [0.08, 0.13]),
  'bloco-betao': doITE([[100, 110], [150], [190, 200, 220], [240, 250], [300]], [0.16, 0.2, 0.3, 0.33, 0.37]), 'bloco-leve': doITE([[100, 110], [150], [190, 200, 220], [240, 250], [300]], [0.27, 0.31, 0.49, 0.54, 0.59]),
}
const resistenciasDe = (id: string): Resistencia[] => {
  // Na mesma espessura manda o Guia SCE, depois o ITE 50 e só no fim o catálogo espanhol
  const l: Resistencia[] = [
    ...(RESISTENCIAS[id] ?? []).map(([espessura, valor, p]) => ({ espessura, valor, fonte: GUIA(p), revisao: REVISAO })),
    ...(RESISTENCIAS_ITE[id] ?? []).map(([espessura, valor]) => ({ espessura, valor, fonte: ITE50('I.5', 'I.12'), revisao: REVISAO_CARBONO })),
    ...(id === 'tijolo-macico' ? MACICO.map(([espessura, valor]) => ({ espessura, valor, fonte: CTE_MATERIAIS(14), revisao: REVISAO_CARBONO })) : []),
  ]
  return l.filter((r, i) => l.findIndex((o) => o.espessura === r.espessura) === i).sort((a, b) => a.espessura - b.espessura)
}
/** Produtos à venda em Portugal, com os valores que o fabricante publica. */
const daFicha = (valor: number, fonte: string): Propriedade => ({ valor, fonte, revisao: REVISAO_CARBONO })
const semSuperficies = (u: number) => Math.round((1 / u - 0.17) * 100) / 100
const artebel = (id: keyof typeof ARTEBEL, referencia: string, massa: [espessura: number, valor: number], us: [espessura: number, u: number][]): Partial<Material> => ({
  fabricante: 'Artebel', referencia, espessuras: us.map(([e]) => e), resistencias: us.map(([espessura, u]) => ({ espessura, ...daFicha(semSuperficies(u), ARTEBEL[id] + DO_U(u)) })), propriedades: { massaVolumica: daFicha(massa[1], citar(`${ARTEBEL[id]}, bloco de ${massa[0]} mm, massa volúmica aparente`)) },
})
const PRODUTOS: Record<string, Partial<Material>> = {
  'tijolo-termico': { fabricante: 'Preceram', referencia: 'Térmico e Acústico', espessuras: [140, 190, 240, 290], resistencias: ([[140, 0.79], [190, 0.9], [240, 1.07], [290, 1.4]] as const).map(([espessura, valor]) => ({ espessura, ...daFicha(valor, PRECERAM) })),
    propriedades: { massaVolumica: daFicha(757, citar(`${PRECERAM}, tijolo de 240 mm`)) } },
  'bloco-termoacustico': artebel('bloco-termoacustico', 'BTA.4031', [315, 888], [[315, 0.51]]),
  'bloco-termico': artebel('bloco-termico', 'BTE', [250, 562], [[150, 1.28], [200, 0.99], [250, 0.93], [300, 0.89]]),
  'bloco-canhamo': { fabricante: 'Cânhamor', referencia: 'ECObloco', espessuras: [70, 110, 150, 200, 250, 285, 320], propriedades: { condutibilidade: daFicha(0.069, citar(`${CANHAMOR}, valor a seco`)), difusao: daFicha(6.51, CANHAMOR), massaVolumica: daFicha(318, CANHAMOR) } },
  'clt-criptomeria': { fabricante: 'Moodlam', referencia: 'ETA 23/0367', propriedades: { condutibilidade: daFicha(0.12, MOODLAM), difusao: { ...daFicha(20, MOODLAM), ate: 50 }, massaVolumica: daFicha(450, MOODLAM) } },
}

const doRegisto = (id: string): { massaVolumica?: Propriedade; carbono?: Carbono } => {
  const r = REGISTOS[id]
  if (!r) return {}
  const { fossil, por, biogenico, massaVolumica, espessura, ate } = r
  const fonte = fonteRegisto(r)
  return { ...(massaVolumica ? { massaVolumica: { valor: massaVolumica, fonte, revisao: REVISAO_CARBONO } } : {}), carbono: { valor: fossil, fonte, revisao: REVISAO_CARBONO, por, biogenico, ...(massaVolumica ? { massaVolumica } : {}), ...(espessura ? { espessura } : {}), ate } }
}

type Linha = [id: string, nome: string, cor: string, trama: NomeTrama, contorno?: number]
const grupo = (arte: string, linhas: Linha[]): Material[] =>
  linhas.map(([id, nome, cor, trama, contorno = 0.2]) => ({
    id, nome: solto(nome), arte, cor, trama, contorno,
    ...(resistenciasDe(id).length ? { resistencias: resistenciasDe(id) } : {}), ...PRODUTOS[id],
    propriedades: { ...comPagina(id), ...doRegisto(id), ...PRODUTOS[id]?.propriedades },
  }))

export const materiais: Material[] = [
  ...grupo('terreno', [
    ['terreno', 'Terreno natural', '#cbb89a', 'terreno'], ['aterro', 'Aterro compactado', '#d6c7ab', 'pontos-grossos'],
    ['brita', 'Brita', '#d2d2cc', 'brita'], ['areia', 'Areia', '#eadfbd', 'pontos-finos'],
    ['terra-vegetal', 'Terra vegetal', '#a9977c', 'pontos-grossos'],
  ]),
  ...grupo('estruturas', [
    ['betao-armado', 'Betão armado', '#c3c9c8', 'betao-armado', 0.4], ['betao-limpeza', 'Betão de limpeza', '#d5d8d4', 'brita'],
    ['betao-leve', 'Betão leve', '#dcdfdb', 'pontos-grossos'], ['aco-estrutural', 'Aço estrutural', '#8fa3b0', 'metal', 0.4],
    ['madeira-lamelada', 'Madeira lamelada colada', '#d8b07a', 'fibras', 0.4], ['clt', 'Madeira lamelada cruzada (CLT)', '#e0be8e', 'fibras', 0.4],
    ['clt-leve', 'CLT leve, até 435 kg/m³', '#e8cda3', 'fibras', 0.4], ['clt-denso', 'CLT denso, 520 a 610 kg/m³', '#cfa56c', 'fibras', 0.4], ['clt-criptomeria', 'CLT de criptoméria', '#d9b08c', 'fibras', 0.4],
  ]),
  ...grupo('alvenarias', [
    ['tijolo', 'Tijolo cerâmico furado', '#e6b8a4', 'diagonal', 0.4], ['tijolo-macico', 'Tijolo cerâmico maciço', '#d99a80', 'diagonal-densa', 0.4],
    ['bloco-betao', 'Bloco de betão', '#cfd3d2', 'diagonal', 0.4], ['bloco-leve', 'Bloco de betão leve', '#dfe0d8', 'diagonal-larga', 0.4],
    ['tijolo-termico', 'Tijolo térmico', '#dba288', 'diagonal-larga', 0.4], ['bloco-termoacustico', 'Bloco termoacústico de betão leve', '#d3d6c9', 'diagonal-larga', 0.4], ['bloco-termico', 'Bloco térmico de betão leve', '#e6e4d6', 'diagonal-larga', 0.4],
    ['bloco-canhamo', 'Bloco de cânhamo', '#d3cda6', 'pontos-grossos', 0.4],
    ['pedra', 'Alvenaria de pedra', '#c9c1b2', 'pedra', 0.4], ['argamassa', 'Argamassa de assentamento', '#dedacf', 'pontos-finos'],
  ]),
  ...grupo('isolamentos', [
    ['cortica', 'Aglomerado de cortiça expandida', '#d9b98c', 'cruzada'], ['xps', 'XPS (poliestireno extrudido)', '#cfe0ea', 'cruzada'],
    ['eps', 'EPS (poliestireno expandido)', '#eef1f2', 'cruzada-larga'], ['pir', 'PIR (poliisocianurato)', '#efe3b4', 'cruzada'],
    ['la-mineral', 'Lã mineral', '#eadf9f', 'la'], ['fibra-madeira', 'Fibra de madeira', '#d9c39b', 'la'],
    ['polietileno-reticulado', 'Polietileno reticulado', '#9fbfe0', 'cheio'], ['banda-resiliente', 'Banda resiliente', '#8b9aa3', 'cheio'],
  ]),
  ...grupo('impermeabilizacao', [
    ['membrana-betuminosa', 'Membrana betuminosa', '#3a4043', 'cheio'], ['membrana-pvc', 'Membrana de PVC', '#69757b', 'cheio'],
    ['barreira-vapor', 'Barreira de vapor', '#4a6b8a', 'cheio'], ['geotextil', 'Geotêxtil', '#a9b3a5', 'cheio'],
    ['membrana-drenante', 'Membrana drenante', '#55646b', 'cheio'],
  ]),
  ...grupo('revestimentos', [
    ['reboco-armado', 'Reboco armado sobre isolamento', '#e9e4d8', 'pontos-finos'], ['reboco', 'Reboco interior', '#efebe1', 'pontos-finos'],
    ['gesso-cartonado', 'Gesso cartonado', '#ecebe6', 'pontos-finos'], ['betonilha', 'Betonilha', '#d8d6cd', 'pontos-medios'],
    ['ceramico', 'Ladrilho cerâmico', '#dcae93', 'diagonal-densa'], ['cimento-cola', 'Cimento-cola', '#c9c8c2', 'pontos-finos'],
    ['pedra-natural', 'Pedra natural', '#d9d6cf', 'diagonal-larga'], ['fibrocimento', 'Placa de fibrocimento', '#bfc4c2', 'pontos-finos'],
    ['telha', 'Telha cerâmica', '#cf8566', 'diagonal-densa'], ['faixa-antiderrapante', 'Faixa antiderrapante', '#4d5254', 'cheio'],
  ]),
  ...grupo('carpintaria', [
    ['madeira', 'Madeira maciça', '#d3a468', 'fibras'], ['contraplacado', 'Contraplacado', '#dcb887', 'fibras'],
    ['osb', 'OSB', '#d9b77c', 'fibras'], ['mdf', 'MDF', '#c9a883', 'pontos-finos'],
  ]),
  ...grupo('serralharia', [
    ['aco', 'Aço', '#9fb0ba', 'metal'], ['aluminio', 'Alumínio', '#c5ced3', 'metal'], ['zinco', 'Zinco', '#93a0a6', 'cheio'], ['aco-inox', 'Aço inoxidável', '#b7c4ca', 'metal'],
    ['poliamida', 'Poliamida (corte térmico)', '#4f565a', 'cheio'], ['pvc', 'PVC rígido (caixilho)', '#e4e8e9', 'vazio'], ['epdm', 'Vedante de EPDM', '#2f3437', 'cheio'],
  ]),
  ...grupo('vidro', [['vidro', 'Vidro', '#cfe8ea', 'vidro'], ['silicone', 'Silicone', '#7c8a8f', 'cheio']]),
  ...grupo('instalacoes', [['tubo-pvc', 'Tubo de PVC', '#c4cbd0', 'vazio'], ['tubo-multicamada', 'Tubo multicamada', '#dfe5e8', 'vazio'], ['tubo-dreno', 'Tubo de drenagem perfurado (geodreno)', '#fbfaf5', 'vazio']]),
]
const porId = new Map(materiais.map((m) => [m.id, m]))
/** Procura primeiro nos materiais próprios do documento e depois nos genéricos. */
export const material = (id: string, proprios: Material[]): Material =>
  proprios.find((m) => m.id === id) ?? porId.get(id) ?? { id, nome: id, arte: '', cor: '#ffffff', trama: 'vazio', contorno: 0.2, propriedades: {} }

/** Para o meio de uma frase. As siglas, como XPS, ficam em maiúsculas. */
export const minuscula = (nome: string) => (/^.\p{Lu}/u.test(nome) ? nome : nome.replace(/^./, (c) => c.toLowerCase()))
export const simplificar = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
