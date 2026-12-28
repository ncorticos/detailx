import { describe, expect, it } from 'vitest'
import { criarEstado } from '../../estado/editor'
import { t } from '../../textos'
import { medirCota } from '../cotas'
import type { Documento, Elemento } from '../tipos'
import { modelos } from './index'
import { mudarEspessura, remodelar } from './remodelar'

const semIds = (d: Documento) => JSON.stringify(d.objetos, (_, v) => (typeof v === 'number' ? Math.round(v * 1e3) / 1e3 + 0 : v)).replace(/"(id|objetoId)":"[^"]*"/g, '')
const elementos = (d: Documento) => d.objetos.filter((o): o is Elemento => o.tipo === 'elemento')
const nova = (id = 'parede') => { const e = criarEstado(); e.getState().novoDetalhe(modelos.find((m) => m.id === id)!.criar({}, t)); return e }

describe('mudar uma espessura no painel', () => {
  it.each(modelos.filter((m) => !m.ponte).map((m) => [m.id, m] as const))('%s: cada camada que segue uma medida dá o mesmo que criar o modelo com ela', (_, m) => {
    const d = m.criar({}, t); let seguiram = 0
    for (const e of elementos(d)) e.camadas.forEach((c, i) => {
      for (const passo of [-5, 5]) {
        const r = mudarEspessura(d, e.id, i, c.espessura + passo, t)!
        if (r.tipo !== 'modelo') continue
        seguiram++
        const p = r.parametro
        expect(semIds(r.feito.doc)).toBe(semIds(m.criar({ ...d.modelo!.medidas, [p]: d.modelo!.medidas[p]! + passo }, t)))
        expect((r.feito.doc.objetos.find((o) => o.id === e.id) as Elemento).camadas[i].espessura).toBe(c.espessura + passo)
      }
    })
    expect(seguiram).toBeGreaterThan(0)
  })
  it('na parede, cotas e parede de baixo acompanham, num só passo', () => {
    const e = nova(), s = () => e.getState(), id = elementos(s().doc).find((x) => x.nome === 'Parede exterior')!.id, n = s().passado.length
    s().selecionar([id]); s().mudarEspessura(id, 1, 120)
    expect(elementos(s().doc).filter((x) => x.direcao === 'vertical').map((x) => x.camadas[1].espessura)).toEqual([120, 120, 120])
    expect(s().doc.objetos.flatMap((o) => (o.tipo === 'cota' ? [medirCota(o)] : []))).toContain(120)
    expect(s().selecao).toEqual([id]); expect(s().aviso).toContain('detalhe todo'); expect(s().confirmacao).toBe(s().aviso); expect(s().passado).toHaveLength(n + 1)
    s().anular(); expect(elementos(s().doc)[0].camadas[1].espessura).toBe(80)
  })
  it('fora dos limites, numa camada fixa ou já mexida, muda só a peça e avisa', () => {
    const e = nova(), s = () => e.getState(), id = elementos(s().doc)[0].id
    s().mudarEspessura(id, 1, 300); expect(elementos(s().doc).map((x) => x.camadas[1]?.espessura).filter((x) => x === 300)).toHaveLength(1); expect(s().aviso).toContain('de 60 a 160 mm'); expect(s().aviso).toContain('Só mudou esta peça')
    s().mudarEspessura(id, 1, 100); expect(s().aviso).toBe(t.selecao.modelo.soPeca); expect(s().confirmacao).toBeNull()
    s().mudarEspessura(id, 3, 20); expect(s().aviso).toBe(t.selecao.modelo.soPeca)
  })
  it('com um layer bloqueado não muda nada; sem modelo não avisa', () => {
    const e = nova(), s = () => e.getState(), id = elementos(s().doc)[0].id
    s().alterarLayer('cotas', { bloqueado: true }); const antes = s().doc; s().mudarEspessura(id, 1, 120); expect(s().doc).toBe(antes); expect(s().aviso).toBe(t.selecao.modelo.bloqueado)
    const { modelo: _, ...sem } = modelos[0].criar({}, t); s().novoDetalhe(sem); const laje = elementos(s().doc).find((x) => x.nome === 'Laje')!
    s().mudarEspessura(laje.id, 0, 250); const depois = elementos(s().doc).find((x) => x.nome === 'Laje')!; expect(depois.y).toBe(-250); expect(s().aviso).toBeNull()
  })
  it('conta com o desenho arrastado', () => {
    const d = modelos[0].criar({}, t), mexido = { ...d, objetos: d.objetos.map((o) => (o.tipo === 'elemento' ? { ...o, x: o.x + 500 } : o)) }, r = mudarEspessura(mexido, elementos(d)[0].id, 1, 100, t)!
    expect(r.tipo).toBe('modelo'); expect(remodelar(mexido, { isolamento: 100 }, {}, t)!.doc.objetos).toEqual(r.tipo === 'modelo' && r.feito.doc.objetos)
  })
})
