// Página «Contas conferidas»: cada conta feita à mão ao lado do que a app calcula neste momento.
import { t } from '../textos'
import './contas.css'
import { corpoContas } from './pagina'
import { ligarBotaoLingua, vestirPagina } from '../textos/idioma'
import '../textos/lingua.css'

vestirPagina(t.site.contas); ligarBotaoLingua()

document.body.innerHTML = corpoContas(t, new Date().getFullYear())
