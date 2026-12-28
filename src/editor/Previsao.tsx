// Miniatura de um detalhe, com as mesmas formas que se exportam.
import { useMemo } from 'react'
import { escreverSvg } from '../exportar/svg'
import { caixaFormas, formasDesenho, transformar } from '../modelo/desenho'
import type { Documento } from '../modelo/tipos'
import { t } from '../textos'

export function Previsao({ doc }: { doc: Documento }) {
  const src = useMemo(() => {
    const formas = formasDesenho(doc), c = caixaFormas(formas), k = 1 / doc.escala
    if (!c) return null
    const svg = escreverSvg(transformar(formas, k, 2 - c.x1 * k, 2 - c.y1 * k), Math.ceil((c.x2 - c.x1) * k + 4), Math.ceil((c.y2 - c.y1) * k + 4), doc.nome)
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  }, [doc])
  return src ? <img src={src} alt="" /> : <span className="sem-desenho nota">{t.folha.vazia}</span>
}
