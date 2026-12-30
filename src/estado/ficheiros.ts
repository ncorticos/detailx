// Ligação ao browser: abrir, guardar, descarregar e cópia automática de recurso.
import { projetoNaLingua } from '../textos/projetoNaLingua'
import type { DaIA } from '../partilha/ligacaoIA'
import { citado } from '../textos/idioma'
import { escreverBiblioteca, lerBiblioteca } from '../modelo/biblioteca'
import { escreverProjeto, lerProjeto, nomeFicheiro, type Leitura } from '../modelo/ficheiro'
import { useBiblioteca } from './biblioteca'
import { useEditor } from './editor'
import { t } from '../textos'

/** Partes da File System Access API que usamos; só existem em alguns browsers. */
export interface Destino { name: string; getFile(): Promise<File>; createWritable(): Promise<{ write(d: string): Promise<void>; close(): Promise<void> }> }
interface Tipos { types: { description: string; accept: Record<string, string[]> }[] }
type JanelaComFicheiros = Window & {
  showSaveFilePicker?(o: Tipos & { suggestedName: string }): Promise<Destino>
  showOpenFilePicker?(o: Tipos): Promise<Destino[]>
}
const janela = () => window as JanelaComFicheiros
const tipos = (description: string, extensao = 'json', mime = 'application/json'): Tipos => ({ types: [{ description, accept: { [mime]: [`.${extensao}`] } }] })
const cancelado = (e: unknown) => e instanceof DOMException && e.name === 'AbortError'

export function descarregar(conteudo: BlobPart, nome: string, mime: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: mime }))
  const a = Object.assign(document.createElement('a'), { href: url, download: nome })
  document.body.append(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** Escreve no destino dado ou no que o utilizador escolher; sem essa API, descarrega. */
async function escrever(texto: string, sugestao: string, tipo: string, destino: Destino | null): Promise<{ nome: string; destino: Destino | null }> {
  if (!destino && janela().showSaveFilePicker) destino = await janela().showSaveFilePicker!({ ...tipos(tipo), suggestedName: sugestao })
  if (destino) {
    const w = await destino.createWritable()
    await w.write(texto); await w.close()
  } else descarregar(texto, sugestao, 'application/json')
  return { nome: destino?.name ?? sugestao, destino }
}

export async function guardar() {
  const { projeto, ficheiro, marcarGuardado } = useEditor.getState()
  try {
    const escrito = await escrever(escreverProjeto(projeto), `${nomeFicheiro(projeto.nome || t.documento.projetoSemNome)}.json`, t.ficheiro.tipo, ficheiro?.destino ?? null)
    // Marca o que foi escrito: se entretanto houve alterações, continuam por guardar
    marcarGuardado(projeto, escrito)
  } catch (e) {
    if (!cancelado(e)) useEditor.setState({ aviso: t.ficheiro.falhou })
  }
}

/** Pede um ficheiro ao utilizador; null se desistir. */
export async function escolherFicheiro(tipo: string, extensao = 'json', mime = 'application/json'): Promise<{ ficheiro: File; destino: Destino | null } | null> {
  if (janela().showOpenFilePicker) {
    try { const [d] = await janela().showOpenFilePicker!(tipos(tipo, extensao, mime)); return { ficheiro: await d.getFile(), destino: d } }
    catch (e) { if (cancelado(e)) return null; throw e }
  }
  return new Promise((ok) => {
    const i = Object.assign(document.createElement('input'), { type: 'file', accept: `.${extensao},${mime}` })
    i.onchange = () => ok(i.files?.[0] ? { ficheiro: i.files[0], destino: null } : null)
    i.oncancel = () => ok(null)
    i.click()
  })
}

export const mensagemErro = (l: Extract<Leitura, { erro: unknown }>) => (l.erro === 'invalido' ? `${t.ficheiro.erros.invalido} ${citado(l.onde)}.` : t.ficheiro.erros[l.erro])

/** Diz se abriu um projeto. */
export async function abrir(): Promise<boolean> {
  try {
    const escolha = await escolherFicheiro(t.ficheiro.tipo)
    if (!escolha) return false
    const l = lerProjeto(await escolha.ficheiro.text())
    if ('erro' in l) { useEditor.setState({ aviso: mensagemErro(l) }); return false }
    useEditor.getState().carregar(projetoNaLingua(l.projeto), { nome: escolha.ficheiro.name, destino: escolha.destino })
    return true
  } catch { useEditor.setState({ aviso: t.ficheiro.erros.ilegivel }); return false }
}

export async function guardarBiblioteca() {
  const { materiais, avisar } = useBiblioteca.getState()
  if (!materiais.length) { avisar(t.biblioteca.vazia); return }
  try {
    const { nome } = await escrever(escreverBiblioteca(materiais), 'biblioteca-materiais.json', t.biblioteca.tipo, null)
    avisar(`${t.biblioteca.ficheiroGuardado} ${nome}.`)
  } catch (e) { if (!cancelado(e)) avisar(t.ficheiro.falhou, true) }
}
export async function abrirBiblioteca() {
  const { juntar, avisar } = useBiblioteca.getState(), erros = t.biblioteca.errosFicheiro
  try {
    const escolha = await escolherFicheiro(t.biblioteca.tipo)
    if (!escolha) return
    const l = lerBiblioteca(await escolha.ficheiro.text())
    if ('erro' in l) { avisar(l.erro === 'invalido' ? `${erros.invalido} ${citado(l.onde)}.` : erros[l.erro], true); return }
    const n = juntar(l.materiais)
    // Se a gravação falhou, fica à vista esse aviso
    if (!useBiblioteca.getState().mensagem?.erro) avisar(n ? `${t.biblioteca.juntou} ${n}.` : t.biblioteca.nadaNovo)
  } catch { avisar(erros.ilegivel, true) }
}

const CHAVE = 'detalhes-construtivos:copia'

/** O que se repõe depois de mudar de língua, para se continuar no mesmo sítio. */
export interface Volta { ativo: string; guardado: boolean; pagina: string; porUsar: DaIA | null }
const VOLTA = 'detailx:volta'
/** Copia o projeto, mesmo já guardado, porque a página vai abrir outra vez. Falso se não couber: nesse caso o browser pergunta antes de sair. */
export function prepararVolta(pagina: string, porUsar: DaIA | null): boolean {
  const { projeto, guardado, ativo } = useEditor.getState()
  try {
    localStorage.setItem(CHAVE, escreverProjeto(projeto))
    sessionStorage.setItem(VOLTA, JSON.stringify({ ativo, guardado: projeto === guardado, pagina, porUsar } satisfies Volta))
    return true
  } catch { return false }
}
export function lerVolta(): Volta | null {
  try { const v = sessionStorage.getItem(VOLTA); sessionStorage.removeItem(VOLTA); return v ? (JSON.parse(v) as Volta) : null } catch { return null }
}

/** Repõe a cópia automática, se houver, e passa a mantê-la enquanto houver alterações por guardar. */
export function ligarCopiaAutomatica(volta: Volta | null = null): () => void {
  try {
    const l = lerProjeto(localStorage.getItem(CHAVE) ?? ''), s = useEditor.getState()
    if ('projeto' in l) {
      const projeto = projetoNaLingua(l.projeto)
      s.carregar(projeto, null)
      if (volta?.guardado) useEditor.setState({ guardado: projeto, recuperado: false })
      if (volta && projeto.detalhes.some((d) => d.id === volta.ativo)) s.abrirDetalhe(volta.ativo)
    }
  } catch { /* sem acesso ao armazenamento: o aviso aparece na primeira cópia */ }
  let espera: ReturnType<typeof setTimeout> | undefined
  const copiar = () => {
    clearTimeout(espera); espera = undefined
    const { projeto, guardado, copiaFalhou } = useEditor.getState()
    let falhou = false
    try { if (projeto === guardado) localStorage.removeItem(CHAVE); else localStorage.setItem(CHAVE, escreverProjeto(projeto)) } catch { falhou = projeto !== guardado }
    if (falhou !== copiaFalhou) useEditor.setState({ copiaFalhou: falhou })
  }
  const largar = useEditor.subscribe((s, a) => {
    if (s.projeto === a.projeto && s.guardado === a.guardado) return
    clearTimeout(espera); espera = setTimeout(copiar, 600)
  })
  const sair = () => { if (espera) copiar() }
  window.addEventListener('pagehide', sair); document.addEventListener('visibilitychange', sair)
  return () => { largar(); clearTimeout(espera); window.removeEventListener('pagehide', sair); document.removeEventListener('visibilitychange', sair) }
}
