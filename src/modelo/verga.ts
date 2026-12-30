// Altura da verga por cima de um vão: 10% do vão, em múltiplos de 50 mm e nunca menos de 150. É pré-dimensionamento, para o desenho sair com a medida certa.
// Dá sempre altura útil acima de vão/14, o limite do Eurocódigo 2 (EN 1992-1-1, quadro 7.4N) para uma viga apoiada nas pontas e muito armada.
export const PERCENTAGEM = 10
/** Vãos que se oferecem, em mm. */
export const VAOS = [1000, 1500, 2000, 2500, 3000]
export const alturaVerga = (vao: number) => Math.max(150, Math.ceil((vao * PERCENTAGEM) / 100 / 50) * 50)
