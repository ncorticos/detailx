import { describe, expect, it } from 'vitest'
import { t } from '../../textos'
import { comporFolha } from '../folha'
import { construirLegenda } from '../legenda'
import { colisoes } from '../modelos/colisoes'
import { pecaEm, pecasDe } from '../pecas'
import { escreverProjeto, lerProjeto } from '../ficheiro'
import { projetoDe } from '../projeto'
import { acertar, ajustesDe, criarSituacao, ligacaoDe, ligacoes, desenhosDe, type Escolha } from '.'

const area = (p: { x: number; y: number }[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a.x * b.y - b.x * a.y }, 0)) / 2
/** Ajustes extremos e correntes, sobre cada construção do catálogo. */
const AJUSTES: Escolha[] = [{ isolamento: '100', alvenaria: 'bloco-betao', espessura: '220' }, { isolamento: '160', isolante: 'la-mineral', espessura: '300' }, { isolamento: '120', alvenaria: 'betao-armado', espessura: '250', isolante: 'xps' }, { isolamento: '45', alvenaria: 'pedra', espessura: '150', isolante: 'pir' }, { isolamento: '80', alvenaria: 'bloco-termoacustico' }, { alvenaria: 'tijolo-termico', espessura: '140' }]

describe.each(ligacoes.map((l) => [l.id, l] as const))('ajustes em %s', (_, l) => {
  const todos = desenhosDe(l).flatMap(({ escolha }) => AJUSTES.map((a) => ({ ...escolha, ...a, ...(l.eixos(escolha).some(([k]) => k === 'alvenaria') ? { alvenaria: escolha.alvenaria } : {}) }))).map((e) => acertar(l, e)).filter((e) => ajustesDe(l, e).length).map((e) => ({ e, n: JSON.stringify(e), d: criarSituacao(l, e, t) }))
  it('não sobrepõe peças nem textos, e numera todos os materiais', () => {
    const r: string[] = []
    for (const { e, n, d } of todos) {
      const p = d.objetos.flatMap(pecasDe)
      for (const q of p) if (area(q.poligono) < 1) r.push(`${n} vazia ${q.materialId}`)
      p.forEach((a, i) => p.slice(i + 1).forEach((b) => { if (!a.ret || !b.ret) return; const x = Math.min(a.ret.x + a.ret.l, b.ret.x + b.ret.l) - Math.max(a.ret.x, b.ret.x), y = Math.min(a.ret.y + a.ret.a, b.ret.y + b.ret.a) - Math.max(a.ret.y, b.ret.y); if (x > 0.01 && y > 0.01) r.push(`${n} ${a.materialId} / ${b.materialId}`) }))
      const f = comporFolha(d, t, new Date()); if (!f.legendaCabe || (!f.desenhoCabe && Number(e.espessura) < 300)) r.push(`${n} folha`)
      const apontados = [...new Set(d.objetos.flatMap((o) => (o.tipo === 'etiqueta' ? [pecaEm(d.objetos, o.a)?.materialId] : [])))].sort(), usados = construirLegenda(d).flatMap((g) => g.itens.map((i) => i.material.id)).sort()
      if (String(apontados) !== String(usados)) r.push(`${n} etiquetas ${apontados} / ${usados}`)
      r.push(...colisoes(d).map((c) => `${n} ${c}`))
    }
    expect([r.length, r.slice(0, 12)]).toEqual([0, []])
  })
})
it('os ajustes guardam-se, abrem iguais e saem quando deixam de servir', () => {
  const l = ligacaoDe('soleira')!, e = acertar(l, { alvenaria: 'bloco-betao', espessura: '220', isolamento: '100', isolante: 'eps' }), projeto = projetoDe(criarSituacao(l, e, t))
  expect(e).toEqual({ parede: 'exterior', alvenaria: 'bloco-betao', espessura: '220', isolamento: '100', isolante: 'eps' }); expect(lerProjeto(escreverProjeto(projeto))).toEqual({ projeto })
  expect(acertar(l, { ...e, parede: 'betao' })).toEqual({ parede: 'betao' }); expect(acertar(l, { alvenaria: 'tijolo', espessura: '150', isolante: 'cortica' })).toEqual(acertar(l, {}))
})
