// Os 308 concelhos por NUTS III e os graus-dias de cada região, para as zonas climáticas de inverno e de verão.
// Manual SCE (sce.pt, fevereiro de 2024): tabela 116 (concelhos) e tabelas 9 e 10 (valores e declives). São as NUTS III do DL 68/2008, que o Manual usa, e não as atuais.
/** Altitude de referência (m), graus-dias a essa altitude (°C) e declive (°C/km). */
export type Referencia = [z: number, gd: number, a: number]
export const NUTS: Record<string, { ref: Referencia; /** Temperatura média do ar no verão à mesma altitude (°C) e declive (°C/km). Tabela 10. */ verao: [t: number, a: number]; concelhos: string[] }> = {
  'Alentejo Central': { ref: [221, 1150, 1100], verao: [24.3, 0], concelhos: 'Alandroal, Arraiolos, Borba, Estremoz, Évora, Montemor-o-Novo, Mora, Mourão, Portel, Redondo, Reguengos de Monsaraz, Vendas Novas, Viana do Alentejo, Vila Viçosa'.split(', ') },
  'Alentejo Litoral': { ref: [88, 1089, 1100], verao: [22.2, 0], concelhos: 'Alcácer do Sal, Grândola, Odemira, Santiago do Cacém, Sines'.split(', ') },
  'Algarve': { ref: [145, 987, 1800], verao: [23.1, 0], concelhos: 'Albufeira, Alcoutim, Aljezur, Castro Marim, Faro, Lagoa (Algarve), Lagos, Loulé, Monchique, Olhão, Portimão, S. Brás de Alportel, Silves, Tavira, Vila do Bispo, Vila Real de Santo António'.split(', ') },
  'Alto Alentejo': { ref: [246, 1221, 1200], verao: [24.5, 0], concelhos: 'Alter do Chão, Arronches, Avis, Campo Maior, Castelo de Vide, Crato, Elvas, Fronteira, Gavião, Marvão, Monforte, Nisa, Ponte de Sor, Portalegre, Sousel'.split(', ') },
  'Alto Trás-os-Montes': { ref: [680, 2015, 1400], verao: [21.5, -7], concelhos: 'Alfândega da Fé, Boticas, Bragança, Chaves, Macedo de Cavaleiros, Miranda do Douro, Mirandela, Mogadouro, Montalegre, Ribeira de Pena, Valpaços, Vila Flor, Vila Pouca de Aguiar, Vimioso, Vinhais'.split(', ') },
  'Ave': { ref: [426, 1653, 1500], verao: [20.8, -3], concelhos: 'Cabeceiras de Basto, Fafe, Guimarães, Mondim de Basto, Póvoa de Lanhoso, Vieira do Minho, Vila Nova de Famalicão, Vizela'.split(', ') },
  'Baixo Alentejo': { ref: [178, 1068, 1000], verao: [24.7, 0], concelhos: 'Aljustrel, Almodôvar, Alvito, Barrancos, Beja, Castro Verde, Cuba, Ferreira do Alentejo, Mértola, Moura, Ourique, Serpa, Vidigueira'.split(', ') },
  'Baixo Mondego': { ref: [67, 1304, 1000], verao: [20.9, 0], concelhos: 'Cantanhede, Coimbra, Condeixa-a-Nova, Figueira da Foz, Mealhada, Mira, Montemor-o-Velho, Mortágua, Penacova, Soure'.split(', ') },
  'Baixo Vouga': { ref: [50, 1337, 1100], verao: [20.6, -2], concelhos: 'Águeda, Albergaria-a-Velha, Anadia, Aveiro, Estarreja, Ílhavo, Murtosa, Oliveira do Bairro, Ovar, Sever do Vouga, Vagos'.split(', ') },
  'Beira Interior Norte': { ref: [717, 1924, 1000], verao: [21.7, -5], concelhos: 'Almeida, Celorico da Beira, Figueira de Castelo Rodrigo, Guarda, Manteigas, Mêda, Pinhel, Sabugal, Trancoso'.split(', ') },
  'Beira Interior Sul': { ref: [328, 1274, 1800], verao: [25.3, -7], concelhos: 'Castelo Branco, Idanha-a-Nova, Penamacor, Vila Velha de Ródão'.split(', ') },
  'Cávado': { ref: [171, 1491, 1300], verao: [20.7, -3], concelhos: 'Amares, Barcelos, Braga, Esposende, Terras de Bouro, Vila Verde'.split(', ') },
  'Cova da Beira': { ref: [507, 1687, 1400], verao: [22.5, -6], concelhos: 'Belmonte, Covilhã, Fundão'.split(', ') },
  'Dão-Lafões': { ref: [497, 1702, 1900], verao: [21.2, -3], concelhos: 'Aguiar da Beira, Carregal do Sal, Castro Daire, Mangualde, Nelas, Oliveira de Frades, Penalva do Castelo, Santa Comba Dão, São Pedro do Sul, Sátão, Tondela, Vila Nova de Paiva, Viseu, Vouzela'.split(', ') },
  'Douro': { ref: [579, 1764, 1400], verao: [22.7, -6], concelhos: 'Alijó, Armamar, Carrazeda de Ansiães, Freixo de Espada à Cinta, Lamego, Mesão Frio, Moimenta da Beira, Murça, Penedono, Peso da Régua, Sabrosa, Santa Marta de Penaguião, São João da Pesqueira, Sernancelhe, Tabuaço, Tarouca, Torre de Moncorvo, Vila Nova de Foz Côa, Vila Real'.split(', ') },
  'Entre Douro e Vouga': { ref: [298, 1544, 1400], verao: [20.6, -3], concelhos: 'Arouca, Oliveira de Azeméis, Santa Maria da Feira, São João da Madeira, Vale de Cambra'.split(', ') },
  'Grande Lisboa': { ref: [109, 1071, 1700], verao: [21.7, -10], concelhos: 'Amadora, Cascais, Lisboa, Loures, Mafra, Odivelas, Oeiras, Sintra, Vila Franca de Xira'.split(', ') },
  'Grande Porto': { ref: [94, 1250, 1600], verao: [20.9, 0], concelhos: 'Espinho, Gondomar, Maia, Matosinhos, Porto, Póvoa de Varzim, Santo Tirso, Trofa, Valongo, Vila do Conde, Vila Nova de Gaia'.split(', ') },
  'Lezíria do Tejo': { ref: [73, 1135, 2700], verao: [23.1, -6], concelhos: 'Almeirim, Alpiarça, Azambuja, Benavente, Cartaxo, Chamusca, Coruche, Golegã, Rio Maior, Salvaterra de Magos, Santarém'.split(', ') },
  'Médio Tejo': { ref: [168, 1330, 1300], verao: [22.1, -7], concelhos: 'Abrantes, Alcanena, Constância, Entroncamento, Ferreira do Zêzere, Mação, Ourém, Sardoal, Tomar, Torres Novas, Vila Nova da Barquinha'.split(', ') },
  'Minho-Lima': { ref: [268, 1629, 1500], verao: [20.5, -4], concelhos: 'Arcos de Valdevez, Caminha, Melgaço, Monção, Paredes de Coura, Ponte da Barca, Ponte de Lima, Valença, Viana do Castelo, Vila Nova de Cerveira'.split(', ') },
  'Oeste': { ref: [99, 1165, 2200], verao: [21, 0], concelhos: 'Alcobaça, Alenquer, Arruda dos Vinhos, Bombarral, Cadaval, Caldas da Rainha, Lourinhã, Nazaré, Óbidos, Peniche, Sobral de Monte Agraço, Torres Vedras'.split(', ') },
  'Península de Setúbal': { ref: [47, 1045, 1500], verao: [22.8, -5], concelhos: 'Alcochete, Almada, Barreiro, Moita, Montijo, Palmela, Seixal, Sesimbra, Setúbal'.split(', ') },
  'Pinhal Interior Norte': { ref: [361, 1555, 1600], verao: [21.2, -2], concelhos: 'Alvaiázere, Ansião, Arganil, Castanheira de Pera, Figueiró dos Vinhos, Góis, Lousã, Miranda do Corvo, Oliveira do Hospital, Pampilhosa da Serra, Pedrógão Grande, Penela, Tábua, Vila Nova de Poiares'.split(', ') },
  'Pinhal Interior Sul': { ref: [361, 1511, 1500], verao: [22.4, -3], concelhos: 'Oleiros, Proença-a-Nova, Sertã, Vila de Rei'.split(', ') },
  'Pinhal Litoral': { ref: [126, 1323, 1900], verao: [20.1, -2], concelhos: 'Batalha, Leiria, Marinha Grande, Pombal, Porto de Mós'.split(', ') },
  'RA da Madeira': { ref: [380, 818, 1500], verao: [20.2, -6], concelhos: 'Calheta (Madeira), Câmara de Lobos, Funchal, Machico, Ponta do Sol, Porto Moniz, Porto Santo, Ribeira Brava, Santa Cruz, Santana, São Vicente'.split(', ') },
  'RA dos Açores': { ref: [10, 604, 1500], verao: [21.3, -6], concelhos: 'Angra do Heroísmo, Calheta (Açores), Horta, Lagoa (Açores), Lajes das Flores, Lajes do Pico, Madalena, Nordeste, Ponta Delgada, Povoação, Praia da Vitória, Ribeira Grande, Santa Cruz da Graciosa, Santa Cruz das Flores, São Roque do Pico, Velas, Vila do Corvo, Vila do Porto, Vila Franca do Campo'.split(', ') },
  'Serra da Estrela': { ref: [553, 1851, 1600], verao: [21, -4], concelhos: 'Fornos de Algodres, Gouveia, Seia'.split(', ') },
  'Tâmega': { ref: [320, 1570, 1600], verao: [21.4, -3], concelhos: 'Amarante, Baião, Castelo de Paiva, Celorico de Basto, Cinfães, Felgueiras, Lousada, Marco de Canaveses, Paços de Ferreira, Paredes, Penafiel, Resende'.split(', ') },
}
const REGIOES = new Map(Object.entries(NUTS).flatMap(([nuts, { concelhos }]) => concelhos.map((c) => [c, nuts] as const)))
export const CONCELHOS = [...REGIOES.keys()].sort((a, b) => a.localeCompare(b, 'pt'))
export const nutsDe = (concelho: string): string | null => REGIOES.get(concelho) ?? null
/** O ponto mais alto do país, no Pico, tem 2351 m. */
export const ALTITUDE_MAX = 2351
