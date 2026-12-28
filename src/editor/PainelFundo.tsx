// Desenho de fundo no painel «Layers»: importar, intensidade, layers visíveis, mover e retirar.
import { useId, useState } from 'react'
import { useEditor } from '../estado/editor'
import { escolherFicheiro } from '../estado/ficheiros'
import { lerDxf, type DxfLido } from '../modelo/lerDxf'
import { t } from '../textos'
import { ImportarDxf } from './ImportarDxf'

const x = t.fundo
export const quantos = (n: number, [um, varios]: string[]) => `${n} ${n === 1 ? um : varios}`

export function PainelFundo() {
  const f = useEditor((s) => s.doc.fundo), ferramenta = useEditor((s) => s.ferramenta), a = useEditor.getState()
  const [lido, setLido] = useState<{ nome: string; dxf: DxfLido } | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const raiz = useId()
  const importar = async () => {
    setErro(null)
    try {
      const e = await escolherFicheiro(x.tipo, 'dxf', 'application/dxf')
      if (!e) return
      const dxf = lerDxf(await e.ficheiro.arrayBuffer())
      if ('erro' in dxf) setErro(x.erros[dxf.erro]); else setLido({ nome: e.ficheiro.name, dxf })
    } catch { setErro(x.erros.naoDxf) }
  }
  return (
    <section className="do-fundo" aria-labelledby={`${raiz}t`}>
      <h2 id={`${raiz}t`}>{x.titulo}</h2>
      {!f ? <><p className="nota">{x.sem} {x.dwg}</p><button onClick={() => void importar()}>{x.importar}</button></> : <>
        <p>{f.nome} <span className="nota">({(x.nomesUnidades[String(f.unidade)] ?? '').toLowerCase()}{f.escala > 1 && `, ${x.naFolha} 1:${f.escala}`})</span></p>
        <p className="nota">{x.nota}</p>
        <div className="intensidade"><label htmlFor={`${raiz}i`}>{x.intensidade}</label>
          <input key={f.intensidade} id={`${raiz}i`} type="range" min={10} max={100} step={5} defaultValue={f.intensidade}
            ref={(e) => { if (e) e.onchange = () => { if (Number(e.value) !== f.intensidade) a.alterarFundo({ intensidade: Number(e.value) }) } }} /></div>
        <h3>{x.layers}</h3>
        {f.layers.map((l, i) => (
          <label key={l.nome} className="opcao-layer"><input type="checkbox" checked={l.visivel} onChange={() => a.alterarFundo({ layers: f.layers.map((y, j) => (j === i ? { ...y, visivel: !y.visivel } : y)) })} /><span>{l.nome}</span><small>{quantos(l.objetos, x.objetos)}</small></label>
        ))}
        <div className="acoes-fundo"><button aria-pressed={ferramenta === 'fundo'} onClick={() => a.escolherFerramenta(ferramenta === 'fundo' ? 'selecionar' : 'fundo')}>{x.mover}</button><button onClick={() => void importar()}>{x.trocar}</button><button onClick={() => a.porFundo(null)}>{x.retirar}</button></div>
        <p className="nota">{x.agarra}</p>
      </>}
      {erro && <p className="erro" role="alert">{erro}</p>}
      {lido && <ImportarDxf {...lido} aoFechar={() => setLido(null)} />}
    </section>
  )
}
