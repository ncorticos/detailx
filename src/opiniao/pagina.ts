// Página «A tua opinião»: quatro perguntas. As respostas só se copiam; a página não envia nada.
import { botaoLingua } from '../textos/idioma'
import type { Textos } from '../textos/pt'

const seguro = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
export type Respostas = Record<string, string>

export function corpoOpiniao(t: Textos): string {
  const x = t.opiniao
  const pergunta = (p: Textos['opiniao']['perguntas'][number]) => p.opcoes
    ? `<fieldset><legend>${seguro(p.texto)}</legend><div class="opcoes">${p.opcoes.map((o) => `<label><input type="radio" name="${p.id}" value="${seguro(o)}">${seguro(o)}</label>`).join('')}</div></fieldset>`
    : `<label class="pergunta" for="${p.id}">${seguro(p.texto)}</label><textarea id="${p.id}" name="${p.id}" rows="3"></textarea>`
  return `<header><b><a href="../">${t.contas.app}</a></b><span><a href="../#exemplos">${x.exemplos}</a>${botaoLingua(t.site.lingua)}</span></header>
<main><h1>${x.titulo}</h1><p>${seguro(x.intro)}</p><p class="nota">${seguro(x.dados)}</p>
<form>${x.perguntas.map(pergunta).join('\n')}
<button>${x.copiar}</button><p class="nota">${seguro(x.nada)}</p></form>
<p id="estado" role="status"></p><textarea id="copia" aria-label="${x.respostas}" rows="10" readonly hidden></textarea></main>`
}

/** Texto a colar na mensagem. Uma pergunta sem resposta também aparece, para se saber que foi saltada. */
export const escreverRespostas = (r: Respostas, t: Textos): string =>
  [t.opiniao.assunto, ...t.opiniao.perguntas.map((p) => `${p.texto}\n${r[p.id]?.trim() || t.opiniao.semResposta}`)].join('\n\n')
