import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './editor/App'
import './editor/editor.css'
import { ligarBiblioteca } from './estado/biblioteca'
import { abrirExemplo } from './estado/exemplo'
import { exemploPedido } from './modelo/exemplos'
import { ligarCopiaAutomatica } from './estado/ficheiros'

ligarBiblioteca()
ligarCopiaAutomatica()
const pedido = exemploPedido(location.hash)
// Limpa o endereço, para um recarregar não juntar o exemplo outra vez
if (pedido) { abrirExemplo(pedido); history.replaceState(null, '', location.pathname) }

createRoot(document.getElementById('raiz')!).render(<StrictMode><App inicial={pedido ? 'desenho' : 'detalhes'} /></StrictMode>)
