// Regra do passo (Blondel): duas vezes o espelho mais o cobertor. Os limites, 600 a 640 mm, são os apontados à ISO 21542, lida só por fonte indireta.
export const passoDe = (m: Partial<Record<string, number>>): number | null => (m.espelho && m.cobertor ? 2 * m.espelho + m.cobertor : null)
export const passoBom = (n: number) => n >= 600 && n <= 640
