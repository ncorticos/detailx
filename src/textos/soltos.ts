// Inglês dos textos que não estão em `pt.ts`: materiais, artes, nomes de peças e de layers, e citações.
// Escrevem-se em português no código e passam por `solto` ou `citar`.
import { decimaisDe, EN } from './idioma'

/** Nomes que ficam escritos no projeto. `projetoNaLingua` usa esta lista nos dois sentidos. */
export const NOMES: Record<string, string> = {
  'Construção': 'Construction', 'Cotas e textos': 'Dimensions and text', Texto: 'Text', 'Casa de exemplo': 'Sample house', 'Parede exterior e laje': 'Exterior wall and floor slab',
  // Artes
  'Terreno e enchimentos': 'Ground and fill', Estruturas: 'Structure', Alvenarias: 'Masonry', Isolamentos: 'Insulation', 'Impermeabilização': 'Waterproofing', Revestimentos: 'Finishes', Carpintaria: 'Carpentry', Serralharia: 'Metalwork', Vidro: 'Glass', 'Instalações': 'Services',
  // Peças dos modelos
  Parede: 'Wall', Laje: 'Slab', Pavimento: 'Floor', Teto: 'Ceiling', 'Parede exterior': 'Exterior wall', 'Parede inferior': 'Lower wall', 'Parede superior': 'Upper wall', 'Isolamento no topo da laje': 'Slab edge insulation',
  'Acabamento de baixo': 'Bottom finish', 'Acabamento de cima': 'Top finish', 'Acabamento do espaço não útil': 'Unconditioned space finish', 'Acabamento exterior': 'Exterior finish', 'Alvenaria depois do pilar': 'Masonry beyond the column', Alvenaria: 'Masonry wall',
  Base: 'Base', Betonilha: 'Screed', 'Chão da varanda': 'Balcony floor', Cobertor: 'Tread', Cobertura: 'Roof', 'Divisória': 'Partition', Estrutura: 'Structural layer', Fachada: 'Facade', 'Fachada de cima': 'Upper facade', 'Fachada de baixo': 'Lower facade', 'Forro do desvão': 'Attic lining', 'Forro interior': 'Interior lining',
  'Isolamento contínuo': 'Continuous insulation', 'Isolamento da platibanda': 'Parapet insulation', 'Isolamento do pavimento': 'Floor insulation', 'Isolamento do teto': 'Ceiling insulation', 'Isolamento exterior': 'Exterior insulation', 'Isolamento por baixo da laje': 'Insulation under the slab', 'Isolamento à frente da verga e da caixa': 'Insulation in front of the lintel and box', 'Isolamento à frente da viga': 'Insulation in front of the beam', Isolamento: 'Insulation layer',
  'Laje da varanda': 'Balcony slab', 'Parede da direita': 'Right-hand wall', 'Parede de cima': 'Wall above', 'Parede de baixo': 'Wall below', 'Parede do duche': 'Shower wall', 'Parede do espaço não útil': 'Unconditioned space wall', Patamar: 'Landing',
  'Pavimento do duche': 'Shower floor', 'Pavimento do quarto': 'Bedroom floor', 'Pavimento por baixo': 'Floor below', 'Pavimento térreo': 'Ground floor', 'Placa de baixo': 'Lower panel', 'Placa de cima': 'Upper panel', Placa: 'Panel',
  'Por baixo da laje': 'Under the slab', 'Por baixo da pala': 'Under the canopy', 'Por baixo da varanda': 'Under the balcony', 'Proteção': 'Protection', 'Reboco da verga': 'Lintel render', 'Separação': 'Separation', Terra: 'Soil', 'Teto falso': 'Suspended ceiling', Varanda: 'Balcony',
}
const MATERIAIS: Record<string, string> = {
  'Terreno natural': 'Natural ground', 'Aterro compactado': 'Compacted fill', Brita: 'Gravel', Areia: 'Sand', 'Terra vegetal': 'Topsoil',
  'Betão armado': 'Reinforced concrete', 'Betão de limpeza': 'Blinding concrete', 'Betão leve': 'Lightweight concrete', 'Aço estrutural': 'Structural steel', 'Madeira lamelada colada': 'Glued laminated timber (glulam)', 'Madeira lamelada cruzada (CLT)': 'Cross-laminated timber (CLT)',
  'CLT leve, até 435 kg/m³': 'Light CLT, up to 435 kg/m³', 'CLT denso, 520 a 610 kg/m³': 'Dense CLT, 520 to 610 kg/m³', 'CLT de criptoméria': 'Cryptomeria CLT',
  'Tijolo cerâmico furado': 'Hollow clay brick', 'Tijolo cerâmico maciço': 'Solid clay brick', 'Bloco de betão': 'Concrete block', 'Bloco de betão leve': 'Lightweight concrete block', 'Tijolo térmico': 'Thermal clay brick', 'Bloco termoacústico de betão leve': 'Thermal-acoustic lightweight block', 'Bloco térmico de betão leve': 'Thermal lightweight block', 'Bloco de cânhamo': 'Hempcrete block', 'Alvenaria de pedra': 'Stone masonry', 'Argamassa de assentamento': 'Bedding mortar',
  'Aglomerado de cortiça expandida': 'Expanded cork board', 'XPS (poliestireno extrudido)': 'XPS (extruded polystyrene)', 'EPS (poliestireno expandido)': 'EPS (expanded polystyrene)', 'PIR (poliisocianurato)': 'PIR (polyisocyanurate)', 'Lã mineral': 'Mineral wool', 'Fibra de madeira': 'Wood fiber', 'Polietileno reticulado': 'Cross-linked polyethylene', 'Banda resiliente': 'Resilient strip',
  'Membrana betuminosa': 'Bituminous membrane', 'Membrana de PVC': 'PVC membrane', 'Barreira de vapor': 'Vapor barrier', 'Geotêxtil': 'Geotextile', 'Membrana drenante': 'Drainage membrane',
  'Reboco armado sobre isolamento': 'Reinforced render on insulation', 'Reboco interior': 'Interior plaster', 'Gesso cartonado': 'Gypsum board', 'Ladrilho cerâmico': 'Ceramic tile', 'Cimento-cola': 'Tile adhesive', 'Pedra natural': 'Natural stone', 'Placa de fibrocimento': 'Fiber cement panel', 'Telha cerâmica': 'Clay roof tile', 'Faixa antiderrapante': 'Anti-slip strip',
  'Madeira maciça': 'Solid wood', Contraplacado: 'Plywood', OSB: 'OSB', MDF: 'MDF',
  'Aço': 'Steel', 'Alumínio': 'Aluminum', Zinco: 'Zinc', 'Aço inoxidável': 'Stainless steel', 'Poliamida (corte térmico)': 'Polyamide (thermal break)', 'PVC rígido (caixilho)': 'Rigid PVC (frame)', 'Vedante de EPDM': 'EPDM gasket', Silicone: 'Silicone',
  'Tubo de PVC': 'PVC pipe', 'Tubo multicamada': 'Multilayer pipe', 'Tubo de drenagem perfurado (geodreno)': 'Perforated drain pipe',
}
/** O que as fontes escrevem sobre cada valor. */
const NOTAS: Record<string, string> = {
  'espuma de polietileno reticulado, de 0,038 a 0,072: conta o mais alto': 'cross-linked polyethylene foam, 0.038 to 0.072: the highest is used', 'polietileno de alta densidade maciço; o ar entre os pitões isola mais': 'solid high-density polyethylene; the air between the studs insulates more',
  '13 a 15 kg/m³; de 0,055 a 0,037 conforme a densidade': '13 to 15 kg/m³; from 0.055 to 0.037 depending on density', 'em placas': 'in boards', 'lã de rocha ou de vidro, de 0,040 a 0,045: conta o mais alto': 'rock or glass wool, 0.040 to 0.045: the highest is used',
  'betão normal, de 1,65 a 2: conta o mais alto': 'normal concrete, 1.65 to 2: the highest is used', 'betão estrutural de argila expandida, de 0,85 a 1,05: conta o mais alto': 'structural expanded clay concrete, 0.85 to 1.05: the highest is used',
  'placas de gesso cartonado': 'gypsum boards', 'resinosas semidensas, 435 a 520 kg/m³': 'medium-density softwood, 435 to 520 kg/m³', '700 kg/m³; com 500 kg/m³ é 0,13': '700 kg/m³; at 500 kg/m³ it is 0.13', '250 kg/m³': '250 kg/m³', 'até 650 kg/m³': 'up to 650 kg/m³', '800 kg/m³': '800 kg/m³',
  'polietileno de baixa densidade': 'low-density polyethylene', 'com 25% de fibra de vidro': 'with 25% glass fiber', 'cloreto de polivinilo': 'polyvinyl chloride', 'membranas impregnadas com betume': 'bitumen-impregnated membranes', 'PVC flexível': 'flexible PVC', EPDM: 'EPDM', 'mástique de silicone': 'silicone sealant',
  'aço': 'steel', 'aço inoxidável': 'stainless steel', 'alumínio': 'aluminum', zinco: 'zinc', 'sódico-calcário': 'soda-lime', 'areia, gravilha, seixo, brita': 'sand, fine gravel, pebbles, crushed stone', 'fibras celulósicas, 1400 a 1800 kg/m³': 'cellulose fibers, 1400 to 1800 kg/m³',
  'resinosas leves, até 435 kg/m³': 'light softwood, up to 435 kg/m³', 'resinosas densas, 520 a 610 kg/m³': 'dense softwood, 520 to 610 kg/m³', 'polipropileno compacto, à falta do valor do geotêxtil': 'solid polypropylene, as there is no value for the geotextile',
  'gneisse ou mármore, os que isolam menos; o granito tem 2,8 e o calcário 0,85 a 2,3': 'gneiss or marble, which insulate least; granite has 2.8 and limestone 0.85 to 2.3', 'argila, limo, areia e gravilha, à falta do valor da terra vegetal': 'clay, silt, sand, and gravel, as there is no value for topsoil',
  'contas da app: polipropileno com 500 g/m² em 3 mm, como se não tivesse vazios, a pior hipótese': 'worked out by the app: polypropylene with 500 g/m² in 3 mm, as if it had no voids, the worst case',
  'contas da app: placa de polietileno de alta densidade com 1200 g/m² e 20 mm de altura, sem furos, a pior hipótese': 'worked out by the app: high-density polyethylene sheet with 1200 g/m² and 20 mm high, without holes, the worst case',
  'sem armaduras': 'without reinforcement',
}
const TODOS: Record<string, string> = { ...NOTAS, ...MATERIAIS, ...NOMES }
/** O texto na língua da interface. O que não está na lista fica como está. */
export const solto = (pt: string) => (EN && Object.hasOwn(TODOS, pt) ? TODOS[pt] : pt)

/** Palavras das citações. Os títulos dos documentos ficam na língua em que foram publicados. */
const CITACOES: [RegExp, string][] = [
  [/que cita o ITE 50 do LNEC/g, 'citing LNEC ITE 50'], [/ITE 50 do LNEC \(versão atualizada de 2006\)/g, 'LNEC ITE 50 (2006 updated edition)'], [/ITE 50 do LNEC/g, 'LNEC ITE 50'],
  [/quadro citado numa dissertação da FEUP de 2016/g, 'table cited in a 2016 FEUP dissertation'], [/com a correção de D\. Mateus e P\. Santos, Universidade de Coimbra, 2008 \(169 em vez de 164\)/g, 'with the correction by D. Mateus and P. Santos, University of Coimbra, 2008 (169 instead of 164)'],
  [/relatório de estágio/g, 'internship report'], [/betonilha de 40 mm com tacos de pinho/g, '40 mm screed with pine wood blocks'], [/lid[oa]s? no projeto de 2015/g, 'read in the 2015 draft'], [/médias de 2015 a 2024, lidas em/g, '2015–2024 averages, read from'],
  [/redação d[oa]/g, 'as amended by'], [/edição de 2006/g, '2006 edition'], [/baseado na/g, 'based on'], [/muda a resistência superficial interior/g, 'the interior surface resistance changes'], [/o contorno do vão/g, 'the outline of the opening'],
  [/tijolo Térmico e Acústico, características da gama/g, 'Térmico e Acústico brick, range characteristics'], [/ficha técnica dos ECOblocos, maio de 2026/g, 'ECObloco data sheet, May 2026'], [/painéis CLT Moodlam/g, 'Moodlam CLT panels'], [/declaração de desempenho do (Bloco \S+)/g, 'declaration of performance of $1'],
  [/bloco de (\d+) mm, massa volúmica aparente/g, '$1 mm block, gross density'], [/tijolo de (\d+) mm/g, '$1 mm brick'], [/valor a seco/g, 'dry value'],
  [/U de ([\d,]+) W\/\(m²·K\), a que se tiraram as resistências superficiais/g, 'U of $1 W/(m²·K), less the surface resistances'],
  [/\bp\. ([\w-]+) a ([\w-]+)/g, 'pp. $1–$2'], [/\bp\. (\d+), (\d+) e (\d+)/g, 'pp. $1, $2, and $3'], [/\bp\. (\d+) e (\d+)/g, 'pp. $1 and $2'],
  [/alíneas (\w)\) a (\w)\)/g, 'items $1) to $2)'], [/alínea/g, 'item'], [/n\.º (\d+)/g, 'no. $1'], [/artigo (\d+)\.º/g, 'Article $1'], [/anexo/g, 'annex'], [/secções/g, 'sections'], [/expressões/g, 'expressions'], [/equações/g, 'equations'], [/equação/g, 'equation'], [/solução/g, 'solution'],
  [/tabelas/g, 'tables'], [/tabela/g, 'table'], [/quadro/g, 'table'], [/Espanha/g, 'Spain'], [/(\d) a (\d)/g, '$1–$2'], [/, e /g, ', and '], [/ e (?!Acústico)/g, ' and '], [/«/g, '“'], [/»/g, '”'],
]
/** Uma citação na língua da interface. */
export const citar = (pt: string) => (EN ? decimaisDe(CITACOES.reduce((s, [de, para]) => s.replace(de, para), pt)) : pt)
