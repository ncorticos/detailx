// Copiar um pedido para uma IA de conversa e colar a resposta. Sem chaves: usa a conta de cada pessoa.
import { formatarValor } from '../modelo/numeros'
import { useId, useState } from 'react'
import type { LeituraResposta } from '../modelo/descrever/pedidoIA'
import { t } from '../textos'

const x = t.descrever
export type Quem = keyof typeof x.quems
const ENDERECOS: Partial<Record<Quem, string>> = { claude: 'https://claude.ai/new', chatgpt: 'https://chatgpt.com/' }
const NOMES: Partial<Record<Quem, string>> = { claude: 'Claude', chatgpt: 'ChatGPT' }
export const textoErro = (l: Extract<LeituraResposta, { erro: unknown }>) => (l.erro === 'ilegivel' ? x.erros.ilegivel : `${x.erros[l.erro]} «${l.onde}»${l.min === undefined ? '' : ` (${formatarValor(l.min)} a ${formatarValor(l.max!)} mm)`}. ${x.erros.repetir}`)

/** `pedido` é null enquanto não houver frase. */
export function PorIA({ quem, nota, pedido, aoMudar, aoLer }: { quem: Quem; nota: string; pedido: string | null; aoMudar(): void; aoLer(resposta: string): void }) {
  const id = useId()
  const [resposta, setResposta] = useState('')
  const [copia, setCopia] = useState<{ de: string | null; ok: boolean } | null>(null)
  const estado = copia && copia.de === pedido ? copia : null
  const copiar = async () => {
    if (!pedido) return
    // Copia antes de abrir: com outra janela à frente, o browser já não deixa copiar
    const ok = navigator.clipboard ? await navigator.clipboard.writeText(pedido).then(() => true, () => false) : false
    setCopia({ de: pedido, ok })
    const endereco = ENDERECOS[quem]
    if (ok && endereco) window.open(endereco, '_blank', 'noopener')
  }
  return (
    <div className="ia">
      <p>{nota}</p>
      <ol>
        <li><button disabled={!pedido} onClick={copiar}>{NOMES[quem] ? `${x.copiarEAbrir} ${NOMES[quem]}` : x.copiar}</button>
          <p role="status">{estado ? (estado.ok ? x.copiado : x.naoCopiou) : ''}{estado && ENDERECOS[quem] && <> <a href={ENDERECOS[quem]} target="_blank" rel="noopener">{x.abrir} {NOMES[quem]}</a></>}</p>
          {pedido && <details><summary>{x.enviado}</summary><pre tabIndex={0}>{pedido}</pre></details>}</li>
        <li><label htmlFor={`${id}-resposta`}>{x.colar}</label>
          <textarea id={`${id}-resposta`} rows={3} value={resposta} onChange={(e) => { setResposta(e.target.value); aoMudar() }} />
          <button disabled={!pedido || !resposta.trim()} onClick={() => aoLer(resposta)}>{x.ler}</button></li>
      </ol>
    </div>
  )
}
