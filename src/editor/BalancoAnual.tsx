// Balanço anual da condensação, por baixo do diagrama de Glaser: resultado, gráfico e tabela dos 12 meses.
import { useId, useMemo } from 'react'
import { escreverSvg } from '../exportar/svg'
import type { BalancoAnual as Conta } from '../modelo/balancoAnual'
import { transformar } from '../modelo/desenho'
import type { Relatorio } from '../modelo/relatorio'
import { LARGURA_GLASER } from '../modelo/relatorioCondensacao'
import { t } from '../textos'
import { Fonte, TabelaRelatorio } from './TabelaRelatorio'

const x = t.relatorios

export function BalancoAnual({ conta, rel }: { conta: Conta; rel: Relatorio }) {
  const raiz = useId(), { diagrama } = rel
  const src = useMemo(() => (diagrama ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(escreverSvg(transformar(diagrama.formas, 1, 0, diagrama.altura), LARGURA_GLASER, diagrama.altura, rel.titulo))}` : null), [diagrama, rel.titulo])
  return (
    <section className="condensacao balanco" aria-labelledby={`${raiz}t`}>
      <h2 id={`${raiz}t`}>{rel.titulo}</h2>
      <div className={conta.balanco?.estado === 'livre' && !conta.noMaximo ? 'diferente bom' : 'diferente'} role="status">
        <p><strong>{rel.resultado}.</strong></p>
        {rel.avisos.map((a) => <p key={a}>{a}</p>)}
      </div>
      {rel.complemento && <p className="nota">{rel.complemento}</p>}
      {src && <img className="glaser" src={src} alt={`${rel.titulo}. ${rel.resultado}`} />}
      {rel.linhas.length > 0 && <><h3>{rel.dados}</h3><TabelaRelatorio rel={rel} aoPreencher={() => {}} /></>}
      <h3>{x.formula}</h3>
      <div className="formula">{rel.formula.map((f) => <div key={f}>{f}</div>)}<div><Fonte texto={rel.fonteFormula!.texto} url={rel.fonteFormula!.ligacao} /></div></div>
      <h3>{x.naoInclui}</h3>
      <ul>{rel.exclusoes.map((e) => <li key={e}>{e}</li>)}</ul>
    </section>
  )
}
