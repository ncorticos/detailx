// Transforma os pontos marcados com uma ferramenta num objeto. Devolve null se não tiver dimensão.
import { solto } from '../textos/soltos'
import { espessuraTotal } from './camadas'
import { direcaoCota, medirCota } from './cotas'
import { distancia } from './geometria'
import { novoId, type Camada, type Ferramenta, type Objeto, type Ponto } from './tipos'

export const pontosNecessarios: Record<Ferramenta, number> = {
  selecionar: 0, camadas: 2, linha: 2, rotura: 2, polilinha: Infinity, retangulo: 2, circulo: 2, texto: 1, cota: 3, etiqueta: 2, fundo: 2, comentario: 1,
}

const camada = (materialId: string, espessura: number): Camada => ({ id: novoId(), materialId, espessura })
export const camadasParede = () => [camada('reboco-armado', 8), camada('cortica', 80), camada('tijolo', 220), camada('reboco', 15)]
export const camadasLaje = () => [camada('madeira', 14), camada('betonilha', 60), camada('betao-armado', 200), camada('reboco', 15)]

export function criarObjeto(ferramenta: Ferramenta, pontos: Ponto[], layerId: string, fechada = false): Objeto | null {
  const base = { id: novoId(), layerId }
  const [a, b, c] = pontos
  if (!a) return null
  if (ferramenta === 'texto') return { ...base, tipo: 'texto', pos: a, conteudo: solto('Texto'), altura: 2.5 }
  if (!b) return null
  const l = Math.abs(b.x - a.x)
  const h = Math.abs(b.y - a.y)
  switch (ferramenta) {
    case 'linha': return distancia(a, b) > 0 ? { ...base, tipo: 'linha', a, b } : null
    case 'rotura': return distancia(a, b) > 0 ? { ...base, tipo: 'rotura', a, b } : null
    case 'etiqueta': return distancia(a, b) > 0 ? { ...base, tipo: 'etiqueta', a, b, objetoId: '' } : null
    case 'retangulo': return l > 0 && h > 0
      ? { ...base, tipo: 'retangulo', x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), largura: l, altura: h } : null
    case 'circulo': return distancia(a, b) > 0 ? { ...base, tipo: 'circulo', centro: a, raio: distancia(a, b) } : null
    case 'polilinha': {
      const limpos = pontos.filter((p, i) => i === 0 || distancia(p, pontos[i - 1]) > 0)
      return limpos.length >= 2 ? { ...base, tipo: 'polilinha', pontos: limpos, fechada: fechada && limpos.length > 2 } : null
    }
    case 'camadas': {
      if (l === 0 && h === 0) return null
      if (h >= l) return { ...base, tipo: 'elemento', nome: solto('Parede'), x: a.x, y: Math.min(a.y, b.y), comprimento: h, direcao: 'vertical', camadas: camadasParede(), cotas: true }
      const camadas = camadasLaje()
      return { ...base, tipo: 'elemento', nome: solto('Laje'), x: Math.min(a.x, b.x), y: a.y - espessuraTotal(camadas), comprimento: l, direcao: 'horizontal', camadas, cotas: true }
    }
    case 'cota': {
      if (!c) return null
      const direcao = direcaoCota(a, b, c)
      return medirCota({ a, b, direcao }) > 0 ? { ...base, tipo: 'cota', a, b, pos: c, direcao } : null
    }
    default: return null
  }
}
