// Painel «Layers»: nome, cor, visibilidade, bloqueio e layer ativo.
import { useEditor } from '../estado/editor'
import { t } from '../textos'
import { CampoTexto } from './Campos'
import { PainelFundo } from './PainelFundo'

export function PainelLayers() {
  const { doc, layerAtivo } = useEditor()
  const a = useEditor.getState()
  const l = t.layers
  return (
    <>
      <h2>{l.titulo}</h2>
      <p className="nota">{l.ajuda}</p>
      <ul className="layers">
        {doc.layers.map((x) => (
          <li key={x.id} className={x.id === layerAtivo ? 'ativo' : undefined}>
            <input type="radio" name="layer-ativo" checked={x.id === layerAtivo} aria-label={`${l.ativar}: ${x.nome}`} title={l.ativar} onChange={() => a.ativarLayer(x.id)} />
            <input type="color" key={x.cor} defaultValue={x.cor} aria-label={`${l.cor}: ${x.nome}`} title={l.cor}
              onBlur={(e) => { if (e.target.value !== x.cor) a.alterarLayer(x.id, { cor: e.target.value }) }} />
            <CampoTexto oculto rotulo={l.nome} valor={x.nome} aoMudar={(nome) => a.alterarLayer(x.id, { nome })} />
            <div className="estados">
              <button aria-pressed={!x.visivel} onClick={() => a.alterarLayer(x.id, { visivel: !x.visivel })}>{x.visivel ? l.visivel : l.oculto}</button>
              <button aria-pressed={x.bloqueado} onClick={() => a.alterarLayer(x.id, { bloqueado: !x.bloqueado })}>{x.bloqueado ? l.bloqueado : l.livre}</button>
              <button onClick={() => a.apagarLayer(x.id)}>{l.apagar}</button>
            </div>
          </li>
        ))}
      </ul>
      <button onClick={a.novoLayer}>{l.novo}</button>
      <PainelFundo />
    </>
  )
}
