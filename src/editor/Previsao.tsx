// Miniatura de um detalhe, com as mesmas formas que se exportam.
import { useMemo } from 'react'
import { escreverSvg } from '../exportar/svg'
import { caixaFormas, formasDesenho, transformar } from '../modelo/desenho'
import { formasPonte, lerMarca } from '../modelo/ponteTermica'
import type { Documento } from '../modelo/tipos'
import { t } from '../textos'

export function Previsao({ doc, comPonte }: { doc: Documento; /** Assinala a ponte térmica, se houver. */ comPonte?: boolean }) {
  const src = useMemo(() => {
    const ponte = comPonte ? lerMarca(doc, t) : null, formas = [...formasDesenho(doc), ...(ponte ? formasPonte(ponte, doc.escala) : [])], c = caixaFormas(formas), k = 1 / doc.escala
    if (!c) return null
    const svg = escreverSvg(transformar(formas, k, 2 - c.x1 * k, 2 - c.y1 * k), Math.ceil((c.x2 - c.x1) * k + 4), Math.ceil((c.y2 - c.y1) * k + 4), doc.nome)
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  }, [doc, comPonte])
  return src ? <img src={src} alt="" /> : <span className="sem-desenho nota">{t.folha.vazia}</span>
}
