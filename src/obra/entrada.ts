// Página da obra: lê o detalhe escrito na ligação e mostra-o. Não pede nem envia nada.
import { nomeCompleto } from '../modelo/projeto'
import { lerFragmento } from '../partilha/ligacao'
import { t } from '../textos'
import { ligarObra } from './ligar'
import './obra.css'
import { corpoObra } from './pagina'
import { botaoLingua, ligarBotaoLingua, vestirPagina } from '../textos/idioma'
import '../textos/lingua.css'

vestirPagina(); ligarBotaoLingua()

async function mostrar() {
  const l = await lerFragmento(location.hash)
  if ('erro' in l) {
    document.title = t.obra.titulo
    const p = Object.assign(document.createElement('p'), { className: 'aviso', textContent: t.obra.erros[l.erro] })
    p.setAttribute('role', 'alert'); document.body.replaceChildren(p); return
  }
  document.title = nomeCompleto(l.doc)
  document.body.innerHTML = corpoObra(l.doc, l.versao, t, botaoLingua(t.site.lingua))
  ligarObra(document)
}
window.addEventListener('hashchange', () => void mostrar())
void mostrar()
