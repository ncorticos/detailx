// Página «Biblioteca»: filtros, lista de materiais, ficha e materiais próprios.
import { useEffect, useId, useMemo, useState } from 'react'
import { useBiblioteca } from '../estado/biblioteca'
import { useEditor } from '../estado/editor'
import { abrirBiblioteca, guardarBiblioteca } from '../estado/ficheiros'
import { filtrar, SEM_FILTROS, temDados, todosMateriais, type Filtros } from '../modelo/biblioteca'
import { eProprio, mesmaFicha, novoIdMaterial } from '../modelo/fichaMaterial'
import { artesIniciais, type Material } from '../modelo/materiais'
import { lerMedida } from '../modelo/numeros'
import { t } from '../textos'
import { Amostra } from './DesenhoTrama'
import { DadosMaterial } from './FichaMaterial'
import { FormularioMaterial } from './FormularioMaterial'
import { Pergunta } from './Pergunta'
import type { Preencher } from './Relatorios'

const x = t.biblioteca
const ARTES = artesIniciais()

/** Fica montada quando se volta ao desenho, para não perder filtros nem um formulário a meio. */
/** Com `preencher`, abre logo o formulário do valor em falta e volta ao relatório no fim. */
export function Biblioteca({ visivel, escolhido, aoEscolher, preencher, aoPreencher }: { visivel: boolean; escolhido: string; aoEscolher(id: string): void; preencher: Preencher | null; aoPreencher(): void }) {
  const { materiais: meus, mensagem } = useBiblioteca()
  const { guardar, apagar, juntar, avisar } = useBiblioteca.getState()
  const doProjeto = useEditor((s) => s.doc.materiais)
  const artes = useEditor((s) => s.doc.artes)
  const aviso = useEditor((s) => s.aviso)
  const [f, setF] = useState<Filtros>(SEM_FILTROS)
  const [maximo, setMaximo] = useState('')
  const [form, setForm] = useState<{ m: Material; base: string | null; espessura?: number; outras?: boolean; para?: Preencher } | null>(null)
  const [pergunta, setPergunta] = useState(false)
  const raiz = useId()

  const todos = useMemo(() => todosMateriais(meus, doProjeto), [meus, doProjeto])
  const ids = useMemo(() => new Set(meus.map((m) => m.id)), [meus])
  const lista = useMemo(() => filtrar(todos, f, ids), [todos, f, ids])
  const comValor = todos.filter((m) => m.propriedades.condutibilidade).length
  const m = todos.find((y) => y.id === escolhido) ?? todos[0]
  const nomeArte = (id: string) => ARTES.find((a) => a.id === id)?.nome ?? artes.find((a) => a.id === id)?.nome ?? t.legenda.porAtribuir
  const noProjeto = doProjeto.find((y) => y.id === m.id)
  const maximoErrado = !!maximo.trim() && lerMedida(maximo) === null
  const limpar = () => { setF(SEM_FILTROS); setMaximo('') }

  useEffect(() => {
    if (!preencher) { setForm((g) => (g?.para ? null : g)); return }
    const alvo = todos.find((y) => y.id === preencher.materialId)
    if (!alvo) return
    avisar(null)
    // Um genérico não se altera: faz-se um próprio a partir dele
    setForm({ ...(eProprio(alvo.id) ? { m: alvo, base: null } : { m: { ...alvo, id: novoIdMaterial() }, base: alvo.nome }), ...(preencher.dado === 'termica' ? { espessura: preencher.espessura } : preencher.dado === 'vapor' ? {} : { outras: true }), para: preencher })
    // Só quando se chega do relatório
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preencher])

  const opcoes = <C extends 'origem' | 'dados'>(campo: C, nomes: Record<Filtros[C], string>) => (
    <fieldset><legend>{x[campo]}</legend>
      {(Object.entries(nomes) as [Filtros[C], string][]).map(([v, nome]) => (
        <label key={v} className="opcao"><input type="radio" name={raiz + campo} checked={f[campo] === v} onChange={() => setF({ ...f, [campo]: v })} />{nome}</label>
      ))}
    </fieldset>
  )
  const guardarMaterial = (novo: Material) => {
    guardar(novo)
    useEditor.getState().atualizarMaterial(novo)
    setForm(null); aoEscolher(novo.id); limpar()
    const falhou = useBiblioteca.getState().mensagem?.erro
    if (!falhou) avisar(x.guardado)
    if (form?.para) { useEditor.getState().trocarMaterial(form.para.detalheId, form.para.materialId, novo.id); if (!falhou) aoPreencher() }
  }

  return (
    <section role="main" className="pagina" hidden={!visivel} aria-labelledby="titulo-biblioteca">
      <h1 id="titulo-biblioteca" className="so-leitor">{t.paginas.biblioteca}</h1>
      <div className="filtros" inert={!!form}>
        <div className="campo"><label htmlFor={`${raiz}q`}>{x.procurar}</label><input id={`${raiz}q`} type="search" value={f.texto} onChange={(e) => setF({ ...f, texto: e.target.value })} /></div>
        <div className="campo"><label htmlFor={`${raiz}arte`}>{x.arte}</label>
          <select id={`${raiz}arte`} value={f.arte} onChange={(e) => setF({ ...f, arte: e.target.value })}><option value="">{x.todas}</option>{ARTES.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}</select></div>
        {opcoes('origem', x.origens)}
        {opcoes('dados', x.estados)}
        <fieldset><legend>{x.desempenho}</legend>
          <div className="campo"><label htmlFor={`${raiz}max`}>{x.maximo}</label>
            <input id={`${raiz}max`} inputMode="decimal" value={maximo} disabled={!comValor && !maximo} aria-invalid={maximoErrado || undefined} aria-describedby={`${raiz}nota`}
              onChange={(e) => { setMaximo(e.target.value); setF({ ...f, condutibilidadeMax: lerMedida(e.target.value) }) }} /></div>
          <p id={`${raiz}nota`} className={maximoErrado ? 'erro' : 'nota'}>{maximoErrado ? x.maximoErrado : comValor ? `${comValor} ${x.comValor}` : x.semValores}</p>
        </fieldset>
        <h2>{x.pessoal}</h2>
        <p className="nota">{x.pessoalNota}</p>
        <button className="simples" onClick={() => void guardarBiblioteca()}>{x.guardarFicheiro}</button>
        <button className="simples" onClick={() => void abrirBiblioteca()}>{x.abrirFicheiro}</button>
      </div>
      <div className="lista" inert={!!form}>
        {lista.length ? (
          <table>
            <thead><tr><th scope="col"><span className="so-leitor">{t.selecao.material}</span></th><th scope="col">{x.material}</th><th scope="col">{x.arte}</th><th scope="col">{x.origem}</th><th scope="col">{x.dados}</th></tr></thead>
            <tbody>{lista.map((y) => (
              <tr key={y.id} className={y.id === m.id ? 'escolhido' : undefined} onClick={() => aoEscolher(y.id)}>
                <td><Amostra cor={y.cor} trama={y.trama} /></td>
                <td><button aria-pressed={y.id === m.id}>{y.nome}</button>{y.fabricante && <small>{y.fabricante}</small>}</td>
                <td>{nomeArte(y.arte)}</td><td>{ids.has(y.id) ? x.meu : eProprio(y.id) ? x.doProjeto : x.generico}</td><td>{temDados(y) ? x.comFonte : t.materiais.porPreencher}</td>
              </tr>
            ))}</tbody>
          </table>
        ) : <p className="nota">{x.nenhum} <button className="simples" onClick={limpar}>{x.limpar}</button></p>}
      </div>
      <div className="lateral">
        {form ? <FormularioMaterial key={form.m.id} {...form} aoGuardar={guardarMaterial} aoCancelar={() => { setForm(null); if (form.para) aoPreencher() }} /> : (
          <>
            <div className="ficha"><Amostra cor={m.cor} trama={m.trama} /><h2>{m.nome}</h2></div>
            <p className="nota">{nomeArte(m.arte)}</p>
            <DadosMaterial m={m} />
            {ids.has(m.id) && noProjeto && !mesmaFicha(noProjeto, m) && (
              <div className="diferente"><p>{x.diferente}</p><button onClick={() => useEditor.getState().atualizarMaterial(m)}>{x.usarEsta}</button></div>
            )}
            <div className="acoes">
              {ids.has(m.id) && <button onClick={() => { avisar(null); setForm({ m, base: null }) }}>{x.editar}</button>}
              {eProprio(m.id) && !ids.has(m.id) && <button onClick={() => { juntar([m]) }}>{x.juntar}</button>}
              <button onClick={() => { avisar(null); setForm({ m: { ...m, id: novoIdMaterial() }, base: m.nome }) }}>{eProprio(m.id) ? x.duplicar : x.criar}</button>
              {ids.has(m.id) && <button onClick={() => setPergunta(true)}>{x.apagar}</button>}
            </div>
          </>
        )}
        <p role="status" className={aviso || mensagem?.erro ? 'erro' : 'nota'}>{visivel && (aviso ?? mensagem?.texto)}</p>
      </div>
      {pergunta && <Pergunta titulo={x.apagarTitulo} texto={x.apagarTexto} confirmar={x.apagar} cancelar={x.cancelar} aoFechar={() => setPergunta(false)}
        aoConfirmar={() => { apagar(m.id); if (!useBiblioteca.getState().mensagem?.erro) avisar(x.apagado) }} />}
    </section>
  )
}
