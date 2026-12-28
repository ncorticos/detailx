// PDF com uma folha por detalhe. Se alguma não estiver em condições, diz qual em vez de a deixar de fora.
import { comporFolha, A4 } from '../modelo/folha'
import { documentoDe, nomeCompleto } from '../modelo/projeto'
import type { Projeto } from '../modelo/tipos'
import type { Textos } from '../textos/pt'
import type { QrFolha } from '../partilha/qr'
import { escreverPdf } from './pdf'

export type PdfProjeto = { pdf: Uint8Array<ArrayBuffer>; avisos: string[] } | { problemas: string[] }

export function exportarProjeto(p: Projeto, t: Textos, data: Date, qrs: Map<string, QrFolha | undefined> = new Map()): PdfProjeto {
  const x = t.folha, problemas: string[] = [], avisos: string[] = []
  const folhas = p.detalhes.map((d, i) => {
    const q = qrs.get(d.id), f = comporFolha(documentoDe(p, d.id), t, data, { numero: i + 1, total: p.detalhes.length, ...(q && 'qr' in q ? { qr: q } : {}) })
    const diz = (s: string) => `${nomeCompleto(d)}: ${s}`
    if (!d.objetos.length) problemas.push(diz(x.vazia))
    if (!f.desenhoCabe) problemas.push(diz(`${x.naoCabe} 1:${d.escala}.`))
    if (!f.legendaCabe) problemas.push(diz(x.legendaNaoCabe))
    if (f.semLetra.length) avisos.push(diz(`${x.semLetra} ${f.semLetra.join(' ')}`))
    if (q && 'falta' in q) avisos.push(diz(t.partilhar.semQrNaFolha[q.falta]))
    else if (!f.qrCabe) avisos.push(diz(t.partilhar.semQrNaFolha.espaco))
    return f.formas
  })
  return problemas.length ? { problemas } : { pdf: escreverPdf(folhas, A4.largura, A4.altura, p.nome || t.documento.projetoSemNome), avisos }
}
