// Conteúdo da página de entrada, em HTML simples. Desenhos e valores saem dos mesmos cálculos que a app usa.
import { minuscula } from '../modelo/materiais'
import { botaoLingua } from '../textos/idioma'
import { escreverSvg } from '../exportar/svg'
import { calcularCarbono } from '../modelo/carbono'
import { caixaFormas, formasDesenho, transformar } from '../modelo/desenho'
import { criarExemplo, EXEMPLOS, type Exemplo } from '../modelo/exemplos'
import { enumerar } from '../modelo/relatorio'
import { relatorioCarbono } from '../modelo/relatorioCarbono'
import { relatorioTermico } from '../modelo/relatorioTermico'
import { calcularExigencias } from '../modelo/exigencias'
import { calcularTermica } from '../modelo/termica'
import type { Documento } from '../modelo/tipos'
import type { Textos } from '../textos/pt'

const seguro = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const nomes = (l: { material: { nome: string } | null }[]) => l.map((c) => minuscula(c.material!.nome))

function desenho(doc: Documento): string {
  const formas = formasDesenho(doc), c = caixaFormas(formas)!, k = 1 / doc.escala, m = 3
  return escreverSvg(transformar(formas, k, m - c.x1 * k, m - c.y1 * k), (c.x2 - c.x1) * k + 2 * m, (c.y2 - c.y1) * k + 2 * m, doc.nome)
    .replace(/ width="[^"]*mm" height="[^"]*mm"/, ' role="img"').replace(/<rect width="[^"]*" height="[^"]*" fill="#fff"\/>/, '')
}

function cartao(id: Exemplo, t: Textos, ano: number, obra: string | null): string {
  const x = t.entrada, y = x.exemplos[id], doc = criarExemplo(id, t), linha = doc.linhas![0]
  const termica = calcularTermica(doc, linha)!, carbono = calcularCarbono(doc, linha)!
  const fora = (l: string[]) => (l.length ? `<small>${seguro(`${x.naoConta}: ${enumerar(l, t.relatorios.e)}`)}</small>` : '')
  return `<li><div class="desenho">${desenho(doc)}</div><h3>${seguro(doc.nome)}</h3><p>${seguro(y.nota)}</p>
<dl><dt>${seguro(y.u)}</dt><dd>${seguro(relatorioTermico(termica, t, calcularExigencias(termica, linha).chuva).resultado.replace('U = ', ''))}${fora([...nomes(termica.faltam), ...y.foraDoU])}</dd><dt>${x.carbono}</dt><dd>${seguro(relatorioCarbono(carbono, t, ano).resultado)}${fora(nomes(carbono.faltam))}</dd></dl>
<p class="ligacoes"><a class="computador" href="./app/#exemplo=${id}" aria-label="${seguro(`${x.abrirNaApp}: ${doc.nome}`)}">${x.abrirNaApp}</a>${obra ? `<a href="./v/#${obra}" aria-label="${seguro(`${x.comoEmObra}: ${doc.nome}`)}">${x.comoEmObra}</a>` : ''}</p></li>`
}

export function corpoEntrada(t: Textos, ano: number, obra: Record<Exemplo, string | null>): string {
  const x = t.entrada, lista = (l: string[]) => `<ul>${l.map((s) => `<li>${seguro(s)}</li>`).join('')}</ul>`
  return `<header><b>${t.contas.app}</b><nav aria-label="${x.menu}"><a href="#exemplos">${x.verExemplosCurto}</a><a href="./contas/">${x.contas}</a><a href="./opiniao/">${t.opiniao.menu}</a><a class="botao principal computador" href="./app/">${x.abrir}</a>${botaoLingua(t.site.lingua)}</nav></header>
<main><div class="abertura"><div><h1>${seguro(x.titulo)}</h1><p>${seguro(x.resumo)}</p>
<p class="ligacoes"><a class="botao principal computador" href="./app/">${x.abrir}</a><a class="botao" href="#exemplos">${x.verExemplos}</a></p><p class="nota computador">${seguro(x.gratuita)}</p><p class="nota telemovel">${seguro(x.noTelemovel)}</p></div>
<div class="desenho" aria-hidden="true">${desenho(criarExemplo('parede', t))}</div></div>
<section id="exemplos" aria-labelledby="titulo-exemplos"><h2 id="titulo-exemplos">${seguro(x.tresExemplos)}</h2><p class="nota">${seguro(x.zonaCorrente)}</p><ul class="exemplos">${EXEMPLOS.map((e) => cartao(e, t, ano, obra[e])).join('')}</ul></section>
<div class="dois"><section aria-labelledby="faz"><h2 id="faz">${x.faz}</h2>${lista(x.fazLista)}</section><section aria-labelledby="nao-faz"><h2 id="nao-faz">${x.naoFaz}</h2>${lista(x.naoFazLista)}</section></div></main>
<footer><a href="./contas/">${x.comoContas}</a><a href="./opiniao/">${t.opiniao.dar}</a><a href="https://github.com/ncorticos/detailx" rel="noopener noreferrer">${x.codigo}</a></footer>`
}
