// Língua da interface: português ou inglês americano. Decide-se ao abrir a página; mudar de língua volta a abri-la.
export type Lingua = 'pt' | 'en'
const CHAVE = 'detailx:lingua'
const valida = (s: string | null | undefined): Lingua | null => (s === 'pt' || s === 'en' ? s : null)

/** Vale o `?lang=` do endereço, depois a última escolha e, sem nenhuma, português. No servidor e nos testes é sempre português. */
function decidir(): Lingua {
  if (typeof window === 'undefined') return 'pt'
  const doEndereco = valida(new URLSearchParams(window.location?.search ?? '').get('lang'))
  try {
    const guardada = valida(window.localStorage.getItem(CHAVE))
    // Uma ligação de obra mostra-se na língua em que foi feita, sem mudar a escolha de quem a abre
    if (doEndereco && !guardada && !/\/v\/$/.test(window.location.pathname)) window.localStorage.setItem(CHAVE, doEndereco)
    return doEndereco ?? guardada ?? 'pt'
  } catch { return doEndereco ?? 'pt' }
}
export const LINGUA = decidir()
export const EN = LINGUA === 'en'
/** Etiqueta da língua, para o HTML e para as datas. */
export const REGIAO = EN ? 'en-US' : 'pt-PT'

/** Escreve um número já em texto com o sinal decimal da língua. */
export const comVirgula = (s: string) => (EN ? s : s.replace('.', ','))
/** O mesmo para uma frase escrita com vírgulas decimais. Não toca em «HR A-8, A.15». */
export const decimaisDe = (s: string) => (EN ? s.replace(/(\d),(\d)/g, '$1.$2') : s)
export const citado = (s: string | undefined) => (EN ? `“${s}”` : `«${s}»`)
/** Em inglês o mês vai por letras: 03/04 lê-se de duas maneiras. */
export const escreverData = (d: Date) => (EN ? d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : `${[d.getDate(), d.getMonth() + 1].map((n) => String(n).padStart(2, '0')).join('/')}/${d.getFullYear()}`)

/** Guarda a escolha e volta a abrir a página nessa língua, no mesmo sítio. */
export function mudarLingua(l: Lingua) {
  const u = new URL(location.href)
  u.searchParams.delete('lang')
  try { localStorage.setItem(CHAVE, l) } catch { u.searchParams.set('lang', l) }
  history.replaceState(null, '', u)
  location.reload()
}
/** Língua e título de uma página cujo HTML foi escrito em português. */
export function vestirPagina(titulo?: string, descricao?: string) {
  document.documentElement.lang = REGIAO
  if (titulo) document.title = titulo
  if (descricao) document.querySelector('meta[name=description]')?.setAttribute('content', descricao)
}
/** Botão PT | EN das páginas em HTML simples. */
export const botaoLingua = (rotulo: string) => `<span class="lingua" role="group" aria-label="${rotulo}">${(['pt', 'en'] as const).map((l) => `<button type="button" data-lingua="${l}" lang="${l}" aria-label="${l === 'pt' ? 'Português' : 'English'}" aria-pressed="${l === LINGUA}">${l.toUpperCase()}</button>`).join('')}</span>`
export const ligarBotaoLingua = () => document.addEventListener('click', (e) => {
  const l = e.target instanceof Element ? valida(e.target.closest<HTMLElement>('[data-lingua]')?.dataset.lingua) : null
  if (l && l !== LINGUA) mudarLingua(l)
})
