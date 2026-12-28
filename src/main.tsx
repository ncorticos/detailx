import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './editor/App'
import './editor/editor.css'
import { ligarBiblioteca } from './estado/biblioteca'
import { ligarCopiaAutomatica } from './estado/ficheiros'

ligarBiblioteca()
ligarCopiaAutomatica()

createRoot(document.getElementById('raiz')!).render(<StrictMode><App /></StrictMode>)
