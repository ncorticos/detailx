import { t } from '../textos'
import '../contas/contas.css'
import './opiniao.css'
import { corpoOpiniao, escreverRespostas, type Respostas } from './pagina'
import { ligarBotaoLingua, vestirPagina } from '../textos/idioma'
import '../textos/lingua.css'

vestirPagina(t.site.opiniao); ligarBotaoLingua()

document.body.innerHTML = corpoOpiniao(t)
const CHAVE = 'detalhes-construtivos:opiniao', form = document.querySelector('form')!
const estado = document.getElementById('estado')!, copia = document.getElementById('copia') as HTMLTextAreaElement
const respostas = () => Object.fromEntries(new FormData(form)) as Respostas

// As respostas ficam neste separador, para não se perderem ao ir à app e voltar
try {
  for (const [nome, valor] of Object.entries(JSON.parse(sessionStorage.getItem(CHAVE) ?? '{}') as Respostas)) {
    const campo = form.elements.namedItem(nome)
    if (campo instanceof RadioNodeList || campo instanceof HTMLTextAreaElement) campo.value = valor
  }
} catch { /* sem armazenamento, as respostas só não se repõem */ }
form.addEventListener('input', () => {
  estado.textContent = ''; copia.hidden = true
  try { sessionStorage.setItem(CHAVE, JSON.stringify(respostas())) } catch { /* idem */ }
})
form.addEventListener('submit', async (e) => {
  e.preventDefault()
  if (!Object.values(respostas()).some((v) => v.trim())) { estado.textContent = t.opiniao.vazio; return }
  const texto = escreverRespostas(respostas(), t)
  const ok = navigator.clipboard ? await navigator.clipboard.writeText(texto).then(() => true, () => false) : false
  estado.textContent = ok ? t.opiniao.copiado : t.opiniao.naoCopiou
  copia.hidden = ok
  if (!ok) { copia.value = texto; copia.focus(); copia.select() }
})
