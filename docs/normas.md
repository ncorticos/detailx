# Normas e legislação

Registo do que a app já usa e do que lhe falta. Atualizado em 30/12/2026.

Regras:

- Guardar aqui, e nas notas da app, só a referência, a secção e os números usados. Nunca copiar texto, tabelas ou figuras das normas: têm direitos de autor.
- Não juntar PDF de normas a este repositório, que é público.
- Dizer sempre que versão foi lida. Um valor tirado de uma fonte indireta leva essa indicação.
- Antes de usar um diploma, confirmar a versão em vigor no Diário da República.

## Já usadas

| Documento | Para quê | O que foi lido |
|---|---|---|
| NP 4491:2009, guardas para edifícios | Alturas, vãos e apoios das guardas | O projeto da norma (prNP 4491:2009, de agosto de 2009). A versão final está à venda no IPQ e falta comparar |
| DL 163/2006, acessibilidade | Degraus, corrimãos e folgas (2.4 e 4.11) | Anexo do decreto. A quinta alteração (Lei 44/2026) só muda os artigos 12.º e 21.º: as medidas ficam iguais |
| EN ISO 13788:2012 | Condensações | Norma |
| EN ISO 6946 | Coeficiente U | O projeto de 2015 (ISO/DIS 6946), completo, e a amostra gratuita da edição de 2017. As resistências superficiais (quadro 9) e das caixas de ar (quadro 10) são iguais às da app, que as tirou do Manual SCE |
| ITE 50, do LNEC | Condutibilidades térmicas | Publicação |
| CTE, código espanhol: DB HS 1, DB SUA 1 e DB SUA 2 | Impermeabilização, guardas e vidro, onde não há regra portuguesa conhecida | Documentos oficiais. Não obriga em Portugal |
| Portaria 138-I/2021, anexo I, 1.2 | U máximo por zona climática, separador «Exigências» (`exigencias.ts`) | Texto do Diário da República, tabelas 1 a 6. Só as tabelas 1 a 4 estão na app. O Manual SCE não traz os máximos: as tabelas 96 e 103 são valores de referência, usados para a classe do certificado |
| Manual SCE, versão publicada em sce.pt em fevereiro de 2024 | Zonas climáticas de inverno pela NUTS III do concelho e pela altitude do edifício (tabelas 7, 9 e 116, equação 2; `concelhos.ts`). As NUTS III são as do DL 68/2008, que o Manual usa, e não as atuais. Também ψ por defeito (tabela 34, só em texto) | As tabelas usadas são iguais às da versão de 2021 |
| RRAE (DL 129/2002), redação do DL 96/2008 | Índices de som pedidos, artigos 5.º e 6.º | Texto do Diário da República. O DL 95/2019 só muda o n.º 8 do artigo 5.º, para a reabilitação |
| RT-SCIE (Portaria 1532/2008), redação da Portaria 135/2020 | Reação ao fogo: artigo 7.º, quadros III a V, e artigo 10.º, n.os 11 e 12 | Texto do Diário da República. As alturas (9, 28 e 50 m) são do anexo I |
| RGEU (DL 38 382/1951), artigo 46.º | Degraus em habitação coletiva: até 193 mm de espelho e desde 250 mm de cobertor; 175 e 280 mm com três a cinco pisos sem elevador. Regra dada à IA | Cópia da Câmara de Viseu. Em vigor à data, segundo o Diário da República; a revogação foi adiada |
| EN 12600 | Classes de rotura do vidro | Citada através do CTE |
| EN ISO 10211:2017 | Pontes térmicas lineares: cálculo do ψ em duas dimensões (`calor2d.ts`, `psi.ts`) | O anexo C, com os casos 1 e 2, que a app passa: temperaturas a 0,1 °C e fluxo a 0,1 W/m. Valores conferidos nas validações públicas do [BISCO](https://www.physibel.be/uploads/knowledge_bases/document/40/A2-Validation_BISCO_EN10211.pdf?t=1786353156) e do [HEAT2](https://www.buildingphysics.ru/download/iso/ISO_10211_HEAT2_HEAT3.pdf) |
| EN ISO 13370 | U do pavimento térreo na conta do ψ: terreno com 2,0 W/(m·K) e dimensão característica de 8 m | Só a amostra de 2017 e fontes indiretas. A norma completa não foi lida |
| EN 1992-1-1 (Eurocódigo 2), quadro 7.4N | Altura da verga: vão/14 de altura útil, para uma viga apoiada nas pontas e muito armada. A app usa 10% do vão, no mínimo 150 mm | Só por fontes indiretas. É pré-dimensionamento, não verificação |
| ISO 21542 e ISO 14122-3, escadas | Regra do passo: duas vezes o espelho mais o cobertor entre 600 e 640 mm | Só por um resumo recebido em 30/12/2026, não confirmado nas normas. O DL 163/2006, 2.4.6, não quer elementos salientes entre o espelho e o cobertor: por isso o espelho é inclinado e encontra o focinho em cima (30/12/2026). A ADA (EUA, 504.5) aceita espelhos inclinados até 30° com a vertical |

### Números da prNP 4491:2009

| Regra | Valor | Secção |
|---|---|---|
| Altura em pisos, varandas e patamares | pelo menos 1100 mm | 3.1.1 e 3.2.1 |
| Altura sobre os degraus ou a rampa | pelo menos 1000 mm | 3.2.1 |
| Vãos | não passa uma esfera de 90 mm | 3.1.1 e 3.2.1 |
| Triângulo entre o degrau e a guarda | não passa uma esfera de 150 mm | 3.2.1 |
| Apoios para trepar | nenhum entre 120 e 1000 mm acima do piso; o corrimão separado não conta | 3.1.2 e 3.2.2 |
| Guarda presa por fora | a 50 mm do bordo do pavimento, no máximo | 3.1.2 e 3.2.2 |
| Força horizontal de ensaio | 0,5 kN/m em habitação; 0,7 em serviços; 1,0 com público; 3,0 com multidões | 4.2.2 |
| Força vertical de ensaio | 1,0 kN/m | 4.3.2 |

A app desenha as dimensões. Não verifica a resistência: as forças ficam aqui para quando houver essa verificação. As exceções para locais sem crianças (3.1.3 e 3.2.3) não são usadas.

### Confirmação indireta da versão final da NP 4491

Fonte: Inês Barreiro de Magalhães, «Guardas de proteção em edifícios de habitação», dissertação de mestrado, FEUP, 2021 (61 páginas, lida em 29/12/2026). Cita a NP 4491:2009 publicada, e não o projeto.

| Regra | Na dissertação | Igual ao projeto? |
|---|---|---|
| 1100 mm em varandas e patamares; 1000 mm nos degraus e rampas | p. 17, 32 e quadro 20 | Sim |
| Vãos de 90 mm e triângulo do degrau de 150 mm | p. 25, 32 e quadro 20 | Sim |
| Elementos horizontais, só onde não se preveem crianças: 90 mm até 450 mm de altura, 180 mm acima | p. 25 e quadro 20 | Sim |
| Forças de ensaio de 0,5 kN/m (horizontal, habitação) e 1,0 kN/m (vertical) | quadro 4 | Sim |
| Apoios para trepar entre 120 e 1000 mm; guarda avançada a 50 mm, no máximo | não vem | Sim, por outra dissertação (abaixo) |

Segunda fonte: Margarida Neves Pereira, dissertação de mestrado, [FEUP, 2024](https://repositorio-aberto.up.pt/bitstream/10216/159685/2/679245.pdf), tabela 10 (p. 35 e 36). Também cita a NP 4491:2009 publicada e dá as mesmas alturas, o triângulo de 150 mm, a proibição de apoios entre 120 e 1000 mm e o avanço máximo de 50 mm. Todas as medidas que a app usa ficam assim confirmadas por via indireta.

O quadro 20 junta regras portuguesas, francesas e inglesas sem as separar: só as linhas que o texto atribui à NP 4491, ou que coincidem com o projeto, servem de confirmação.

Outros dados úteis da dissertação, que não são regra portuguesa:

- Vidro preso só em baixo: laminado temperado (guia europeu para vidro estrutural, 2014; p. 15 e 16).
- Fixações aparafusadas do vidro: discos com pelo menos 50 mm de diâmetro e 6 mm de espessura, a 80 mm ou mais do bordo ou de outro furo (BS 6180:2011; p. 20). A dissertação aplica-o a guardas com corrimão e apoio dos dois lados. As guardas de vidro das escadas da app seguem estes mínimos desde 29/12/2026, com a distância medida ao eixo do furo.
- Janelas com peitoril até 800 mm: quando é precisa guarda (guias britânicos; quadro 19). A app não tem este caso.

## Em falta, por ordem de utilidade

### Gratuitas

| Documento | Para quê |
|---|---|
| Manual SCE, tabelas 27 a 31 | U de pavimentos e paredes enterradas, a partir da profundidade e da dimensão do piso. Já lidas; falta a app pedir essas medidas |
| Portaria 138-I/2021, tabela 6 | Uw máximo de janelas, no separador «Janela» desde 2026-12-30 (`src/modelo/janela.ts`). |
| Portaria 138-I/2021, tabela 8, e 2.2, g) a m) | Fator solar máximo de verão das janelas, com proteções e palas (`src/modelo/sol.ts`) |
| RT-SCIE, artigos 7.º a 10.º | Resistência ao fogo de faixas entre vãos, empenas e coberturas |
| Publicação do LNEC sobre ETICS (projeto WGB_Shield) | Remates e durabilidade. Encontrada, por ler |

Os guias do LNEC sobre fachadas ventiladas não foram encontrados em acesso livre. Rever estes diplomas quando sair a transposição da diretiva europeia dos edifícios (UE 2024/1275), que deve mudar os máximos de U.

### Pagas: o que já chegou

Recebidas do Nuno em 29/12/2026, para consulta. Várias são rascunhos, edições antigas ou cópias com licença de outras entidades: servem para perceber o método, não para citar como norma em vigor num projeto.

| Documento | O que chegou | Resolve? |
|---|---|---|
| EN ISO 6946 | Projeto de 2015, completo | Sim. Dá também as correções do anexo F: a da chuva já está na app, as outras não |
| EN ISO 10211 | Edição de 2017, com 64 páginas, só vista em linha; e a parte 1 de 1995, digitalizada (quatro páginas em branco: 15, 17, 20 e 48 do PDF) | Sim. O anexo C da edição de 2017 traz os casos de teste para validar um cálculo em 2D |
| EN ISO 14683 | Amostra de 2017, sem o anexo C (valores por defeito) | Não, mas dispensa-se: a app usa os ψ da tabela 34 do Manual SCE |
| EN ISO 13370 | Amostra de 2017, que acaba antes das fórmulas (secção 7); e uma tese da Universidade Chalmers sobre perdas pelo solo, que não é a norma | Não, mas dispensa-se: as tabelas 27 a 31 do Manual SCE dão os U |
| EN ISO 10077-1 | Documento de trabalho de 2014, 54 páginas. Só vi a capa | Em parte: rascunho |
| EN ISO 10077-2 | Documento de trabalho de agosto de 2000, 27 páginas | Em parte: dá o método e casos de teste, mas é anterior à norma publicada |
| EN ISO 10456 | Amostra de 11 páginas da edição de 2007 | Não: faltam os quadros de λ e μ |
| EN 12354-1 | Edição de 2000, completa, com exemplos (anexo H). Substituída pela de 2017 | Sim, para estimar o som aéreo |
| NP EN 1991-1-1 | Edição de 2009, com anexo nacional | Sim. Forças em guardas no quadro 6.12, que falta ler |
| EN 13967 | DIN EN 13967:2017, completa, em inglês | Sim |
| EN 13252 | DIN EN 13252:2016, 49 páginas. Só vi a capa | Provavelmente sim |
| Isostud e Blackproof | Fichas comerciais de membranas | Não são normas. Úteis como exemplo de produto |
| Eurocódigos 1-4 (vento), 2-1-1, 2-1-2, 2-2, 3-1-8 e 5-1-2 | Só pré-visualizações bloqueadas | Não. Exceto a 2-1-1, também não são as partes da lista |

### Teses e relatórios recebidos

Recebidos do Nuno em 29/12/2026. Nenhum é norma nem traz os quadros da EN ISO 10456 ou o texto completo da EN ISO 12354-2. Pesquisados por tema, não lidos de ponta a ponta.

| Documento | O que serve |
|---|---|
| N. Flexeder, «Monitoring wood moisture content», TU Munique, 2024 | Cita dois λ da EN ISO 10456 para madeira: 0,12 W/(m·K) com 450 kg/m³ e 0,13 com 500 kg/m³ (p. 41). A app usa 0,15, do ITE 50: do lado da segurança |
| M. El Assaad, tese da Universidade Bretagne Sud, 2024 | Humidade e isolantes de base vegetal. Em paredes leves de madeira, a passagem de vapor chegou a subir o U medido em 30% (p. 137). A app não conta este efeito |
| H. Johra, «Thermal properties of common building materials», Universidade de Aalborg, 2019 | Só gráficos: os valores estão num ficheiro Excel à parte, que não veio. Sem μ. Mistura fontes, incluindo a EN ISO 10456 |
| C. Simmons, tese da Universidade de Luleå, 2009 | Margem a deixar entre o cálculo pela EN 12354 e a exigência, em construção pesada: 2 dB no som aéreo (R′w) e na percussão (L′n,w), verificada por uma só medição (quadro 6, p. 41). Casos nórdicos |
| C. Andrade, tese da Universidade de Valladolid, 2009 | Num caso real de tijolo em Espanha, o método detalhado da EN 12354-1 deu o valor medido (39 dB) e o simplificado deu 41 dB (p. 257 e 258) |
| M. Anjos, dissertação da FCT-UNL, 2013 | Inquérito sobre conforto acústico em três empreendimentos de Lisboa. Contexto, sem dados para a app |
| G. Lopes, «Isolamento activo a ruídos de percussão em pavimento flutuante», IST, 2009 | Traz as fórmulas da EN 12354-2:2000 para a percussão, incluindo a simplificada (p. 7 a 10) |
| A. Ferreira, «Soluções Técnicas para Isolamento Sonoro de Edifícios de Habitação», IST, 2007 | ΔLw de 29 pisos flutuantes à venda em Portugal, dado pelos fabricantes (tabelas 4.1 a 4.4, p. 56 a 68): cortiça, lã mineral, fibra de coco, borracha e polietileno. Com aglomerado negro de cortiça: 23 dB com 10 mm, 21 a 22 dB com 20 mm, 20 dB com 40 mm |
| N. Silva, relatório de estágio de mestrado, ISEP, 2016 | O quadro de K completo (p. 50), igual ao da FEUP. ΔLw de cortiça sob 40 mm de betonilha com tacos de pinho (tabela 3.7, p. 52): 18 a 19 dB com 10 mm, 20 dB com 20 e com 40 mm |
| B. Fengler e outros, artigo da Giner (ID163) | Num edifício real no Brasil, a EN 12354:2000 e a ISO 12354:2017 deram a mesma percussão, com 1 dB de diferença no máximo. Medido: 79 dB; calculado: 80 dB pelas duas |
| J. Pietilä, tese de mestrado, Universidade Aalto, 2022 | Compara cálculo e medição da percussão com o método detalhado. Não traz valores para a app |
| F. Couto, resumo alargado | Som abaixo de 200 Hz. Fora do que a app calcula |
| J. Pérez-Bella e outros, Energy and Buildings, 2015 (versão publicada do artigo de Saragoça) | Coeficientes da EN ISO 10456 para corrigir λ. Temperatura: 0,0026 a 0,0069 por K nos isolantes, 0,001 a 0,003 em alvenaria e betão. Humidade em volume: 1,8 a 5,0 nos isolantes, 4 a 10 em alvenaria e betão (p. 156 e 157). São intervalos, não o quadro por material |
| A. Nassiri, trabalho final, Arcada, 2019 | Fórmula da correção da humidade e o coeficiente da lã mineral: 4 (p. 17 e 18) |
| T. Schoch e O. Kreft, Xella, 2011 | Betão celular: coeficiente 4 kg/kg, da DIN EN 1745. Com muita humidade a fórmula da norma exagera (p. 45 e 46) |
| A. Castro, dissertação da FEUP, 2017 | Escolha de isolantes e regras contra condensações. Sem quadros da EN ISO 10456 |
| M. El Assaad e outros, artigos de 2023 e 2024 | Medição de λ em isolantes húmidos. Sem quadros da norma |
| E. Latif, [Materials 17(2) 486, 2024](https://www.mdpi.com/1996-1944/17/2/486) | Isolantes de cânhamo: valores medidos pela autora, não os da norma |

Se a app passar a estimar o som entre compartimentos, usar o método detalhado e mostrar a margem de 2 dB.

### Correções da EN ISO 6946

A da chuva está na app desde 2026-12-29 (`src/modelo/chuva.ts`). As outras duas estão por fazer.

| Correção | Dados | Secção do projeto de 2015 |
|---|---|---|
| Chuva em cobertura invertida, só com XPS | ΔU = p · f·x · (R1/RT)²; f·x = 0,04 com uma camada de placas de topo e brita; p por defeito de 3 mm/dia | F.4 e quadro B.6 |
| Fixações que atravessam o isolamento | fator 0,8 com atravessamento total; pede λ, secção e número por m² | F.3.2 |
| Folgas no isolamento | ΔU″ de 0, 0,01 ou 0,04 W/(m²·K), conforme a montagem | F.2 |

Confirmação da correção da chuva (2026-12-29): o boletim 4 do BBA (2020, gratuito) cita o anexo F.4 da edição de 2017 com a mesma fórmula e x = 0,04. Dá também f sem ensaio: 1,0 para juntas de topo e 0,75 para juntas a meia madeira, com brita ou lajetas em apoios; 0,5 para cobertura ajardinada ou com betão por cima. Com ensaio, recomenda f de 0,025 no mínimo. Conta a chuva de outubro a maio, a dividir por 243 dias. https://www.bbacerts.co.uk/wp-content/uploads/2020/11/Datasheet_Bulletin_No4i8_2020_Final.pdf

Chuva em Portugal: não se encontrou valor nacional para p. As normais do IPMA de 1991 a 2020 dão a precipitação mensal por estação. O ERA5 de 2015 a 2024 (open-meteo.com) dá menos do que o IPMA em Lisboa (1,8 contra 2,7 mm/dia) e em Faro (1,4 contra 1,7), e um pouco mais no Porto e em Braga. Por isso a app usa a média do ERA5 da cidade, mas nunca menos de 3 mm/dia. O utilizador pode escrever o valor do IPMA, com a fonte.

Confirmar na edição de 2017 os números das fixações e das folgas, antes de os pôr na app, e os 3 mm/dia do quadro B.6, que a app usa a partir do projeto de 2015. Diferença conhecida: em caixas de ar com menos de 5 mm a norma interpola a partir de zero; a app conta zero, do lado da segurança.

### Método de cálculo tirado de teses e relatórios públicos

Procura feita em 29/12/2026. Servem para programar o cálculo; num projeto, a norma a citar continua a ser a publicada.

| Norma | O que se encontrou | Fecha a falta? |
|---|---|---|
| EN ISO 10077-2 | [Relatório LNEC 238/2019](https://repositorio.lnec.pt/bitstream/123456789/1011734/2/Rel%20238_2019%20dspace.pdf): fórmulas de Uf e Ψ, condições de fronteira, λ dos materiais e intervalos aceites nos dez casos de teste da edição de 2017. Avisa que os desenhos dos casos 6 e 10 dessa edição não batem certo com os resultados | Sim para o método, com a linha seguinte |
| EN ISO 10077-2, caixas de ar | [Artigo sobre o SPHinXsys, 2025](https://arxiv.org/pdf/2501.08795), p. 9 a 12: condutibilidade equivalente das caixas fechadas (com 1,57 e 2,11 W/(m²·K)), retângulo equivalente, e o dobro para as pouco ventiladas (abertura de 2 a 10 mm). Segue a edição de 2012 e bate certo com os casos D2, D4 e D7. [Artigo de 2015](https://iopscience.iop.org/article/10.1088/1742-6596/655/1/012025/pdf): a fórmula da radiação, com aviso de erro maior em superfícies pouco emissivas | Sim; a constante 0,025 vem do rascunho de 2000 |
| EN ISO 10077-1 | [Relatório de estágio de A. Amaral, IPP, 2017](https://recipp.ipp.pt/bitstreams/ecb6783f-4e0f-4908-b13d-23b906f9ca2b/download): fórmula de Uw. A [edição de 2006 adotada pela Etiópia](https://archive.org/details/et.iso.10077.1.2006), publicada como ato oficial, traz os anexos com Ug, Uf e Ψg | Sim para o método; os quadros são da edição de 2006 |
| EN ISO 12354-2 | Fórmula simplificada em G. Lopes (IST, 2009): L = 164 − 35·log(m′) + K − ΔLw. Vale para lajes de betão de 100 a 600 kg/m² ([FEUP](https://repositorio-aberto.up.pt/bitstream/10216/127988/2/410010.pdf), p. 43 do PDF) | Sim, com a linha seguinte; é a edição de 2000 |
| EN 12354-2, quadro de K | [Dissertação da FEUP, 2016](https://repositorio-aberto.up.pt/bitstream/10216/85449/2/144117.pdf), quadro 5.19, p. 87 (p. 111 do PDF): K de 0 a 6 dB, para pavimentos de 100 a 900 kg/m² e paredes de 100 a 500 kg/m². A dissertação chama-lhe «excerto» | Sim |
| NP 4491 | Dissertações da FEUP de 2021 e 2024 | Sim, para as medidas que a app usa |
| EN ISO 10456 | [Tese de C. Mesquita, UPM, 2012](https://oa.upm.es/14898/1/CARLOS_ALEXANDRE_COUTINHO_MESQUITA.pdf), quadros 2-25, 2-27 e 2-29 (p. 97 a 103): Sd de películas e μ de isolantes, pedra e madeira da EN 12524:2000, a norma anterior. [Artigo de Saragoça, 2014](https://zaguan.unizar.es/record/150616/files/texto_completo.pdf): o método de correção de λ pela temperatura e pela humidade | Em parte: faltam λ, betões, tijolos, membranas e a coluna a seco. A app já tem λ do ITE 50 e do CTE, e μ de fonte citada |
| EN ISO 10456, comparação | H. Johra, [relatório 289 da Universidade de Aalborg, 2021](https://doi.org/10.54337/aau456230861): cerca de 2100 linhas com λ, massa volúmica e calor específico, de mais de 100 fontes. Os valores estão num Excel à parte, na página do relatório; o PDF só tem gráficos. Não tem μ | Em parte: falta receber o Excel |
| EN ISO 10456, μ a seco e húmido | [RIBuild, 2020](https://zenodo.org/records/3834308), licença CC BY 4.0: λ e μ de sistemas de isolamento e de materiais de edifícios antigos, por produto | Em parte: são valores de produtos, não os da norma |
| EN 12354-2, piso flutuante (ΔLw) | [Catálogo do CTE](https://www.codigotecnico.org/pdf/Programas/CEC/CAT-EC-v06.3_marzo_10.pdf), 4.5.1 (p. 115 a 117 do PDF): ΔLw com 50 mm de argamassa sobre lã mineral, polietileno e EPS elastificado. O [DB-HR](https://www.codigotecnico.org/pdf/Documentos/HR/DBHR.pdf), A.26, dá também Ln,w = 164 − 35·log(m) e pede que a laje pese pelo menos o dobro do piso flutuante | Sim |
| EN 13969 | Nenhuma tese ou artigo aberto com os requisitos; só fichas de produto | Não. Usos: tipo A contra a humidade do solo, tipo T contra a água no terreno |
| EN ISO 10077-1:2017, o que mudou | [Amostra oficial](https://cdn.standards.iteh.ai/samples/67090/185929fb4c224b98be141992677c3e89/ISO-10077-1-2017.pdf): o prefácio chama-lhe revisão menor da de 2006. A fórmula de Uw passou a contar as travessas do vidro; alguns valores foram arredondados a dois algarismos | Sim: a edição de 2006 chega para estimar |
| EN ISO 10077-2:2017, caixas de ar | [Amostra oficial](https://cdn.standards.iteh.ai/samples/64995/9230537d19e742a981d750afde502240/ISO-10077-2-2017.pdf), 5.2: o método da condutibilidade equivalente é igual ao da edição de 2012; o da radiosidade é novo. Validação: L2D a menos de 3% dos casos de teste. Há uma [emenda de 2024](https://www.buildwise.be/en/standards-and-regulations/standards-regulations/en-iso-10077-2-a1-en/) que corrige figuras e valores de referência | Sim para o método. Confirmar os casos de teste na emenda |
| EN ISO 12354-2:2017 | [Amostra oficial](https://cdn.standards.iteh.ai/samples/70243/e695085879664879a6bc43f695fb6c0a/ISO-12354-2-2017.pdf): mantém um modelo simplificado (4.3), mas a amostra acaba antes das fórmulas | Em parte: não se confirma que o quadro de K continue. A fórmula da app é a da edição de 2000 |
| EN 13969:2004 | [Amostra oficial](https://cdn.standards.iteh.ai/samples/12766/1eae10a6fdc54dffa5dc432df429c5f3/SIST-EN-13969-2005.pdf): tipo A contra água sem pressão, tipo T contra água sob pressão. [DA 139 do LNEC](https://www.imperalum.com/cms/wp-content/uploads/2020/01/CER-pt-LNEC-DA-139.pdf): sobreposição mínima de 0,10 m, primário, camada de proteção e drenagem. Era válido até 30/04/2026: ver no LNEC se foi renovado | Sim para desenhar. As pressões de ensaio (2 e 60 kPa) não estão confirmadas |
| NP 4491:2009, referência | «Guardas para edifícios. Características dimensionais e métodos de ensaio», IPQ. A [Ordem dos Arquitetos](http://www.oasrn.org/comunicacao.php?pag=arq_detmensageiro&id1=387&id2=5376) anunciou a publicação | Sim para a bibliografia. As medidas da app citam o projeto da norma, que foi o texto lido |

Comparação dos μ da app com os da EN 12524 nessa tese: iguais na lã mineral (1), na cortiça (5) e no PIR (60); dentro do intervalo que a app já indica no EPS (60), no XPS (150), na fibra de madeira (5) e na madeira (20 a 50). Nada a corrigir.

Aviso para a percussão: ensaios em edifícios portugueses deram cerca de 5 dB pior do que a fórmula simplificada. D. Mateus e P. Santos ([Universidade de Coimbra, 2008](https://www.sea-acustica.es/archivo/publicaciones/Coimbra08_id114.pdf)) aconselham trocar 164 por 169. A app usa 169 e di-lo no relatório (`src/modelo/passos.ts`).

### Sol e sombreamentos nas janelas

Na app desde 2026-12-30 (`src/modelo/sol.ts`), sem normas pagas. O horizonte (Fh) não entra: só conta no inverno e no edifício inteiro.

| Regra | Onde |
|---|---|
| gtot · Fo · Ff ≤ gtot,máx, com todas as proteções ativadas. Mais exigente se os vidros passarem 15% do pavimento (habitação) ou 30% da fachada (serviços). Norte isento | Portaria 138-I/2021, anexo I, 2.2, g) a m), e tabela 8 |
| gtot por proteção, interior ou exterior, cor e vidro. Contam de fora para dentro, até à primeira opaca | Manual SCE, 8.3, equações 19 a 23 e tabela 48 |
| Inverno: as móveis não contam, as fixas contam sempre | Manual SCE, 8.3.1.1 |
| Verão: as móveis contam uma parte do tempo, conforme a orientação | Manual SCE, equações 26 a 30 e tabelas 49 e 50 |
| Palas e varandas (Fo), palas verticais (Ff) e horizonte (Fh), pelo ângulo | Manual SCE, 8.4, tabelas 53 a 57 |
| Zona de verão, pela NUTS III e altitude | Manual SCE, tabelas 8 e 10 |
| Fator solar do vidro, sem ficha | Manual SCE, tabela 51; com ficha, EN 410 |

Tabela 54 do Manual, Madeira, sul, 30°: o valor impresso, 0,45, foge à sequência e parece gralha. Usa-se como está impresso.

### Fontes da lista de 30/12/2026

Lidas para fechar o que faltava. Os números são referências, sem copiar quadros.

| Documento | O que dá | Fecha? |
|---|---|---|
| EN ISO 6946:2017 | [BR 443, BRE e CIBSE](https://www.cibse.org/media/wzrjrf3l/conventions-for-u-value-calculations.pdf), p. 22 a 27, que cita a edição de 2017: folgas de 0, 0,01 e 0,04 W/(m²·K) para os níveis 0, 1 e 2, com o nível 1 por defeito, em paredes e coberturas; f·x da chuva de 0,04 em juntas de topo com cobertura aberta e 0,03 com encaixe; correções dispensadas abaixo de 3% do U | As folgas (F.2), sim. Faltam os 3 mm/dia do quadro B.6 e o fator 0,8 das fixações |
| EN ISO 52022-1:2017 | O número está certo (substitui a EN 13363-1). A amostra oficial dá os limites: g de 0,15 a 0,85, lâminas sem sol direto, desvio de +0,10 a −0,02, e não serve para os ganhos de inverno. O [artigo da REHVA](https://www.rehva.eu/fileadmin/REHVA_Journal/REHVA_Journal_2016/RJ_issue_6/p.31/31-33_RJ1606_WEB.pdf) não traz as fórmulas | Não. A app usa a tabela 48 do Manual ou o gtot da ficha do fabricante |
| Lâminas inclinadas | [Valores da WAREMA, 2022](https://sls.warema.com/513129EN), vidro triplo com g 0,53: gtot de 0,03 a 0,05 fechado e de 0,05 a 0,10 com lâminas a 45° | São de um fabricante: entram pela ficha, não por defeito |
| EN ISO 10077-1:2017 | [Exemplo da Physibel](https://www.physibel.be/uploads/knowledge_bases/document/74/B10-THERMAL%20TRANSMITTANCE%20OF%20A%20WINDOW%20ACCORDING%20TO%20EN%20ISO%2010077.pdf?t=1782807491): a mesma fórmula de Uw | A fórmula, sim |
| EN ISO 10456:2007 | O ficheiro recebido é a BS EN 12524:2000, a norma anterior, em cópia com licença de biblioteca: só consulta. Os λ e μ da app são coerentes com ela. [Sonderegger e Niemz, 2009](https://doi.org/10.3929/ethz-b-000021316) mediram placas de madeira: OSB com λ de 0,098 a 0,106 e μ de 99 a 139 a seco | Nada a corrigir. A edição de 2007 não foi lida |
| EN ISO 12354-2:2017 | [Silva, Patrício e Antonio, Euronoise 2012](https://repositorio.lnec.pt/bitstream/123456789/1003750/1/EURONOISE%202012_Praga_JPatricio.pdf): 12 camadas resilientes, ensaio e cálculo de 2000 a cerca de 2 dB; três ensaios em obra a 1 ou 2 dB | Não: o quadro de K de 2017 continua por confirmar |

Não abriram: ResearchGate, ScienceDirect e INRIM recusam o acesso, HAL e Aalto pedem verificação humana. Um relatório de ensaio de caixilhos vinha marcado como confidencial e não foi usado.

### Pagas: o que ainda falta

Nenhuma impede o que a app faz ou vai fazer a seguir. Só valem a pena para citar num projeto ou confirmar um valor.

| Documento | O que ficava por confirmar |
|---|---|
| EN ISO 10456:2007, completa | Os quadros de λ e μ por material. A app já usa valores com fonte: LNEC, Guia SCE e catálogo do CTE |
| EN ISO 12354-2:2017 | Se o quadro de K do método simplificado se mantém |
| EN ISO 10077-1 e 10077-2:2017 | Os quadros revistos e os casos de teste com a emenda de 2024, só se a app passar a calcular caixilhos |
| EN ISO 6946:2017, completa | Os 3 mm/dia do quadro B.6 e o fator 0,8 das fixações (F.3), lidos no projeto de 2015. As folgas (F.2) estão confirmadas |
| EN ISO 52022-1:2017 | Fator solar do vidro com a proteção, quando o produto não está na tabela 48 do Manual SCE |
| EN 13969 | As pressões do ensaio de estanquidade |
| NP 4491:2009, versão final | Se as medidas são iguais às do projeto da norma |

Não fazem falta: EN ISO 13370 e EN ISO 14683 (o Manual SCE cobre o que a app usa) e os Eurocódigos 2, 3 e 5 (a app não verifica estruturas). As edições indicadas vêm de memória, salvo as de documentos recebidos: confirmar no IPQ.
