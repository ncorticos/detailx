# DetailX, aplicação de detalhes construtivos

Desenhar pormenores construtivos à escala 1:5 a 1:20, com camadas, legenda por arte, relatórios, PDF, SVG e DXF. Corre toda no browser: os projetos ficam em ficheiros JSON de quem os faz e não são enviados para nenhum servidor.

Página: https://ncorticos.github.io/detailx/ (a app está em `app/`)

- `npm install` instala; `npm run dev` abre em http://localhost:5188 (a app em /app/); `npm test` corre os testes.
- `src/modelo`: geometria, camadas, cotas, materiais, tramas, legenda e vista (funções puras, com testes).
- `docs/normas.md`: normas e legislação já usadas, com a versão lida e os números, e as que faltam, por ordem de utilidade.
- `src/estado`: documento, histórico, seleção e layers.
- `src/exportar`: PDF, SVG e DXF, todos a partir das formas de `src/modelo/desenho.ts`. `layersDxf.ts` decide os layers do DXF: por arte, por arte e material, ou como no desenho.
- `src/modelo/modelos`: modelos de partida. `pontesTermicas.ts` tem seis ligações onde a estrutura se aproxima do exterior, desenhadas para esta app; a medida de cada uma é o isolamento que a corrige. Uma peça que as medidas não pedem vem a `null` e guarda o lugar, para `remodelar.ts` a poder pôr e tirar.
- `src/modelo/catalogo`: situações do Catálogo de Pontes Térmicas Lineares (Itecons e ADENE), por tipo de ligação. Já estão os grupos das paredes (`paredes.ts`), dos pavimentos (`pavimentos.ts`), das varandas (`varandas.ts`), das coberturas (`coberturas.ts`) e dos vãos (`vaos.ts`). Cada tipo tem escolhas (parede, pilar, isolamento), o número da ficha e um desenho feito para esta app. Não se copiam desenhos nem valores de ψ: a app liga à ficha. Uma combinação sem ficha é dita como tal.
- `src/modelo/ponteTermica.ts`: zona, setas e contas de cada ponte térmica (o que o separador «Ponte» mostra). As posições seguem `pontesTermicas.ts`: se um modelo mudar de medidas, mudam os dois. `folhaComparacao.ts` faz a folha A4 com e sem correção. Só se dá U onde a conta camada a camada serve.
- `src/modelo/calor2d.ts` e `psi.ts`: calor em duas dimensões por volumes finitos, pela EN ISO 10211, e o ψ de cada detalhe, com medidas interiores. `calor2d.test.ts` tem os dois casos de teste em 2D da norma. Que zonas são interior, exterior ou não úteis diz-se em `ambitoDe` (`ponteTermica.ts`).
- `src/modelo/verga.ts`: altura da verga, 10% do vão. Usam-na os modelos, a caixa de estore do catálogo e o desenho da janela.
- `src/modelo/relatorioPontes.ts`: perdas das ligações do projeto, comprimento × ψ. O ψ é o calculado pela app; quem faz o relatório pode escrever outro, que só conta com a referência. Guarda-se em `psi`, em cada detalhe.
- `src/modelo/versoes.ts`: comentários e versões de cada detalhe, dentro do JSON do projeto. Uma versão guarda o desenho, a escala, os layers e as linhas de cálculo; artes, fichas de materiais e desenho de fundo são sempre os atuais. Uma variante começa sem comentários nem versões.
- `src/modelo/lerDxf.ts` e `fundo.ts`: leitura de um DXF e desenho de fundo. O fundo fica no JSON do projeto, só guia, e não entra na legenda, nas contas nem nas exportações. Limite: 60 000 números (cerca de 15 000 linhas).
- `src/entrada` e `index.html`: página de entrada, com três exemplos (`src/modelo/exemplos.ts`) desenhados e calculados pela app. `app/#exemplo=parede` abre um exemplo; se houver trabalho por guardar, junta-se a ele.
- `src/opiniao` e `opiniao/`: página com quatro perguntas a quem experimenta a app. Só copia as respostas, não envia nada.
- `src/modelo/descrever/desenhoLivre.ts`: pormenor desenhado de raiz por uma IA, em JSON. Lê a lista de peças, recusa o que não existe, avisa do que está mal e faz as contas da app. O formato explica-se em `t.descrever.livre.pedido` e em `exemploDesenho.ts`, que vai no pedido (`pedidoIA.ts`). Um tipo de peça novo tem de entrar nos dois.
- `servidor/`: servidor MCP que liga a app a uma IA de conversa, para um Cloudflare Worker. Usa o mesmo código de `src/modelo`, não guarda nada e não faz parte da página publicada. `npm run servidor` corre-o em http://localhost:5190/ligar; `npm run servidor:publicar` publica-o em https://detalhes-construtivos.ncorticos.workers.dev/ligar (o endereço está em `src/partilha/ligacaoIA.ts`). `vista.ts` é o que aparece dentro da conversa. Os textos estão em `t.servidor`.
- `src/partilha/ligacaoIA.ts`: ligação `app/#ia=…` que abre a app com o pormenor feito na conversa. A app volta a verificar tudo.
- `src/partilha`: ligação e QR. O detalhe vai compactado na parte da ligação depois do #, que não chega ao servidor. Só se partilha uma versão guardada, e só o que se vê no desenho. O endereço publicado está em `ligacao.ts`.
- `src/obra` e `v/`: página para ver o detalhe em obra, sem React. `ligar.ts` também vai por extenso na página que se descarrega, por isso não pode usar nada de fora.
- `src/modelo/termica.ts`: camadas atravessadas pela linha de cálculo e U-value. Valores genéricos em `materiais.ts`, fontes em `fontes.ts`.
- `src/modelo/condensacao.ts`: diagrama de Glaser de janeiro, pelo DA DB-HE/2 espanhol (baseado na EN ISO 13788). O desenho está em `diagramaGlaser.ts`, o texto em `relatorioCondensacao.ts`, o clima em `clima.ts` e a barreira de vapor em `barreiraVapor.ts`.
- `ventilacao` numa linha de cálculo (`termica.ts`): caixa de ar pouco ou muito ventilada, pelo Manual SCE, p. 48 a 52. Muito ventilada, ela e o que está para fora não contam no U, no Glaser nem no balanço anual. O modelo está em `modelos/ventilada.ts` e os remates (arranque, topo, peitoril, padieira e ombreira) em `modelos/ventiladaRemates.ts`.
- `src/modelo/exigencias.ts`: o que a lei portuguesa pede ao elemento, em U, som e reação ao fogo, conforme o edifício, a altura e a zona climática. Só o U é comparado. Texto em `relatorioExigencias.ts`; diplomas e versões em `docs/normas.md`.
- `src/modelo/janela.ts`: Uw de uma janela, da ficha ou estimado pelo Manual SCE (secção 8.1, EN ISO 10077-1), comparado com a tabela 6 da Portaria 138-I/2021. Guarda-se em `janela`, no detalhe. O alumínio e a madeira pedem sempre o Uf e a fonte. Texto e desenho em `relatorioJanela.ts`.
- `src/modelo/sol.ts`: sol no verão pela janela (gtot · Fo · Ff), comparado com a tabela 8 da Portaria 138-I/2021, e fatores para o cálculo do edifício, pelo Manual SCE, 8.3 e 8.4. Proteções por fora, entre vidros e por dentro, móveis ou fixas. Texto em `relatorioSol.ts`; corte e planta com a parede do detalhe em `desenhoJanela.ts`.
- `modelos/coberturaAjardinada.ts`: cobertura ajardinada invertida. Camadas e espessuras mínimas segundo a FLL e a NTJ 11C, lidas em F. Lopes, *Avaliação do desempenho técnico de coberturas verdes*, IST, 2016. A terra tem o valor do catálogo do CTE. A drenagem conta como polietileno maciço no U e como placa sem furos no Glaser: as duas hipóteses são as piores.
- `modelos/claraboia.ts`: claraboia sobre murete em cobertura plana invertida. Os 200 mm de impermeabilização acima da brita são do CTE, DB HS 1, 2.4.4.1.2. O aro de PVC com isolamento, com o vidro duplo do lado quente e um vidro de chuva por cima, segue o princípio das janelas VELUX para cobertura plana (ficha CVU 20Q, corte da página 4), sem copiar o perfil.
- `modelos/corrimao.ts`: corrimão de escada, no suporte à parede e ao longo de um lanço. A altura, os prolongamentos, o diâmetro e as folgas são do DL 163/2006, secções 2.4.9 e 4.11.
- `modelos/escadaMadeira.ts`: escada interior de madeira, com degraus entre duas pernas, no arranque e na chegada. Os limites dos degraus são os do DL 163/2006; as secções da madeira são de partida.
- `modelos/escadaMetalica.ts`: escada interior de aço, com chapa dobrada entre duas pernas e cobertores de madeira, no arranque e na chegada. Os limites dos degraus são os do DL 163/2006; as secções do aço são de partida.
- `modelos/guardaEscadaPernas.ts`: a mesma guarda nas escadas de madeira e de aço, em alçado e em corte pela fixação à perna.
- `modelos/guardaPatamar.ts`: guarda do patamar, de aço ou de vidro, presa à frente da laje. Serve as três escadas.
- `modelos/guardaEscadaVidro.ts`: painéis e fixações da guarda em vidro, usados nas escadas de betão, de madeira e de aço.
- `modelos/guardaEscada.ts`: guarda metálica do lado aberto da escada, em alçado e em corte pela fixação. As alturas, 1000 e 1100 mm, vêm do projeto da norma, prNP 4491:2009; falta confirmá-las na versão final (ver `docs/normas.md`).
- `modelos/escada.ts`: escada interior de betão forrada a pedra, no arranque e na chegada. Os limites do espelho, do cobertor e do focinho são os do DL 163/2006, secção 2.4.3. O espelho inclinado encontra o focinho sem saliência. O recuo na base e as costas a prumo são indicação do autor. a regra do passo está em `src/modelo/passoEscada.ts`.
- `modelos/guarda.ts`: guarda de varanda à face da laje ou por cima dela. A altura é a do projeto da norma, prNP 4491:2009.
- `src/modelo/balancoAnual.ts`: água que condensa e seca em cada mês, pela EN ISO 13788:2012. Os testes comparam com os exemplos dos anexos C e D. O texto e o gráfico estão em `relatorioBalanco.ts`.
- `src/modelo/carbono.ts`: carbono incorporado (A1 a A3) por camada. Fatores da ÖKOBAUDAT 2024-III em `registosCarbono.ts`; quase todos são válidos até 2026 e a app avisa quando passam de validade.
- `src/modelo/som.ts`: estimativa grosseira do isolamento ao som aéreo (RA) pela lei da massa do CTE DB-HR, só com a folha mais pesada. As massas volúmicas genéricas vêm dos mesmos registos da ÖKOBAUDAT.
- `src/modelo/contas.ts`: contas feitas à mão, comparadas com a app nos testes (`contas.test.ts`) e na página pública `contas/` (`src/contas`). Se mudares um valor ou uma fórmula de propósito, refaz a conta aqui.
- `src/modelo/folhaRelatorios.ts`: relatórios em A4. A forma comum a todos está em `relatorio.ts`.
- Licenças das fontes: a ÖKOBAUDAT é gratuita, com a fonte citada. Os valores do LNEC podem ser divulgados.
- `src/modelo/teclado.ts`: desenhar só com o teclado e o que o leitor de ecrã diz. No desenho: Enter escolhe ou marca, setas movem (Shift, 10 vezes mais), + − 0 ampliam. `src/editor/Separadores.tsx`: separadores com setas.
- `src/editor`: interface. `src/textos`: textos em PT-PT.
- Cada envio para `main` corre os testes e publica a app (`.github/workflows/publicar.yml`).

O botão **PT | EN** muda a língua do site e da app. Em inglês americano, as medidas são apresentadas com ponto decimal.

As [regras do conector](docs/regras-da-app.md) são incorporadas na compilação e disponibilizadas pela ferramenta `como_desenhar`. Para pôr uma atualização das regras em vigor, publica o conector com `npm run servidor:publicar`.
