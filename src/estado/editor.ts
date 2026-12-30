// Estado do editor: projeto, detalhe aberto, histórico, seleção, ferramenta e layers.
import { create } from 'zustand'
import { comMateriaisUsados } from '../modelo/biblioteca'
import { mesmaFicha } from '../modelo/fichaMaterial'
import { material, type Material } from '../modelo/materiais'
import { documentoVazio } from '../modelo/exemplo'
import { modelos } from '../modelo/modelos'
import { lerAtual, mudarEspessura, remodelar } from '../modelo/modelos/remodelar'
import type { Escolha } from '../modelo/catalogo'
import { trocarSituacao, type VistaPonte } from '../modelo/ponteTermica'
import { formatarMm } from '../modelo/numeros'
import * as P from '../modelo/projeto'
import type { Fundo } from '../modelo/fundo'
import { comVersao, novoComentario, reporVersao } from '../modelo/versoes'
import { mover } from '../modelo/geometria'
import { pecasDe, temArea } from '../modelo/pecas'
import { novoId, type Documento, type Escala, type EscolhaJanela, type Ferramenta, type Grelha, type Layer, type LinhaCalculo, type Objeto, type Ponto, type Projeto, type Psi } from '../modelo/tipos'
import { t } from '../textos'
import { useBiblioteca } from './biblioteca'
import type { Destino } from './ficheiros'

const LIMITE_HISTORICO = 200
const CORES = ['#22282b', '#1d4f91', '#7a4fa3', '#9a4a1f', '#2c6e49', '#a3264b']

/** Ficheiro do utilizador; `destino` permite voltar a escrever nele. */
export interface Ficheiro { nome: string; destino: Destino | null }

/** Um passo do histórico: o projeto a repor e o detalhe aberto antes e depois da alteração. */
export interface Passo { projeto: Projeto; antes: string; depois: string }

export interface Estado {
  projeto: Projeto
  /** Id do detalhe aberto. */
  ativo: string
  /** Vista do detalhe aberto; deriva sempre de `projeto` e `ativo`. */
  doc: Documento
  passado: Passo[]
  futuro: Passo[]
  /** Último projeto guardado ou aberto; se for o atual, não há nada por guardar. */
  guardado: Projeto | null
  ficheiro: Ficheiro | null
  recuperado: boolean
  /** Muda a cada detalhe aberto, para a vista voltar a enquadrar. */
  abertura: number
  copiaFalhou: boolean
  selecao: string[]
  ferramenta: Ferramenta
  layerAtivo: string
  grelha: Grelha
  ajuste: boolean
  aviso: string | null
  /** Último aviso que só confirma o que se fez: não é um problema, e não se mostra como erro. */
  confirmacao: string | null
  /** Assinalar a ponte térmica no desenho. É só vista: não se guarda. */
  verPonte: VistaPonte
  /** Separador «Revisão» aberto: mostra os comentários no desenho. */
  revisao: boolean
  /** Onde vai ficar o comentário que se está a escrever. */
  pontoComentario: Ponto | null
  /** Letra do comentário apontado. */
  comentario: string | null
  /** Material apontado na legenda, realçado no desenho. */
  realce: string | null
  escolherFerramenta(f: Ferramenta): void
  selecionar(ids: string[]): void
  acrescentar(o: Objeto): boolean
  alterarObjeto(id: string, f: (o: Objeto) => Objeto): void
  /** Muda a espessura de uma camada; num detalhe vindo de um modelo, o resto acompanha. */
  mudarEspessura(id: string, camada: number, espessura: number): void
  /** Troca o desenho do detalhe aberto num só passo do histórico. */
  alterarDesenho(doc: Documento): void
  /** Muda o isolamento que corrige a ponte térmica do detalhe aberto. */
  corrigirPonte(valor: number): void
  /** Muda a situação do catálogo de pontes térmicas e refaz o desenho. */
  trocarSituacao(escolha: Escolha): void
  mostrarPonte(vista: VistaPonte): void
  moverSelecao(dx: number, dy: number): void
  apagarSelecao(): void
  ordenarSelecao(para: 'frente' | 'tras'): void
  /** Põe, troca ou retira (null) o desenho de fundo. */
  porFundo(f: Fundo | null): void
  alterarFundo(m: Partial<Pick<Fundo, 'dx' | 'dy' | 'intensidade' | 'layers'>>): void
  mostrarRevisao(sim: boolean): void
  comentar(texto: string): void
  resolverComentario(id: string): void
  apagarComentario(id: string): void
  guardarVersao(nota: string): void
  /** Volta ao desenho de uma versão; o atual fica guardado antes. */
  reporVersao(numero: number): void
  /** Põe ou tira o QR da folha deste detalhe. */
  porQr(sim: boolean): void
  definirEscala(e: Escala): void
  definirNome(nome: string): void
  definirProjeto(projeto: string): void
  /** Abre um projeto. Sem ficheiro, vem da cópia automática e fica por guardar. */
  carregar(projeto: Projeto, ficheiro: Ficheiro | null): void
  novoProjeto(): void
  marcarGuardado(projeto: Projeto, ficheiro: Ficheiro): void
  abrirDetalhe(id: string): void
  /** Junta um detalhe ao projeto e abre-o; sem documento, começa em branco. */
  novoDetalhe(doc?: Documento): void
  criarVariante(id: string): void
  apagarDetalhe(id: string): void
  definirNota(id: string, nota: string): void
  /** Comprimento, ψ e referência da ponte térmica de um detalhe. */
  definirPsi(id: string, psi: Psi): void
  /** Sem `janela`, retira-a. */
  definirJanela(id: string, janela?: EscolhaJanela): void
  /** Acrescenta ou substitui uma linha de cálculo, pelo id. */
  definirLinha(detalhe: string, linha: LinhaCalculo): void
  apagarLinha(detalhe: string, linha: string): void
  /** Num só detalhe, passa a usar outro material em todas as peças que tinham o primeiro. */
  trocarMaterial(detalhe: string, de: string, para: string): void
  definirGrelha(g: Grelha): void
  alternarAjuste(): void
  ativarLayer(id: string): void
  novoLayer(): void
  alterarLayer(id: string, m: Partial<Omit<Layer, 'id'>>): void
  apagarLayer(id: string): void
  realcar(materialId: string | null): void
  aplicarMaterial(materialId: string): void
  /** Troca a cópia que o projeto tem deste material; nada acontece se não o usar. */
  atualizarMaterial(m: Material): void
  mudarArte(materialId: string, arteId: string): void
  novaArte(): void
  renomearArte(id: string, nome: string): void
  moverArte(id: string, passo: -1 | 1): void
  apagarArte(id: string): void
  anular(): void
  refazer(): void
  limparAviso(): void
}

export const layerEditavel = (doc: Documento, id: string) => {
  const l = doc.layers.find((x) => x.id === id)
  return !!l && l.visivel && !l.bloqueado
}

export const criarEstado = () => create<Estado>()((set, get) => {
  /** Grava um passo no histórico; não faz nada se o documento não mudar. */
  const alterar = (f: (d: Documento) => Documento) => set((s) => {
    const novo = f(s.doc)
    const doc = novo.objetos === s.doc.objetos ? novo : comMateriaisUsados(novo, useBiblioteca.getState().materiais)
    return doc === s.doc ? s : { ...passo(s, s.ativo), doc, projeto: P.comDocumento(s.projeto, s.ativo, doc) }
  })
  const passo = (s: Estado, depois: string) => ({ passado: [...s.passado, { projeto: s.projeto, antes: s.ativo, depois }].slice(-LIMITE_HISTORICO), futuro: [] })
  /** Vista de um detalhe acabado de abrir. */
  const vista = (projeto: Projeto, id: string, s: Estado) => {
    const doc = P.documentoDe(projeto, id)
    return { projeto, ativo: id, doc, abertura: s.abertura + 1, selecao: [], layerAtivo: doc.layers[0].id, ferramenta: 'selecionar' as const, aviso: null, realce: null, pontoComentario: null, comentario: null }
  }
  /** Muda a lista de detalhes num passo do histórico. */
  const alterarProjeto = (f: (p: Projeto) => Projeto) => set((s) => {
    const projeto = f(s.projeto)
    if (projeto === s.projeto) return s
    const fica = projeto.detalhes.some((d) => d.id === s.ativo)
    const i = s.projeto.detalhes.findIndex((d) => d.id === s.ativo)
    const ativo = fica ? s.ativo : projeto.detalhes[Math.min(i, projeto.detalhes.length - 1)].id
    return { ...passo(s, ativo), ...(fica ? { projeto, ...acertar(P.documentoDe(projeto, ativo), s) } : vista(projeto, ativo, s)) }
  })
  const repor = (p: Passo, ativo: string, s: Estado) => (ativo === s.ativo ? { projeto: p.projeto, ...acertar(P.documentoDe(p.projeto, ativo), s) } : vista(p.projeto, ativo, s))
  /** Depois de trocar de documento, larga a seleção e o layer ativo que já não existam. */
  const acertar = (doc: Documento, s: Estado) => ({
    doc,
    selecao: s.selecao.filter((id) => doc.objetos.some((o) => o.id === id && layerEditavel(doc, o.layerId))),
    layerAtivo: doc.layers.some((l) => l.id === s.layerAtivo) ? s.layerAtivo : doc.layers[0].id,
  })
  const editaveis = () => {
    const { doc, selecao } = get()
    return new Set(doc.objetos.filter((o) => selecao.includes(o.id) && layerEditavel(doc, o.layerId)).map((o) => o.id))
  }
  /** Junta as etiquetas presas aos objetos: seguem-nos e desaparecem com eles, mesmo noutro layer. */
  const comEtiquetas = (ids: Set<string>) =>
    new Set([...ids, ...get().doc.objetos.filter((o) => o.tipo === 'etiqueta' && ids.has(o.objetoId)).map((o) => o.id)])
  const inicial = P.projetoDe({ ...modelos[0].criar({}, t), projeto: t.documento.exemplo })
  const primeiro = inicial.detalhes[0].id
  return {
    projeto: inicial, ativo: primeiro, doc: P.documentoDe(inicial, primeiro), guardado: inicial, ficheiro: null, recuperado: false, abertura: 0, copiaFalhou: false, passado: [], futuro: [], selecao: [], ferramenta: 'selecionar',
    layerAtivo: 'construcao', grelha: 10, ajuste: true, aviso: null, confirmacao: null, verPonte: 'ponte', realce: null, revisao: false, pontoComentario: null, comentario: null,

    escolherFerramenta: (ferramenta) => set({ ferramenta, aviso: null, ...(ferramenta === 'selecionar' ? {} : { selecao: [] }) }),
    selecionar: (ids) => set((s) => ({
      selecao: ids.filter((id) => s.doc.objetos.some((o) => o.id === id && layerEditavel(s.doc, o.layerId))),
    })),
    acrescentar: (o) => {
      if (!layerEditavel(get().doc, o.layerId)) { set({ aviso: t.avisos.layerIndisponivel }); return false }
      alterar((d) => ({ ...d, objetos: [...d.objetos, o] }))
      set({ selecao: [o.id], aviso: null })
      return true
    },
    alterarObjeto: (id, f) => {
      const o = get().doc.objetos.find((x) => x.id === id)
      if (!o || !layerEditavel(get().doc, o.layerId)) return
      alterar((d) => ({ ...d, objetos: d.objetos.map((x) => (x.id === id ? f(x) : x)) }))
    },
    mudarEspessura: (id, camada, espessura) => {
      const { doc } = get(), o = doc.objetos.find((x) => x.id === id)
      if (o?.tipo !== 'elemento' || !layerEditavel(doc, o.layerId) || o.camadas[camada].espessura === espessura) return
      const m = mudarEspessura(doc, id, camada, espessura, t), a = t.selecao.modelo
      if (m?.tipo === 'modelo') {
        const { feito } = m, resto = [...(feito.mexidas ? [a.mexidas] : []), ...(feito.acrescentados ? [a.acrescentados] : [])]
        if (feito.bloqueado) { set({ aviso: a.bloqueado }); return }
        get().alterarDesenho(feito.doc)
        const aviso = [`${t.modelos.parametros[m.parametro]}: ${a.acompanhou}`, ...resto].join(' ')
        set({ aviso, confirmacao: resto.length ? null : aviso })
        return
      }
      // Na horizontal a face de cima fica fixa
      get().alterarObjeto(id, (x) => (x.tipo === 'elemento' ? { ...x, camadas: x.camadas.map((c, i) => (i === camada ? { ...c, espessura } : c)), y: x.direcao === 'horizontal' ? x.y + o.camadas[camada].espessura - espessura : x.y } : x))
      set({ aviso: m ? `${m.tipo === 'limites' ? `${a.limites} ${formatarMm(m.min)} ${a.e} ${formatarMm(m.max)} mm. ` : ''}${a.soPeca}` : null })
    },
    corrigirPonte: (valor) => {
      const { doc } = get(), parametro = lerAtual(doc, t) && modelos.find((m) => m.id === doc.modelo?.id && m.ponte)?.parametros[0].id
      const r = parametro && remodelar(doc, { [parametro]: valor }, {}, t), a = t.selecao.modelo
      if (!r) return
      if (r.bloqueado) { set({ aviso: a.bloqueado }); return }
      get().alterarDesenho(r.doc)
      set({ aviso: [...(r.mexidas ? [a.mexidas] : []), ...(r.acrescentados ? [a.acrescentados] : [])].join(' ') || null })
    },
    trocarSituacao: (escolha) => {
      const s = get(), r = trocarSituacao(s.doc, escolha, t), a = t.catalogo
      if (!r) return
      if (r.bloqueado) { set({ aviso: t.selecao.modelo.bloqueado }); return }
      get().alterarDesenho(r.doc)
      set({ aviso: [...(r.mexido ? [a.refeito] : []), ...(s.projeto.detalhes.find((d) => d.id === s.ativo)?.psi?.valor === undefined ? [] : [a.psiAnterior])].join(' ') || null })
    },
    mostrarPonte: (verPonte) => set({ verPonte }),
    alterarDesenho: (doc) => { alterar(() => doc); set((s) => acertar(s.doc, s)) },
    moverSelecao: (dx, dy) => {
      const ids = comEtiquetas(editaveis())
      if (!ids.size || (dx === 0 && dy === 0)) return
      const anda = (p: Ponto): Ponto => ({ x: p.x + dx, y: p.y + dy })
      alterar((d) => {
        // Se vai o desenho todo, a linha de cálculo e os comentários vão com ele
        const todas = d.objetos.every((o) => ids.has(o.id) || !pecasDe(o).length)
        return { ...d, objetos: d.objetos.map((o) => (ids.has(o.id) ? mover(o, dx, dy) : o)), ...(todas && d.linhas ? { linhas: d.linhas.map((l) => ({ ...l, a: anda(l.a), b: anda(l.b) })) } : {}), ...(todas && d.comentarios ? { comentarios: d.comentarios.map((c) => ({ ...c, ponto: anda(c.ponto) })) } : {}) }
      })
    },
    apagarSelecao: () => {
      const ids = comEtiquetas(editaveis())
      if (!ids.size) return
      alterar((d) => ({ ...d, objetos: d.objetos.filter((o) => !ids.has(o.id)) }))
      set({ selecao: [] })
    },
    ordenarSelecao: (para) => {
      const ids = editaveis()
      if (!ids.size) return
      alterar((d) => {
        const sim = d.objetos.filter((o) => ids.has(o.id)), nao = d.objetos.filter((o) => !ids.has(o.id))
        return { ...d, objetos: para === 'frente' ? [...nao, ...sim] : [...sim, ...nao] }
      })
    },
    porFundo: (fundo) => {
      alterar(({ fundo: antes, ...d }) => (fundo ? { ...d, fundo } : antes ? d : get().doc))
      // Quem importa quer ver o que veio: volta a enquadrar
      set((s) => ({ ferramenta: 'selecionar', aviso: null, ...(fundo ? { abertura: s.abertura + 1 } : {}) }))
    },
    alterarFundo: (m) => alterar((d) => (d.fundo ? { ...d, fundo: { ...d.fundo, ...m } } : d)),
    mostrarRevisao: (revisao) => set((s) => ({ revisao, pontoComentario: null, comentario: null, ...(s.ferramenta === 'comentario' ? { ferramenta: 'selecionar' as const } : {}) })),
    comentar: (texto) => {
      const { pontoComentario: p, doc } = get()
      if (!p || !texto.trim()) return
      const c = novoComentario(doc.comentarios ?? [], p, texto, new Date())
      alterar((d) => ({ ...d, comentarios: [...(d.comentarios ?? []), c] }))
      set({ pontoComentario: null, comentario: c.letra })
    },
    resolverComentario: (id) => alterar((d) => ({ ...d, comentarios: d.comentarios?.map((c) => (c.id === id ? { ...c, resolvido: !c.resolvido } : c)) })),
    apagarComentario: (id) => alterar((d) => ({ ...d, comentarios: d.comentarios?.filter((c) => c.id !== id) })),
    guardarVersao: (nota) => alterarProjeto((p) => comVersao(p, get().ativo, nota, new Date())),
    reporVersao: (numero) => {
      const antes = get().projeto
      alterarProjeto((p) => reporVersao(p, get().ativo, numero, `${t.revisao.antesDeRepor} ${numero}`, new Date()))
      if (get().projeto !== antes) set((s) => ({ abertura: s.abertura + 1, selecao: [], ferramenta: 'selecionar' }))
    },
    porQr: (qr) => alterarProjeto((p) => ({ ...p, detalhes: p.detalhes.map((d) => (d.id === get().ativo ? { ...d, qr } : d)) })),
    definirEscala: (escala) => alterar((d) => (d.escala === escala ? d : { ...d, escala })),
    definirNome: (nome) => alterar((d) => (!nome.trim() || d.nome === nome.trim() ? d : { ...d, nome: nome.trim() })),
    definirProjeto: (projeto) => alterar((d) => (d.projeto === projeto.trim() ? d : { ...d, projeto: projeto.trim() })),
    carregar: (projeto, ficheiro) => set((s) => ({ ...vista(projeto, projeto.detalhes[0].id, s), ficheiro, guardado: ficheiro ? projeto : null, recuperado: !ficheiro, passado: [], futuro: [] })),
    novoProjeto: () => {
      const projeto = P.projetoVazio(t.documento.semNome)
      set((s) => ({ ...vista(projeto, projeto.detalhes[0].id, s), ficheiro: null, guardado: projeto, recuperado: false, passado: [], futuro: [] }))
    },
    marcarGuardado: (guardado, ficheiro) => set({ guardado, ficheiro, recuperado: false, aviso: null }),
    abrirDetalhe: (id) => set((s) => (id === s.ativo || !s.projeto.detalhes.some((d) => d.id === id) ? s : vista(s.projeto, id, s))),
    novoDetalhe: (doc = documentoVazio(t.documento.semNome)) => set((s) => {
      const { projeto, id } = P.acrescentar(s.projeto, doc)
      return { ...passo(s, id), ...vista(projeto, id, s) }
    }),
    criarVariante: (id) => alterarProjeto((p) => P.comVariante(p, id)),
    apagarDetalhe: (id) => alterarProjeto((p) => P.semDetalhe(p, id)),
    definirNota: (id, nota) => alterarProjeto((p) => (p.detalhes.some((d) => d.id === id && d.nota !== nota.trim()) ? { ...p, detalhes: p.detalhes.map((d) => (d.id === id ? { ...d, nota: nota.trim() } : d)) } : p)),
    definirJanela: (id, janela) => alterarProjeto((p) => ({ ...p, detalhes: p.detalhes.map((d) => {
      if (d.id !== id) return d
      const { janela: _, ...resto } = d
      return janela ? { ...resto, janela: Object.fromEntries(Object.entries(janela).filter(([, v]) => v !== undefined)) as unknown as EscolhaJanela } : resto
    }) })),
    definirPsi: (id, psi) => alterarProjeto((p) => ({ ...p, detalhes: p.detalhes.map((d) => (d.id === id ? { ...d, psi: Object.fromEntries(Object.entries(psi).filter(([, v]) => v !== undefined)) } : d)) })),
    definirLinha: (detalhe, linha) => alterarProjeto((p) => ({ ...p, detalhes: p.detalhes.map((d) => {
      if (d.id !== detalhe) return d
      const ls = d.linhas ?? []
      return { ...d, linhas: ls.some((l) => l.id === linha.id) ? ls.map((l) => (l.id === linha.id ? linha : l)) : [...ls, linha] }
    }) })),
    apagarLinha: (detalhe, linha) => alterarProjeto((p) => ({ ...p, detalhes: p.detalhes.map((d) => (d.id === detalhe ? { ...d, linhas: (d.linhas ?? []).filter((l) => l.id !== linha) } : d)) })),
    trocarMaterial: (detalhe, de, para) => alterarProjeto((p) => {
      if (de === para || !p.detalhes.some((d) => d.id === detalhe)) return p
      const doc = P.documentoDe(p, detalhe), troca = <T extends { materialId?: string }>(x: T): T => (x.materialId === de ? { ...x, materialId: para } : x)
      const objetos = doc.objetos.map((o): Objeto => (o.tipo === 'elemento' ? { ...o, camadas: o.camadas.map(troca) } : 'materialId' in o ? troca(o) : o))
      const arteDeMaterial = doc.arteDeMaterial[de] ? { ...doc.arteDeMaterial, [para]: doc.arteDeMaterial[de] } : doc.arteDeMaterial
      return P.comDocumento(p, detalhe, comMateriaisUsados({ ...doc, objetos, arteDeMaterial }, useBiblioteca.getState().materiais))
    }),
    definirGrelha: (grelha) => set({ grelha }),
    alternarAjuste: () => set((s) => ({ ajuste: !s.ajuste })),

    ativarLayer: (layerAtivo) => set({ layerAtivo, aviso: null }),
    novoLayer: () => {
      const id = novoId()
      alterar((d) => ({ ...d, layers: [...d.layers, { id, nome: `${t.layers.nomeNovo} ${d.layers.length + 1}`, cor: CORES[d.layers.length % CORES.length], visivel: true, bloqueado: false }] }))
      set({ layerAtivo: id })
    },
    alterarLayer: (id, m) => {
      alterar((d) => ({ ...d, layers: d.layers.map((l) => (l.id === id ? { ...l, ...m } : l)) }))
      set((s) => acertar(s.doc, s))
    },
    apagarLayer: (id) => {
      const { doc } = get()
      if (doc.layers.length < 2 || doc.objetos.some((o) => o.layerId === id)) { set({ aviso: t.avisos.layerComObjetos }); return }
      alterar((d) => ({ ...d, layers: d.layers.filter((l) => l.id !== id) }))
      set((s) => acertar(s.doc, s))
    },
    realcar: (realce) => set({ realce }),
    aplicarMaterial: (materialId) => {
      const ids = editaveis()
      const alvos = get().doc.objetos.filter((o) => ids.has(o.id) && (temArea(o) || o.tipo === 'elemento'))
      if (!alvos.length) { set({ aviso: t.avisos.semArea }); return }
      const sim = new Set(alvos.map((o) => o.id))
      const todos = [...get().doc.materiais, ...useBiblioteca.getState().materiais]
      alterar((d) => ({ ...d, objetos: d.objetos.map((o) => {
        if (!sim.has(o.id)) return o
        if (o.tipo !== 'elemento') return { ...o, materialId } as Objeto
        const camada = { id: novoId(), materialId, espessura: material(materialId, todos).espessuras?.[0] ?? 15 }
        // Na horizontal a face de cima fica fixa
        return { ...o, camadas: [...o.camadas, camada], y: o.direcao === 'horizontal' ? o.y - camada.espessura : o.y }
      }) }))
      set({ aviso: null })
    },
    atualizarMaterial: (m) => alterar((d) => (d.materiais.some((x) => x.id === m.id && !mesmaFicha(x, m)) ? { ...d, materiais: d.materiais.map((x) => (x.id === m.id ? m : x)) } : d)),
    mudarArte: (materialId, arteId) => alterar((d) => ({ ...d, arteDeMaterial: { ...d.arteDeMaterial, [materialId]: arteId } })),
    novaArte: () => alterar((d) => ({ ...d, artes: [...d.artes, { id: novoId(), nome: t.artes.nomeNova }] })),
    renomearArte: (id, nome) => alterar((d) => ({ ...d, artes: d.artes.map((a) => (a.id === id ? { ...a, nome } : a)) })),
    moverArte: (id, passo) => alterar((d) => {
      const i = d.artes.findIndex((a) => a.id === id), j = i + passo
      if (i < 0 || j < 0 || j >= d.artes.length) return d
      const artes = [...d.artes];[artes[i], artes[j]] = [artes[j], artes[i]]
      return { ...d, artes }
    }),
    apagarArte: (id) => alterar((d) => ({ ...d, artes: d.artes.filter((a) => a.id !== id) })),

    anular: () => set((s) => {
      const p = s.passado[s.passado.length - 1]
      return p ? { ...repor(p, p.antes, s), passado: s.passado.slice(0, -1), futuro: [{ ...p, projeto: s.projeto }, ...s.futuro] } : s
    }),
    refazer: () => set((s) => {
      const p = s.futuro[0]
      return p ? { ...repor(p, p.depois, s), futuro: s.futuro.slice(1), passado: [...s.passado, { ...p, projeto: s.projeto }] } : s
    }),
    limparAviso: () => set({ aviso: null }),
  }
})
export const useEditor = criarEstado()
