// Formulário de um material próprio. O aspeto e a arte vêm do material de partida.
import { citado } from '../textos/idioma'
import { useId, useRef, useState } from 'react'
import { formularioDe, lerFormulario, type CamposCarbono, type CamposPropriedade, type CamposResistencia, type ErroForm } from '../modelo/fichaMaterial'
import { UNIDADES, UNIDADES_CARBONO, type Carbono, type Material, type NomePropriedade, type Unidade } from '../modelo/materiais'
import { formatarValor } from '../modelo/numeros'
import { t } from '../textos'
import { UNIDADE_DE } from './FichaMaterial'

const x = t.biblioteca
const VAZIA: CamposResistencia = { espessura: '', valor: '', fonte: '', revisao: '' }
const hoje = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10) }

/** `m` já traz o id a usar; `base` é o nome do material de partida, se for novo. */
export function FormularioMaterial({ m, base, espessura, outras: abertas, para, aoGuardar, aoCancelar }: { /** Veio-se completar a massa volúmica ou o carbono. */ outras?: boolean; m: Material; base: string | null; /** Espessura cuja resistência falta. */ espessura?: number; para?: object; aoGuardar(m: Material): void; aoCancelar(): void }) {
  const [f, setF] = useState(() => {
    const g = formularioDe(m), falta = espessura !== undefined && !m.resistencias?.some((r) => r.espessura === espessura)
    return { ...g, ...(base ? { nome: '' } : {}), resistencias: falta || !g.resistencias.length ? [{ ...VAZIA, espessura: espessura === undefined ? '' : formatarValor(espessura) }, ...g.resistencias] : g.resistencias }
  })
  const [erro, setErro] = useState<{ erro: ErroForm; campo: string } | null>(null)
  const [outras, setOutras] = useState(() => abertas || !!(m.propriedades.massaVolumica || m.propriedades.carbono))
  const form = useRef<HTMLFormElement>(null)
  const raiz = useId()

  const campo = (nome: string, rotulo: string, valor: string, mudar: (v: string) => void, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="campo"><label htmlFor={raiz + nome}>{rotulo}</label>
      <input id={raiz + nome} name={nome} autoComplete="off" value={valor} onChange={(e) => mudar(e.target.value)} {...extra}
        aria-invalid={erro?.campo === nome || undefined} aria-describedby={erro?.campo === nome ? `${raiz}erro` : undefined} /></div>
  )
  const propriedade = (n: Exclude<NomePropriedade, 'carbono'>) => {
    const p = f.propriedades[n]
    const mudar = (c: Partial<CamposPropriedade>) => setF({ ...f, propriedades: { ...f.propriedades, [n]: { ...p, ...c } } })
    return (
      <fieldset key={n}><legend>{t.materiais[n]}</legend>
        {n === 'difusao' && <p className="nota">{x.difusaoAjuda}</p>}{campo(`${n}.valor`, UNIDADE_DE[n] ? `${x.valor} ${UNIDADE_DE[n]}` : x.valorMu, p.valor, (valor) => mudar({ valor }), { inputMode: 'decimal' })}
        <div className="grelha2">{campo(`${n}.fonte`, x.fonte, p.fonte, (fonte) => mudar({ fonte }))}{campo(`${n}.revisao`, x.data, p.revisao, (revisao) => mudar({ revisao }), { type: 'date' })}</div>
      </fieldset>
    )
  }
  const camposCarbono = () => {
    const c = f.propriedades.carbono, mudar = (d: Partial<CamposCarbono>) => setF({ ...f, propriedades: { ...f.propriedades, carbono: { ...c, ...d } } })
    return (
      <fieldset><legend>{t.materiais.carbono}</legend><p className="nota">{x.carbonoNota}</p>
        <div className="grelha2">{campo('carbono.valor', x.fossil, c.valor, (valor) => mudar({ valor }), { inputMode: 'decimal' })}
          <div className="campo"><label htmlFor={`${raiz}por`}>{x.por}</label><select id={`${raiz}por`} name="carbono.por" value={c.por} onChange={(e) => mudar({ por: e.target.value as Carbono['por'] })}>{UNIDADES_CARBONO.map((u) => <option key={u}>{u}</option>)}</select></div></div>
        <div className="grelha2">{campo('carbono.biogenico', x.biogenico, c.biogenico, (biogenico) => mudar({ biogenico }))}{campo('carbono.ate', x.ate, c.ate, (ate) => mudar({ ate }), { inputMode: 'numeric' })}</div>
        {c.por === 'm²' ? campo('carbono.espessura', x.soEspessura, c.espessura, (e) => mudar({ espessura: e }), { inputMode: 'decimal' }) : campo('carbono.massaVolumica', x.massaFonte, c.massaVolumica, (massaVolumica) => mudar({ massaVolumica }), { inputMode: 'decimal' })}
        <div className="grelha2">{campo('carbono.fonte', x.fonte, c.fonte, (fonte) => mudar({ fonte }))}{campo('carbono.revisao', x.data, c.revisao, (revisao) => mudar({ revisao }), { type: 'date' })}</div>
      </fieldset>
    )
  }
  const inteira = (r: CamposResistencia, i: number) => {
    const n = `resistencias.${i}`, mudar = (c: Partial<CamposResistencia>) => setF({ ...f, resistencias: f.resistencias.map((y, j) => (j === i ? { ...y, ...c } : y)) })
    return (
      <div key={i} className="inteira">
        <div className="grelha2">{campo(`${n}.espessura`, x.espessura, r.espessura, (espessura) => mudar({ espessura }), { inputMode: 'decimal' })}{campo(`${n}.valor`, x.resistencia, r.valor, (valor) => mudar({ valor }), { inputMode: 'decimal' })}</div>
        <div className="grelha2">{campo(`${n}.fonte`, x.fonte, r.fonte, (fonte) => mudar({ fonte }))}{campo(`${n}.revisao`, x.data, r.revisao, (revisao) => mudar({ revisao }), { type: 'date' })}</div>
      </div>
    )
  }
  const guardar = (e: React.FormEvent) => {
    e.preventDefault()
    const l = lerFormulario(f, m, hoje())
    if ('material' in l) { aoGuardar(l.material); return }
    setErro(l)
    if (/^(massa|carbono)/.test(l.campo)) setOutras(true)
    // Depois de abrir a secção onde está o erro
    requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>(`[name="${l.campo}"]`)?.focus())
  }
  return (
    <form ref={form} onSubmit={guardar} noValidate>
      <h2>{base ? x.novoTitulo : x.editarTitulo}</h2>
      <p className="nota">{base ? `${x.copiado} ${citado(base)}. ${x.novoNota}` : x.editarNota}</p>
      {para && base && <p className="diferente">{x.substitui} {citado(base)}.</p>}
      {campo('nome', x.nome, f.nome, (nome) => setF({ ...f, nome }), { autoFocus: true })}
      <div className="grelha2">{campo('fabricante', x.fabricanteOpcional, f.fabricante, (fabricante) => setF({ ...f, fabricante }))}{campo('referencia', x.referencia, f.referencia, (referencia) => setF({ ...f, referencia }))}</div>
      <div className="grelha2">
        {campo('espessuras', x.espessuras, f.espessuras, (espessuras) => setF({ ...f, espessuras }))}
        <div className="campo"><label htmlFor={`${raiz}unidade`}>{x.unidade}</label>
          <select id={`${raiz}unidade`} value={f.unidade} onChange={(e) => setF({ ...f, unidade: e.target.value as Unidade | '' })}><option value="">{x.semUnidade}</option>{UNIDADES.map((u) => <option key={u}>{u}</option>)}</select></div>
      </div>
      <p className="nota">{x.espessurasAjuda}</p>
      {propriedade('condutibilidade')}{propriedade('difusao')}
      <fieldset><legend>{x.inteira}</legend><p className="nota">{x.inteiraAjuda}</p>{f.resistencias.map(inteira)}
        <button type="button" className="simples" onClick={() => setF({ ...f, resistencias: [...f.resistencias, VAZIA] })}>{x.maisEspessura}</button></fieldset>
      <details open={outras} onToggle={(e) => setOutras(e.currentTarget.open)}><summary>{x.outras}</summary>{propriedade('massaVolumica')}{camposCarbono()}</details>
      <p id={`${raiz}erro`} className="erro" role="alert">{erro && x.erros[erro.erro]}</p>
      <div className="acoes"><button className="principal">{x.guardar}</button><button type="button" onClick={aoCancelar}>{x.cancelar}</button></div>
    </form>
  )
}
