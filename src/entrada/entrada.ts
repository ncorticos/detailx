// Página de entrada: exemplos desenhados e calculados pela própria app.
import { criarExemplo, EXEMPLOS, type Exemplo } from '../modelo/exemplos'
import { escreverFragmento } from '../partilha/ligacao'
import { t } from '../textos'
import './entrada.css'
import { corpoEntrada } from './pagina'
import { ligarBotaoLingua, vestirPagina } from '../textos/idioma'
import '../textos/lingua.css'

vestirPagina(t.site.entrada, t.site.entradaNota); ligarBotaoLingua()

const versao = { numero: 1, data: '2026-12-28T12:00:00Z' }
async function mostrar() {
  // Sem compressão no browser, os exemplos veem-se na mesma, só sem a ligação «como em obra»
  const obra = await Promise.all(EXEMPLOS.map(async (e, i) => [e, await escreverFragmento({ ...criarExemplo(e, t), codigo: `D0${i + 1}` }, versao).catch(() => null)] as const))
  document.body.innerHTML = corpoEntrada(t, new Date().getFullYear(), Object.fromEntries(obra) as Record<Exemplo, string | null>)
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
}
void mostrar()
