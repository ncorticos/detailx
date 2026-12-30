import { describe, expect, it } from 'vitest'
import { t } from '../../textos'
import { ambitoDe } from '../ponteTermica'
import { calcularPsi } from '../psi'
import { criarSituacao, ligacoes, todasEscolhas } from '.'

// Todas as combinações de cada tipo, com um só isolamento: a espessura não muda o que há no desenho
describe('ψ das situações do catálogo', () => {
  it.each(ligacoes.map((l) => [l.id, l] as const))('%s: há sempre ψ, e é plausível', (_, l) => {
    const vistas = new Set<string>()
    for (const e of todasEscolhas(l)) {
      const k = JSON.stringify({ ...e, isolamento: '' }); if (vistas.has(k)) continue; vistas.add(k)
      const d = criarSituacao(l, e, t), r = calcularPsi(d, ambitoDe(d, t)!, 16)
      if (!r.ok) throw new Error(`${k} ${r.faltam}`)
      expect(r.valor.psi, k).toBeGreaterThan(-0.25); expect(r.valor.psi, k).toBeLessThan(2.2); expect(r.valor.elementos.length, k).toBeGreaterThan(0); expect(r.valor.fria.T, k).toBeGreaterThan(4)
    }
  }, 60000)
})
