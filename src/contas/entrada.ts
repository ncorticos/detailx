// Página «Contas conferidas»: cada conta feita à mão ao lado do que a app calcula neste momento.
import { t } from '../textos'
import './contas.css'
import { corpoContas } from './pagina'

document.body.innerHTML = corpoContas(t, new Date().getFullYear())
