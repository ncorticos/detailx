// O que se vê em obra: título, desenho e legenda com espessuras, em HTML simples. Serve a página publicada e a que se descarrega.
import { escreverData, REGIAO } from '../textos/idioma'
import { escreverSvg } from '../exportar/svg'
import { caixaFormas, formasDesenho, formasMaterial, TINTA, transformar } from '../modelo/desenho'
import { construirLegenda, numerosDaLegenda, objetosVisiveis } from '../modelo/legenda'
import { formatarMm } from '../modelo/numeros'
import { pecaEm } from '../modelo/pecas'
import { nomeCompleto } from '../modelo/projeto'
import type { Documento } from '../modelo/tipos'
import type { DaVersao } from '../partilha/ligacao'
import type { Textos } from '../textos/pt'
import { ligarObra } from './ligar'
import estilo from './obra.css?raw'

const seguro = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const semRepetidos = (l: number[]) => [...new Set(l)].sort((a, b) => a - b)
const amostra = (svg: string) => svg.replace(/ width="[^"]*" height="[^"]*"/, ' aria-hidden="true"')

/** `lingua` é o botão PT | EN; a página descarregada fica na língua em que foi feita. */
export function corpoObra(doc: Documento, versao: DaVersao, t: Textos, lingua = ''): string {
  const x = t.obra, formas = formasDesenho(doc), c = caixaFormas(formas), k = 1 / doc.escala, M = 4
  const grupos = construirLegenda(doc), numeros = numerosDaLegenda(grupos), objetos = objetosVisiveis(doc)
  const espessuras = (id: string) => semRepetidos(objetos.flatMap((o) => (o.tipo === 'elemento' ? o.camadas.filter((q) => q.materialId === id).map((q) => q.espessura) : [])))
  let desenho = `<p>${seguro(t.folha.vazia)}</p>`
  if (c) {
    const dx = M - c.x1 * k, dy = M - c.y1 * k, l = (c.x2 - c.x1) * k + 2 * M, h = (c.y2 - c.y1) * k + 2 * M
    // Um aro por chamada, por cima do número: só se vê quando a linha da legenda está escolhida
    const aros = objetos.flatMap((o) => {
      const n = o.tipo === 'etiqueta' ? numeros.get(pecaEm(objetos, o.a)?.materialId ?? '') : undefined
      return o.tipo === 'etiqueta' && n ? [`<circle data-n="${n}" cx="${o.b.x * k + dx}" cy="${h - (o.b.y * k + dy)}" r="3.1"/>`] : []
    })
    desenho = escreverSvg(transformar(formas, k, dx, dy), l, h, nomeCompleto(doc)).replace('</svg>', `<g class="aros">${aros.join('')}</g></svg>`).replace('<svg ', '<svg role="img" ')
  }
  const data = escreverData(new Date(versao.data))
  return `<header><h1>${seguro(nomeCompleto(doc))}</h1><p>${seguro([doc.projeto, `${x.versao} ${versao.numero}, ${data}`].filter(Boolean).join('. '))}</p>${lingua}</header>
<main><div class="desenho" tabindex="0" role="group" aria-label="${seguro(x.desenho)}">${desenho}<button type="button" class="tudo">${seguro(x.verTudo)}</button></div>
<section class="legenda" aria-label="${seguro(x.legenda)}">${grupos.map((g) => `<h2>${seguro(g.nome ?? t.legenda.porAtribuir)}</h2>${g.itens.map(({ numero, material: m }) => {
    const quadro = [{ x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 8 }, { x: 0, y: 8 }], e = espessuras(m.id)
    return `<button type="button" data-n="${numero}" aria-pressed="false"><b>${numero}</b>${amostra(escreverSvg(formasMaterial(m, quadro, 1, 0, { layer: null, cor: TINTA }), 12, 8, m.nome))}<span>${seguro(m.nome)}</span><i>${e.length ? `${e.map(formatarMm).join(x.e)} mm` : ''}</i></button>`
  }).join('')}`).join('')}</section></main>`
}

/** Página completa num só ficheiro, para abrir sem rede. */
export const paginaObra = (doc: Documento, versao: DaVersao, t: Textos) => `<!DOCTYPE html>
<html lang="${REGIAO}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${seguro(nomeCompleto(doc))}</title><style>${estilo}</style></head>
<body>${corpoObra(doc, versao, t)}<script>(${ligarObra.toString()})(document)</script></body></html>
`
