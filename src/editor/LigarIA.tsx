// Ligar a app à IA de cada pessoa, uma só vez: o endereço e os passos. Depois pede-se o pormenor na conversa.
import { useId, useState } from 'react'
import { SERVIDOR } from '../partilha/ligacaoIA'
import { t } from '../textos'

const x = t.descrever.ligar
type Quem = keyof typeof x.quems
const PAGINAS: Partial<Record<Quem, string>> = { claude: 'https://claude.ai/customize/connectors', chatgpt: 'https://chatgpt.com/plugins' }
/** Fica no browser a última escolha. */
const CHAVE = 'detalhes-construtivos:ia'
const lembrada = (): Quem => { try { const g = localStorage.getItem(CHAVE); return g && g in x.quems ? g as Quem : 'claude' } catch { return 'claude' } }

export function LigarIA() {
  const id = useId()
  const [quem, setQuem] = useState(lembrada)
  const [copiou, setCopiou] = useState<boolean | null>(null)
  const copiar = async () => setCopiou(navigator.clipboard ? await navigator.clipboard.writeText(SERVIDOR).then(() => true, () => false) : false)
  const escolher = (q: Quem) => { setQuem(q); try { localStorage.setItem(CHAVE, q) } catch { /* só não fica lembrada */ } }
  return (
    <div className="ligar">
      <h2>{x.titulo}</h2>
      <p>{x.nota}</p>
      <div className="linha"><label htmlFor={`${id}-quem`}>{x.quem}</label>
        <select id={`${id}-quem`} value={quem} onChange={(e) => escolher(e.target.value as Quem)}>{(Object.keys(x.quems) as Quem[]).map((q) => <option key={q} value={q}>{x.quems[q]}</option>)}</select></div>
      <p className="endereco"><code>{SERVIDOR}</code><button onClick={copiar}>{x.copiar}</button></p>
      <p role="status">{copiou === null ? '' : copiou ? x.copiado : x.naoCopiou}</p>
      <ol>{x.passos[quem].map((p) => <li key={p}>{p}</li>)}</ol>
      {PAGINAS[quem] && <p><a href={PAGINAS[quem]} target="_blank" rel="noopener">{x.abrir[quem as 'claude' | 'chatgpt']}</a></p>}
      <p className="nota">{x.planos[quem]} {x.privacidade}</p>
      <h3>{x.exemplos}</h3>
      <ul className="frases">{x.frases.map((f) => <li key={f}>{f}</li>)}</ul>
    </div>
  )
}
