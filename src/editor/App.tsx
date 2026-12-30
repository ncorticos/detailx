// Estrutura do editor: barra superior, ferramentas, área de desenho e painel lateral.
import { useEffect, useRef, useState } from 'react'
import { useEditor } from '../estado/editor'
import { abrir, guardar, prepararVolta } from '../estado/ficheiros'
import { passoDaSeta } from '../modelo/teclado'
import { nomeCompleto } from '../modelo/projeto'
import { ESCALAS, type Escala, type Ferramenta } from '../modelo/tipos'
import { t } from '../textos'
import { mudarLingua } from '../textos/idioma'
import { Biblioteca } from './Biblioteca'
import { BotaoLingua } from './BotaoLingua'
import { Alterar } from './Alterar'
import { AreaDesenho, emCampo } from './AreaDesenho'
import { CampoTexto } from './Campos'
import { Detalhes } from './Detalhes'
import { Folha } from './Folha'
import { EditorArtes, Legenda } from './Legenda'
import { Modelos } from './Modelos'
import { Separadores } from './Separadores'
import { PainelLayers } from './PainelLayers'
import { PainelMateriais } from './PainelMateriais'
import { PainelSelecao } from './PainelSelecao'
import { temPonte } from '../modelo/ponteTermica'
import { PainelPonte } from './PainelPonte'
import { PainelRevisao } from './PainelRevisao'
import { Partilhar } from './Partilhar'
import { Pergunta } from './Pergunta'
import type { DaIA } from '../partilha/ligacaoIA'
import { Relatorios, type Aba, type Preencher } from './Relatorios'

const ferramentas: { id: Ferramenta; tecla: string; icone: string }[] = [
  { id: 'selecionar', tecla: 'V', icone: 'M6 3l12 9-6 1-3 6z' },
  { id: 'camadas', tecla: 'C', icone: 'M4 4v16M8 4v16M15 4v16M20 4v16' },
  { id: 'linha', tecla: 'L', icone: 'M4 20L20 4' },
  { id: 'polilinha', tecla: 'P', icone: 'M3 18l6-10 5 7 7-11' },
  { id: 'retangulo', tecla: 'R', icone: 'M4 6h16v12H4z' },
  { id: 'circulo', tecla: 'O', icone: 'M12 4a8 8 0 100 16 8 8 0 000-16z' },
  { id: 'texto', tecla: 'T', icone: 'M5 6V4h14v2M12 4v16M9 20h6' },
  { id: 'cota', tecla: 'D', icone: 'M4 6v12M20 6v12M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3' },
  { id: 'rotura', tecla: 'Z', icone: 'M12 2v6l-4 2 8 4-4 2v6' },
  { id: 'etiqueta', tecla: 'E', icone: 'M4 20l7-7M15 4a5 5 0 100 10 5 5 0 000-10zM15 7v4' },
]

const PAGINAS = ['detalhes', 'desenho', 'relatorios', 'modelos', 'biblioteca'] as const
type Pagina = (typeof PAGINAS)[number]
export const paginaValida = (p?: string) => PAGINAS.find((x) => x === p)
/** Páginas em que se altera o projeto e, por isso, se pode anular. */
const COM_HISTORICO: Pagina[] = ['detalhes', 'desenho', 'relatorios']
/** A mudar de língua com o trabalho já copiado: o browser não precisa de perguntar antes de sair. */
let mudaLingua = false
const porGuardar = () => { const s = useEditor.getState(); return s.projeto !== s.guardado }

function EstadoFicheiro({ comAviso }: { comAviso: boolean }) {
  const { projeto, guardado, ficheiro, recuperado, copiaFalhou, aviso } = useEditor()
  const x = t.ficheiro
  if (comAviso && aviso) return <span className="nota erro" role="alert">{aviso}</span>
  if (projeto === guardado) return <span className="nota">{ficheiro && `${ficheiro.destino ? x.guardado : x.descarregado} ${ficheiro.nome}`}</span>
  return <span className="nota">{copiaFalhou ? x.semCopia : recuperado ? x.recuperado : x.porGuardar}</span>
}

export function App({ inicial, daIA }: { inicial: Pagina; daIA: DaIA | 'estragada' | null }) {
  /** Pormenor trazido por uma ligação: fica à vista até ser usado. */
  const [porUsar, setPorUsar] = useState(daIA)
  const { doc, projeto, ativo, ferramenta, passado, futuro, selecao, abertura } = useEditor()
  const a = useEditor.getState()
  const daPonte = temPonte(doc)
  const [escolhido, setSeparador] = useState<'selecao' | 'materiais' | 'layers' | 'pedir' | 'revisao' | 'ponte'>('selecao')
  /** O separador da ponte térmica só existe nos detalhes que a têm. */
  const separador = escolhido === 'ponte' && !daPonte ? 'selecao' : escolhido
  const [pedido, setPedido] = useState({ de: '', frase: '' })
  const [editaArtes, setEditaArtes] = useState(false)
  const [folha, setFolha] = useState(false), [partilha, setPartilha] = useState(false)
  const [pagina, setPagina] = useState<Pagina>(inicial)
  const noDesenho = pagina === 'desenho'
  const [materialAberto, setMaterialAberto] = useState('betao-armado')
  /** Valor em falta que se foi completar à biblioteca a partir de um relatório. */
  const [preencher, setPreencher] = useState<Preencher | null>(null)
  const [aba, setAba] = useState<Aba>('termica')
  const [pergunta, setPergunta] = useState<'abrir' | 'novo' | null>(null)
  const naFolha = useRef(folha)
  naFolha.current = folha
  const paginaAtual = useRef(pagina)
  paginaAtual.current = pagina
  const mudar = (p: Pagina) => { a.limparAviso(); setPreencher(null); setPagina(p) }
  const acoes = { abrir: async () => { if (await abrir()) setPagina('detalhes') }, novo: () => { a.novoProjeto(); setPagina('modelos') } }
  /** Pergunta antes de perder alterações por guardar. */
  const pedir = (o: keyof typeof acoes) => { if (porGuardar()) setPergunta(o); else void acoes[o]() }
  // Selecionar no desenho abre as medidas, exceto a quem está a escolher materiais
  useEffect(() => { if (selecao.length) setSeparador((s) => (s === 'materiais' || s === 'pedir' || s === 'revisao' ? s : 'selecao')) }, [selecao])

  // Ao abrir um destes detalhes, a explicação fica logo à vista
  useEffect(() => { if (temPonte(useEditor.getState().doc)) { setSeparador('ponte'); useEditor.getState().mostrarRevisao(false) } }, [ativo])

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault()
        // Fecha primeiro o campo aberto, para o valor escrito entrar no ficheiro
        if (document.activeElement instanceof HTMLElement && emCampo(document.activeElement)) document.activeElement.blur()
        void guardar(); return
      }
      if (document.querySelector('dialog[open]')) return
      if (naFolha.current) { if (e.key === 'Escape' && !emCampo(e.target)) setFolha(false); return }
      if (!COM_HISTORICO.includes(paginaAtual.current) || emCampo(e.target)) return
      const e_ = useEditor.getState()
      const k = e.key.toLowerCase()
      if (e.metaKey || e.ctrlKey) {
        if (k === 'z') { e.preventDefault(); if (e.shiftKey) e_.refazer(); else e_.anular() }
        if (k === 'y') { e.preventDefault(); e_.refazer() }
        return
      }
      // No painel, as teclas são do painel: nada se apaga nem se move sem querer
      if (e.altKey || paginaAtual.current !== 'desenho' || (e.target instanceof Element && e.target.closest('aside'))) return
      if (k === 'delete' || k === 'backspace') { e.preventDefault(); e_.apagarSelecao(); return }
      const d = passoDaSeta(e.key, e.shiftKey, e_.grelha)
      if (d && e_.selecao.length) { e.preventDefault(); e_.moverSelecao(d.x, d.y); return }
      const f = ferramentas.find((x) => x.tecla.toLowerCase() === k)
      if (f) e_.escolherFerramenta(f.id)
    }
    const sair = (e: BeforeUnloadEvent) => { if (porGuardar() && !mudaLingua) e.preventDefault() }
    window.addEventListener('keydown', tecla); window.addEventListener('beforeunload', sair)
    return () => { window.removeEventListener('keydown', tecla); window.removeEventListener('beforeunload', sair) }
  }, [])

  useEffect(() => { document.title = `${t.paginas[pagina]}. ${t.contas.app}` }, [pagina])
  // Quando o botão que se usou desaparece com a página, o foco segue para a página nova
  useEffect(() => { if (document.activeElement === document.body) document.querySelector<HTMLElement>(pagina === 'desenho' ? '.area' : '.paginas [aria-current]')?.focus({ preventScroll: true }) }, [pagina])
  const exportar = useRef<HTMLButtonElement>(null), esteve = useRef(false)
  useEffect(() => { if (folha) esteve.current = true; else if (esteve.current) { esteve.current = false; exportar.current?.focus() } }, [folha])

  return (
    <>
    <div className="app" inert={folha}>
      <header>
        <div className="titulo">{noDesenho ? <><b>{doc.codigo}</b><CampoTexto key="detalhe" oculto rotulo={t.documento.nome} valor={doc.nome} aoMudar={a.definirNome} /></>
          : <CampoTexto key="projeto" oculto opcional rotulo={t.documento.projeto} sugestao={t.documento.projetoSemNome} valor={projeto.nome} aoMudar={a.definirProjeto} />}</div>
        <div className="paginas" role="group" aria-label={t.paginas.rotulo}>
          {PAGINAS.map((p) => <button key={p} aria-current={pagina === p ? 'page' : undefined} onClick={() => mudar(p)}>{t.paginas[p]}</button>)}
        </div>
        <EstadoFicheiro comAviso={pagina === 'detalhes' || pagina === 'modelos'} />
        <button onClick={() => pedir('abrir')}>{t.barra.abrir}</button>
        <button onClick={() => void guardar()} title="⌘S / Ctrl+S">{t.barra.guardar}</button>
        {COM_HISTORICO.includes(pagina) && <><button onClick={a.anular} disabled={!passado.length}>{t.barra.anular}</button>
        <button onClick={a.refazer} disabled={!futuro.length}>{t.barra.refazer}</button></>}
        {noDesenho && <><label>{t.barra.escala} <select value={doc.escala} onChange={(e) => a.definirEscala(Number(e.target.value) as Escala)}>
          {ESCALAS.map((v) => <option key={v} value={v}>1:{v}</option>)}</select></label>
        <button onClick={() => setPartilha(true)}>{t.barra.partilhar}</button>
        <button ref={exportar} className="principal" onClick={() => setFolha(true)}>{t.barra.exportar}</button></>}
        <BotaoLingua aoMudar={(l) => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); mudaLingua = prepararVolta(pagina, porUsar === 'estragada' ? null : porUsar); mudarLingua(l) }} />
      </header>
      <nav aria-label={t.ferramentas.rotulo} inert={!noDesenho}>
        {ferramentas.map((f) => (
          <button key={f.id} aria-pressed={ferramenta === f.id} title={`${t.ferramentas[f.id]} (${f.tecla})`} onClick={() => a.escolherFerramenta(f.id)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={f.icone} /></svg>{t.ferramentas[f.id]}
          </button>
        ))}
      </nav>
      <main inert={!noDesenho}><h1 className="so-leitor">{nomeCompleto(doc)}</h1><AreaDesenho key={abertura} /></main>
      <aside aria-label={t.teclado.painel} inert={!noDesenho}>{editaArtes ? <EditorArtes aoConcluir={() => setEditaArtes(false)} /> : <>
        <Separadores rotulo={t.teclado.painel} prefixo="sep" painel="painel" opcoes={['selecao', 'materiais', 'layers', 'pedir', 'revisao', ...(daPonte ? ['ponte' as const] : [])] as const} nomes={t.separadores} ativo={separador} aoMudar={(x) => { setSeparador(x); a.mostrarRevisao(x === 'revisao') }} />
        <div className="painel" id="painel" role="tabpanel" aria-labelledby={`sep-${separador}`}>{separador === 'selecao' ? <PainelSelecao /> : separador === 'materiais' ? <PainelMateriais aoAbrir={(id) => { setMaterialAberto(id); setPagina('biblioteca') }} /> : separador === 'pedir' ? <Alterar key={abertura} frase={pedido.de === ativo ? pedido.frase : ''} aoMudarFrase={(frase) => setPedido({ de: ativo, frase })} /> : separador === 'revisao' ? <PainelRevisao key={ativo} /> : separador === 'ponte' ? <PainelPonte /> : <PainelLayers />}
          {separador !== 'materiais' && separador !== 'pedir' && separador !== 'revisao' && separador !== 'ponte' && <Legenda aoEditar={() => setEditaArtes(true)} />}</div>
      </>}</aside>
      {pagina === 'detalhes' && <Detalhes aoAbrir={() => setPagina('desenho')} aoCriar={() => setPagina('modelos')} aoNovoProjeto={() => pedir('novo')} />}
      {pagina === 'modelos' && <Modelos daIA={porUsar} aoUsar={() => { setPorUsar(null); setPagina('desenho') }} />}
      <Biblioteca visivel={pagina === 'biblioteca'} escolhido={materialAberto} aoEscolher={setMaterialAberto} preencher={preencher} aoPreencher={() => { setPreencher(null); setPagina('relatorios') }} />
      {pagina === 'relatorios' && <Relatorios aba={aba} aoMudarAba={setAba} aoPreencher={(p) => { setMaterialAberto(p.materialId); setPreencher(p); setPagina('biblioteca') }} />}
    </div>
    {partilha && <Partilhar aoFechar={() => setPartilha(false)} />}
    {folha && <Folha aoVoltar={() => setFolha(false)} />}
    {pergunta && <Pergunta titulo={t.ficheiro.perguntaTitulo} texto={pergunta === 'abrir' ? t.ficheiro.perguntaTexto : t.ficheiro.perguntaNovo} confirmar={pergunta === 'abrir' ? t.ficheiro.abrirSemGuardar : t.ficheiro.novoSemGuardar} cancelar={t.ficheiro.cancelar} aoConfirmar={() => void acoes[pergunta]()} aoFechar={() => setPergunta(null)} />}
    </>
  )
}
