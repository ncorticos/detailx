// Conteúdo da página «Contas conferidas», em HTML simples. O lado da app é calculado na altura, não está escrito.
import { botaoLingua } from '../textos/idioma'
import { casos, escreverConta, naApp, type Caso, type LinhaConta } from '../modelo/contas'
import { material, minuscula } from '../modelo/materiais'
import { decimal, enumerar } from '../modelo/relatorio'
import type { Textos } from '../textos/pt'

const seguro = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
/** Em ecrãs estreitos a conta só parte antes de um sinal, e nunca nos dois primeiros números. */
const semPartir = (c: string) => c.replace(/([÷×]) /g, '$1&nbsp;').replace(' ', '&nbsp;')

function seccao(caso: Caso, t: Textos, ano: number): string {
  const x = t.contas, app = naApp(caso, t, ano), igual = app.resultado === caso.resultado, texto = x.casos[caso.id]
  const nome = ({ de }: LinhaConta) => ('material' in de ? `${material(de.material, []).nome}, ${de.espessura} mm` : x.superficies[de.superficie])
  const linha = (l: LinhaConta) => `<tr><th scope="row">${seguro(nome(l))}</th><td>${l.conta ? semPartir(escreverConta(l.conta)) : x.tabelado}</td><td class="num">${decimal(l.valor, caso.casas)}</td></tr>`
  const fontes = new Map([...app.relatorio.linhas.map((l) => [l.fonte, l.ligacao] as const), ...(app.relatorio.fonteFormula ? [[app.relatorio.fonteFormula.texto, app.relatorio.fonteFormula.ligacao] as const] : [])].filter((f): f is readonly [string, string] => !!f[1]))
  return `<section><h2 id="${caso.id}">${seguro(texto.nome)}</h2><p>${seguro(texto.explica)}</p>
<div class="rolar" tabindex="0" role="region" aria-label="${seguro(texto.nome)}"><table><thead><tr><th scope="col">${x.camada}</th><th scope="col">${x.conta}</th><th scope="col" class="num">${x.colunas[caso.tipo]}</th></tr></thead>
<tbody>${caso.linhas.map(linha).join('')}</tbody><tfoot><tr><th scope="row">${x.total}</th><td></td><td class="num">${decimal(caso.total, caso.casas)}</td></tr></tfoot></table></div>
${caso.semValor.length ? `<p>${seguro(`${x.fora}: ${enumerar(caso.semValor.map((id) => minuscula(material(id, []).nome)), t.relatorios.e)}.`)}</p>` : ''}
<dl class="${igual ? 'igual' : 'diferente'}"><dt>${x.aMao}</dt><dd>${caso.final ? `${escreverConta(caso.final)}, ` : ''}<b>${seguro(caso.resultado)}</b></dd><dt>${x.naApp}</dt><dd><b>${seguro(app.resultado)}</b> ${igual ? x.igual : x.diferente}</dd></dl>
<details><summary>${x.fontes}</summary><ul>${[...fontes].map(([f, u]) => `<li><a href="${seguro(u)}" target="_blank" rel="noopener noreferrer">${seguro(f)}</a></li>`).join('')}</ul></details></section>`
}

export function corpoContas(t: Textos, ano: number): string {
  const x = t.contas
  return `<header><b><a href="../">${x.app}</a></b><span><a href="../app/">${x.abrir}</a>${botaoLingua(t.site.lingua)}</span></header>
<main><h1>${x.titulo}</h1>${x.intro.map((p) => `<p>${seguro(p)}</p>`).join('')}
<nav aria-label="${x.indice}"><ul>${casos.map((c) => `<li><a href="#${c.id}">${seguro(x.casos[c.id].nome)}</a></li>`).join('')}</ul></nav>
${casos.map((c) => seccao(c, t, ano)).join('\n')}
<section aria-labelledby="limites"><h2 id="limites">${x.limites}</h2><ul>${x.limitesLista.map((l) => `<li>${seguro(l)}</li>`).join('')}</ul></section></main>`
}
