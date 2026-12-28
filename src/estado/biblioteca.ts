// Biblioteca pessoal, guardada neste browser e partilhada entre separadores.
import { create } from 'zustand'
import { escreverBiblioteca, juntar, lerBiblioteca } from '../modelo/biblioteca'
import type { Material } from '../modelo/materiais'
import { t } from '../textos'

const CHAVE = 'detalhes-construtivos:biblioteca'
const CHAVE_ILEGIVEL = `${CHAVE}-ilegivel`

export interface EstadoBiblioteca {
  materiais: Material[]
  mensagem: { texto: string; erro: boolean } | null
  /** Acrescenta ou substitui, pelo id. */
  guardar(m: Material): void
  apagar(id: string): void
  juntar(novos: Material[]): number
  avisar(texto: string | null, erro?: boolean): void
}

/** O que está no browser; null se não houver nada ou não se conseguir ler. */
function ler(): Material[] | null {
  let bruto: string | null
  try { bruto = localStorage.getItem(CHAVE) } catch { return null }
  if (bruto === null) return null
  const l = lerBiblioteca(bruto)
  if ('materiais' in l) return l.materiais
  // Põe de lado em vez de escrever por cima
  try { localStorage.setItem(CHAVE_ILEGIVEL, bruto); localStorage.removeItem(CHAVE) } catch { /* fica como está */ }
  useBiblioteca.setState({ mensagem: { texto: t.biblioteca.ilegivel, erro: true } })
  return null
}

export const useBiblioteca = create<EstadoBiblioteca>()((set, get) => {
  /** Parte sempre do que está no browser, para não perder o que outro separador guardou. */
  let porGravar = false
  const mudar = (f: (m: Material[]) => Material[]) => {
    const materiais = f((porGravar ? null : ler()) ?? get().materiais)
    let mensagem: EstadoBiblioteca['mensagem'] = null
    try { localStorage.setItem(CHAVE, escreverBiblioteca(materiais)); porGravar = false } catch { porGravar = true; mensagem = { texto: t.biblioteca.naoGuardou, erro: true } }
    set({ materiais, mensagem })
  }
  return {
    materiais: [], mensagem: null,
    guardar: (m) => mudar((l) => (l.some((x) => x.id === m.id) ? l.map((x) => (x.id === m.id ? m : x)) : [m, ...l])),
    apagar: (id) => mudar((l) => l.filter((x) => x.id !== id)),
    juntar: (novos) => { let n = 0; mudar((l) => { const r = juntar(l, novos, t.biblioteca.sufixo); n = r.acrescentados; return r.materiais }); return n },
    avisar: (texto, erro = false) => set({ mensagem: texto ? { texto, erro } : null }),
  }
})

export function ligarBiblioteca() {
  useBiblioteca.setState({ materiais: ler() ?? [] })
  window.addEventListener('storage', (e) => { if (e.key === CHAVE || e.key === null) useBiblioteca.setState({ materiais: ler() ?? [] }) })
}
