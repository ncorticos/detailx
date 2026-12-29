// Desenho completo que vai no pedido à IA, para ela ver o formato. É lido e verificado como qualquer resposta.
export const EXEMPLO_DESENHO = {
  desenho: {
    nome: 'Pala em betão na fachada', escala: 10,
    pecas: [
      { tipo: 'parede', nome: 'Parede por cima', x: -88, y1: 150, y2: 560, camadas: [['reboco-armado', 8], ['eps', 80], ['tijolo', 220], ['reboco', 15]] },
      { tipo: 'retangulo', material: 'tijolo', x1: 0, y1: 0, x2: 220, y2: 150 },
      { tipo: 'retangulo', material: 'reboco', x1: 220, y1: 0, x2: 235, y2: 150 },
      { tipo: 'parede', nome: 'Capoto por baixo', x: -88, y1: -600, y2: -180, camadas: [['reboco-armado', 8], ['eps', 80]] },
      { tipo: 'parede', nome: 'Alvenaria por baixo', x: 0, y1: -600, y2: -200, camadas: [['tijolo', 220], ['reboco', 15]] },
      { tipo: 'retangulo', material: 'betao-armado', x1: 0, y1: -200, x2: 520, y2: 0 },
      { tipo: 'laje', nome: 'Pavimento', x1: 235, x2: 520, topo: 74, camadas: [['madeira', 14], ['betonilha', 60]] },
      { tipo: 'retangulo', material: 'reboco', x1: 235, y1: -215, x2: 520, y2: -200 },
      { tipo: 'retangulo', material: 'la-mineral', x1: -80, y1: -180, x2: 0, y2: -20 },
      { tipo: 'retangulo', material: 'xps', x1: -80, y1: -20, x2: 0, y2: 150 },
      { tipo: 'poligono', material: 'betao-armado', pontos: [[-780, -180], [-780, -30], [-80, -20], [-80, -180], [-750, -180], [-750, -170], [-760, -170], [-760, -180]] },
      { tipo: 'retangulo', material: 'aco-inox', x1: -340, y1: -52, x2: 260, y2: -44 },
      { tipo: 'poligono', material: 'membrana-betuminosa', pontos: [[-780, -30], [-780, -25], [-85, -15], [-85, 140], [-80, 140], [-80, -20]] },
      { tipo: 'rotura', de: [-88, 560], ate: [235, 560] }, { tipo: 'rotura', de: [-88, -600], ate: [235, -600] }, { tipo: 'rotura', de: [520, -215], ate: [520, 74] },
      { tipo: 'cotaH', y: 620, de: 565, x: [-80, 0, 220] }, { tipo: 'cotaH', y: -260, de: -190, x: [-780, -80] }, { tipo: 'cotaV', x: 590, de: 525, y: [-200, 0] },
      { tipo: 'texto', texto: 'Exterior', em: [-600, 330] }, { tipo: 'texto', texto: 'Interior', em: [380, 330] },
      { tipo: 'etiqueta', ponto: [-84, 430], numero: [-190, 430] }, { tipo: 'etiqueta', ponto: [-40, 370], numero: [-190, 370] }, { tipo: 'etiqueta', ponto: [110, 290], numero: [300, 440] },
      { tipo: 'etiqueta', ponto: [228, 230], numero: [300, 230] }, { tipo: 'etiqueta', ponto: [-40, 60], numero: [-190, 240] }, { tipo: 'etiqueta', ponto: [-40, -100], numero: [-200, -330] },
      { tipo: 'etiqueta', ponto: [-500, -100], numero: [-500, -330] }, { tipo: 'etiqueta', ponto: [-400, -22], numero: [-400, 90] }, { tipo: 'etiqueta', ponto: [-300, -48], numero: [-300, 90] },
      { tipo: 'etiqueta', ponto: [420, 67], numero: [420, 170] }, { tipo: 'etiqueta', ponto: [470, 30], numero: [470, 170] },
    ],
    calculo: { fora: [-300, 330], dentro: [400, 330], local: 'lisboa' },
    escolhas: [
      { parte: 'Comprimento da pala', valor: '700 mm', origem: 'pedido' },
      { parte: 'Corte térmico', valor: 'Lã mineral, 80 mm', origem: 'ia' },
    ],
  },
  duvidas: ['Os varões e a pala têm de ser calculados pelo projeto de estruturas.'],
}

/** Uma peça por linha: lê-se melhor do que tudo seguido e ocupa menos do que com avanços. */
export const escreverExemplo = () => {
  const { pecas, ...resto } = EXEMPLO_DESENHO.desenho, j = JSON.stringify, fim = j(resto).slice(1, -1)
  return `{"desenho": {\n"pecas": [\n${pecas.map((p) => j(p)).join(',\n')}\n],\n${fim}\n},\n"duvidas": ${j(EXEMPLO_DESENHO.duvidas)}}`
}
