import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App, paginaValida } from './editor/App'
import './editor/editor.css'
import { ligarBiblioteca } from './estado/biblioteca'
import { abrirExemplo } from './estado/exemplo'
import { exemploPedido } from './modelo/exemplos'
import { lerVolta, ligarCopiaAutomatica } from './estado/ficheiros'
import { lerLigacaoIA } from './partilha/ligacaoIA'
import { t } from './textos'
import { vestirPagina } from './textos/idioma'
import './textos/lingua.css'

vestirPagina()
document.getElementById('estreito')!.innerHTML = t.site.estreito
const volta = lerVolta()
ligarBiblioteca()
ligarCopiaAutomatica(volta)
const pedido = exemploPedido(location.hash), daIA = await lerLigacaoIA(location.hash)
// Limpa o endereço, para um recarregar não juntar o exemplo outra vez
if (pedido) { abrirExemplo(pedido); history.replaceState(null, '', location.pathname) }
if (daIA) history.replaceState(null, '', location.pathname)

createRoot(document.getElementById('raiz')!).render(<StrictMode><App inicial={pedido ? 'desenho' : daIA ? 'modelos' : paginaValida(volta?.pagina) ?? 'detalhes'} daIA={daIA ?? volta?.porUsar ?? null} /></StrictMode>)
