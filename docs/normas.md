# Normas e legislação

Registo do que a app já usa e do que lhe falta. Atualizado em 29/12/2026.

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
| EN ISO 6946 | Coeficiente U | Só o método, por fontes indiretas |
| ITE 50, do LNEC | Condutibilidades térmicas | Publicação |
| CTE, código espanhol: DB HS 1, DB SUA 1 e DB SUA 2 | Impermeabilização, guardas e vidro, onde não há regra portuguesa conhecida | Documentos oficiais. Não obriga em Portugal |
| Portaria 138-I/2021, anexo I, 1.2 | U máximo por zona climática, separador «Exigências» (`exigencias.ts`) | Texto do Diário da República, tabelas 1 a 6. Só as tabelas 1 a 4 estão na app |
| Manual SCE, versão publicada em sce.pt em fevereiro de 2024 | Zonas climáticas (tabelas 7, 9 e 116) e ψ por defeito (tabela 34, só em texto) | As tabelas usadas são iguais às da versão de 2021 |
| RRAE (DL 129/2002), redação do DL 96/2008 | Índices de som pedidos, artigos 5.º e 6.º | Texto do Diário da República. O DL 95/2019 só muda o n.º 8 do artigo 5.º, para a reabilitação |
| RT-SCIE (Portaria 1532/2008), redação da Portaria 135/2020 | Reação ao fogo: artigo 7.º, quadros III a V, e artigo 10.º, n.os 11 e 12 | Texto do Diário da República. As alturas (9, 28 e 50 m) são do anexo I |
| RGEU (DL 38 382/1951), artigo 46.º | Degraus em habitação coletiva: até 193 mm de espelho e desde 250 mm de cobertor; 175 e 280 mm com três a cinco pisos sem elevador. Regra dada à IA | Cópia da Câmara de Viseu. Em vigor à data, segundo o Diário da República; a revogação foi adiada |
| EN 12600 | Classes de rotura do vidro | Citada através do CTE |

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

## Em falta, por ordem de utilidade

### Gratuitas

| Documento | Para quê |
|---|---|
| Manual SCE, tabelas 27 a 31 | U de pavimentos e paredes enterradas, a partir da profundidade e da dimensão do piso. Já lidas; falta a app pedir essas medidas |
| Portaria 138-I/2021, tabela 6 | U máximo de janelas. A app ainda não calcula janelas |
| RT-SCIE, artigos 7.º a 10.º | Resistência ao fogo de faixas entre vãos, empenas e coberturas |
| Publicação do LNEC sobre ETICS (projeto WGB_Shield) | Remates e durabilidade. Encontrada, por ler |

Os guias do LNEC sobre fachadas ventiladas não foram encontrados em acesso livre. Rever estes diplomas quando sair a transposição da diretiva europeia dos edifícios (UE 2024/1275), que deve mudar os máximos de U.

### Pagas

| Prioridade | Documento | Para quê |
|---|---|---|
| 1 | NP 4491:2009, versão final | Tirar a reserva das notas das guardas |
| 1 | EN ISO 13370 | U de pavimentos térreos e paredes enterradas |
| 1 | EN ISO 6946 | Confirmar o método do U no texto da norma |
| 2 | EN ISO 10211 e EN ISO 14683 | Calcular pontes térmicas (ψ) e valores por defeito |
| 2 | EN ISO 10077-1 e 10077-2 | U de janelas |
| 2 | EN ISO 10456 | Valores de projeto de λ e μ |
| 3 | EN ISO 12354-1 e 12354-2 | Estimar o isolamento sonoro |
| 3 | EN 1991-1-1, EN 1992-1-1, EN 1993-1-1 e EN 1995-1-1, com os anexos nacionais | Cargas nas guardas, recobrimentos e secções. Só apoio: o cálculo é do projeto de estruturas |
| 3 | EN 13967, EN 13969 e EN 13252 | Membranas enterradas e geotêxteis de drenagem |

Os títulos e as edições das normas em falta vêm de memória: confirmar no IPQ antes de comprar.
