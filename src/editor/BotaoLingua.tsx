// Botão PT | EN da barra de cima.
import { t } from '../textos'
import { LINGUA, type Lingua } from '../textos/idioma'

export const BotaoLingua = ({ aoMudar }: { aoMudar(l: Lingua): void }) => (
  <span className="lingua" role="group" aria-label={t.site.lingua}>
    {(['pt', 'en'] as const).map((l) => <button key={l} type="button" lang={l} aria-label={l === 'pt' ? 'Português' : 'English'} aria-pressed={l === LINGUA} onClick={() => { if (l !== LINGUA) aoMudar(l) }}>{l.toUpperCase()}</button>)}
  </span>
)
