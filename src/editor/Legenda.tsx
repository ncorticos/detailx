// Legenda por arte e edição das artes do projeto.
import { useMemo } from 'react'
import { useEditor } from '../estado/editor'
import { construirLegenda } from '../modelo/legenda'
import { t } from '../textos'
import { CampoTexto } from './Campos'
import { Amostra } from './DesenhoTrama'

export function Legenda({ aoEditar }: { aoEditar(): void }) {
  const doc = useEditor((s) => s.doc)
  const { realcar } = useEditor.getState()
  const grupos = useMemo(() => construirLegenda(doc), [doc])
  return (
    <section className="legenda" aria-labelledby="titulo-legenda">
      <div className="cabeca"><h2 id="titulo-legenda">{t.legenda.titulo}</h2><button className="simples" onClick={aoEditar}>{t.legenda.editar}</button></div>
      {!grupos.length && <p className="nota">{t.legenda.vazia}</p>}
      {grupos.map((g) => (
        <div key={g.arteId ?? 'sem'}>
          <h3>{g.nome ?? t.legenda.porAtribuir}</h3>
          <ul>{g.itens.map(({ numero, material: m }) => (
            <li key={m.id} onPointerEnter={() => realcar(m.id)} onPointerLeave={() => realcar(null)}>
              <b>{numero}</b><Amostra cor={m.cor} trama={m.trama} /><span>{m.nome}</span>
            </li>
          ))}</ul>
        </div>
      ))}
    </section>
  )
}

export function EditorArtes({ aoConcluir }: { aoConcluir(): void }) {
  const artes = useEditor((s) => s.doc.artes)
  const a = useEditor.getState()
  const x = t.artes
  return (
    <div className="painel">
      <div className="cabeca"><h2>{x.titulo}</h2><button onClick={aoConcluir}>{x.concluir}</button></div>
      <p className="nota">{x.ajuda}</p>
      <ol className="artes">
        {artes.map((arte, i) => (
          <li key={arte.id}>
            <span className="ordem">
              <button aria-label={`${x.subir}: ${arte.nome}`} title={x.subir} disabled={i === 0} onClick={() => a.moverArte(arte.id, -1)}>▲</button>
              <button aria-label={`${x.descer}: ${arte.nome}`} title={x.descer} disabled={i === artes.length - 1} onClick={() => a.moverArte(arte.id, 1)}>▼</button>
            </span>
            <CampoTexto oculto rotulo={x.nome} valor={arte.nome} aoMudar={(nome) => a.renomearArte(arte.id, nome)} />
            <button className="retirar" aria-label={`${x.apagar}: ${arte.nome}`} title={x.apagar} onClick={() => a.apagarArte(arte.id)}>×</button>
          </li>
        ))}
      </ol>
      <button onClick={a.novaArte}>{x.nova}</button>
    </div>
  )
}
