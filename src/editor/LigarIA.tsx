// Ligar a app à IA de cada pessoa, uma só vez: o endereço e os passos. Depois não é preciso copiar nem colar.
import { useState } from 'react'
import { SERVIDOR } from '../partilha/ligacaoIA'
import { t } from '../textos'
import type { Quem } from './PorIA'

const x = t.descrever.ligar
const PAGINAS: Partial<Record<Quem, string>> = { claude: 'https://claude.ai/customize/connectors', chatgpt: 'https://chatgpt.com/plugins' }

export function LigarIA({ quem }: { quem: Exclude<Quem, 'regras'> }) {
  const [copiou, setCopiou] = useState<boolean | null>(null)
  const copiar = async () => setCopiou(navigator.clipboard ? await navigator.clipboard.writeText(SERVIDOR).then(() => true, () => false) : false)
  return (
    <details className="ligar">
      <summary>{x.titulo}</summary>
      <p>{x.nota}</p>
      <p className="endereco"><code>{SERVIDOR}</code><button onClick={copiar}>{x.copiar}</button></p>
      <p role="status">{copiou === null ? '' : copiou ? x.copiado : x.naoCopiou}</p>
      <ol>{x.passos[quem].map((p) => <li key={p}>{p}</li>)}</ol>
      {PAGINAS[quem] && <p><a href={PAGINAS[quem]} target="_blank" rel="noopener">{x.abrir[quem as 'claude' | 'chatgpt']}</a></p>}
      <p className="nota">{x.planos[quem]} {x.privacidade}</p>
    </details>
  )
}
