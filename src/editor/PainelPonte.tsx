// Separador «Ponte»: explica a ponte térmica do detalhe aberto, muda o isolamento que a corrige e compara.
import { useId, useMemo, useState } from 'react'
import { useEditor } from '../estado/editor'
import { formatarMm } from '../modelo/numeros'
import { lerMarca, type Conta, type PonteDesenhada, type PonteSituacao } from '../modelo/ponteTermica'
import { decimal, enumerar } from '../modelo/relatorio'
import { dizerU } from '../modelo/folhaComparacao'
import { t } from '../textos'
import { ligacaoDe } from '../modelo/catalogo'
import { CompararPonte } from './CompararPonte'
import { Eixos, Ficha } from './EscolherSituacao'

const x = t.ponte
const valor = (c: Conta) => (c.U === null ? x.preencher : dizerU(c.U))

export function PainelPonte() {
  const id = useId(), doc = useEditor((s) => s.doc), ver = useEditor((s) => s.verPonte)
  const p = useMemo(() => lerMarca(doc, t), [doc])
  const [compara, setCompara] = useState(false)
  if (!p) return <p className="nota">{t.alterar.semModelo}</p>
  const { corrigirPonte, trocarSituacao, mostrarPonte } = useEditor.getState(), tipo = 'ligacao' in p ? ligacaoDe(p.ligacao)! : null
  return (
    <div className="ponte">
      <h2>{x.titulo}</h2><p className="nota">{'ligacao' in p ? t.catalogo.lista[p.ligacao].nome : t.modelos.lista[p.id].nome}</p>
      {'ligacao' in p ? <Eixos tipo={tipo!} escolha={p.escolha} aoMudar={trocarSituacao} curto /> : <>
      <h3 id={`${id}-isolamento`}>{t.modelos.parametros[p.parametro]}</h3>
      <div className="segmentos" role="group" aria-labelledby={`${id}-isolamento`}>{p.opcoes.map((v) => <button key={v} aria-pressed={v === p.valor} onClick={() => corrigirPonte(v)}>{v ? `${formatarMm(v)} mm` : t.modelos.nenhum}</button>)}</div></>}
      <label className="visto"><input type="checkbox" checked={ver} onChange={(e) => mostrarPonte(e.target.checked)} />{x.assinalar}</label>
      <p className="nota">{x.soGuia}</p>
      <div aria-live="polite"><Contas p={p} /></div>
      <h3>{tipo && p.corrigida ? t.catalogo.aqui : x.porque}</h3><p>{p.porque}</p>
      {!(tipo && p.corrigida) && <><h3>{x.causa}</h3><p>{x.causaTexto}</p></>}
      <h3>{tipo && p.corrigida ? t.catalogo.atencao : x.corrige}</h3><p>{p.corrige}{!tipo && p.corrigida && ` ${x.desenhado}`}</p>
      {(!tipo || tipo.par((p as PonteSituacao).escolha)) && <p><button onClick={() => setCompara(true)}>{x.comparar}</button></p>}
      {'ligacao' in p ? <Ficha tipo={tipo!} escolha={p.escolha} /> : <p><a href={p.catalogo} target="_blank" rel="noopener noreferrer">{x.catalogo}</a></p>}
      {compara && <CompararPonte aoFechar={() => setCompara(false)} />}
    </div>
  )
}

function Contas({ p: { corrente, local } }: { p: PonteDesenhada }) {
  const vezes = corrente.U && local?.U ? local.U / corrente.U : null, faltam = [...new Set([...corrente.faltam, ...(local?.faltam ?? [])])]
  return (
    <>
      <dl><dt>{x.corrente}</dt><dd>{valor(corrente)}</dd><dt>{local ? x.zona[local.nome] : x.zonaOutra}</dt><dd>{local ? valor(local) : x.naoSeAplica}</dd></dl>
      {vezes !== null && <p>{vezes > 1.5 ? x.vezes.replace('{n}', decimal(vezes, 1)) : x.quase}</p>}
      {faltam.length > 0 && <p className="nota">{x.falta.replace('{x}', enumerar(faltam, t.relatorios.e))}</p>}
      {corrente.vazio && <p className="nota">{t.catalogo.vazio}</p>}
      {!faltam.length && !corrente.vazio && (corrente.U === null || local?.U === null) && <p className="nota">{x.semLinha}</p>}
      <p className="nota">{local ? x.camadas : x.soPsi}</p>
    </>
  )
}
