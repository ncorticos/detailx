// Do que a IA pede ao pormenor desenhado: o mesmo caminho para o servidor e para a vista que aparece na conversa.
import { avaliar, dizerProblema, type EscolhaIA, type Problema } from '../src/modelo/descrever/desenhoLivre'
import { propor } from '../src/modelo/descrever/interpretacao'
import { lerObjeto } from '../src/modelo/descrever/pedidoIA'
import { proporSituacao } from '../src/modelo/descrever/situacoes'
import type { Documento } from '../src/modelo/tipos'
import type { DaIA } from '../src/partilha/ligacaoIA'
import { t } from '../src/textos'

const x = t.descrever, e = x.erros, s = t.servidor
export type Pedido = Record<string, unknown>
export type Pormenor = { doc: Documento; escolhas: EscolhaIA[]; avisos: Problema[]; duvidas: string[]; contas: string[] } | { recusado: string[] }

const semPedido = ({ pedido: _, ...resto }: Pedido) => resto
export const fraseDe = (p: Pedido) => (typeof p.pedido === 'string' ? p.pedido.slice(0, 1000) : '')
export const daIA = (p: Pedido): DaIA => ({ frase: fraseDe(p), resposta: JSON.stringify(semPedido(p)) })

export function prepararPormenor(p: Pedido): Pormenor {
  if (p.desenho == null && typeof p.modelo !== 'string' && typeof p.ligacao !== 'string') return { recusado: [s.semNada] }
  const l = lerObjeto(semPedido(p), fraseDe(p), t)
  if ('problemas' in l) return { recusado: l.problemas.map((q) => dizerProblema(q, t)) }
  if ('erro' in l) return { recusado: [l.erro === 'ilegivel' ? s.ilegivel : `${e[l.erro]} «${l.onde}»${l.min === undefined ? '' : ` (${l.min} a ${l.max} mm)`}.`] }
  if ('nenhum' in l) return { recusado: [s.semNada] }
  if (!('desenho' in l)) return { doc: 'situacao' in l ? proporSituacao(l.situacao, t).doc : propor(l.interpretacao, t).doc, escolhas: [], avisos: [], duvidas: l.duvidas, contas: [] }
  const c = avaliar(l.desenho.doc, t)
  return { ...l.desenho, duvidas: l.duvidas, contas: c ? [c.termica, c.condensacao, c.exigencias].flatMap((r) => [`${r.resultado}${r.nota && ` ${r.nota}`}`, ...(r === c.exigencias ? [r.complemento!] : []), ...r.avisos]) : [] }
}

/** O que a IA lê depois de desenhar. */
export function escreverResumo(p: Pormenor, ligacao: string): string {
  if ('recusado' in p) return `${s.recusado}\n${p.recusado.map((q) => `- ${q}`).join('\n')}`
  const lista = (titulo: string, l: string[]) => (l.length ? [`${titulo}\n${l.map((q) => `- ${q}`).join('\n')}`] : [])
  return [
    `${s.desenhado} ${p.doc.nome}, 1:${p.doc.escala}.`, ...lista(s.contas, p.contas), ...lista(s.avisos, p.avisos.map((q) => dizerProblema(q, t))),
    ...lista(s.duvidosas, p.escolhas.filter((q) => q.origem === 'duvidosa').map((q) => `${q.parte}: ${q.valor}`)), `${s.ligacao}\n${ligacao}`, s.fim,
  ].join('\n\n')
}
