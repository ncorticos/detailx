// Miniatura de um detalhe, com as mesmas formas que se exportam.
import { useMemo } from 'react'
import { escreverSvg } from '../exportar/svg'
import { caixaFormas, formasDesenho, transformar } from '../modelo/desenho'
import { formasPonte, formasTemperaturas, lerMarca } from '../modelo/ponteTermica'
import type { Psi2D } from '../modelo/psi'
import type { Documento } from '../modelo/tipos'
import { t } from '../textos'

export function Previsao({ doc, comPonte, temperaturas }: { doc: Documento; /** Assinala a ponte térmica, se houver. */ comPonte?: boolean; temperaturas?: Psi2D }) {
  const src = useMemo(() => {
    const ponte = comPonte ? lerMarca(doc, t) : null, formas = [...formasDesenho(doc), ...(ponte ? formasPonte(ponte, doc.escala) : []), ...(temperaturas ? formasTemperaturas(temperaturas, doc.escala) : [])], c = caixaFormas(formas), k = 1 / doc.escala
    if (!c) return null
    const svg = escreverSvg(transformar(formas, k, 2 - c.x1 * k, 2 - c.y1 * k), Math.ceil((c.x2 - c.x1) * k + 4), Math.ceil((c.y2 - c.y1) * k + 4), doc.nome)
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  }, [doc, comPonte, temperaturas])
  return src ? <img src={src} alt="" /> : <span className="sem-desenho nota">{t.folha.vazia}</span>
}
