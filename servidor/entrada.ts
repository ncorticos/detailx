// Entrada do Cloudflare Worker. O que está em `gerado` sai de `npm run servidor:vista`.
import modelos from './gerado/modelos.txt'
import regras from './gerado/regras.txt'
import vista from './gerado/vista.html'
import { criarServidor } from './servidor'

export default criarServidor({ vista, regras, modelos })
