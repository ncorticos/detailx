import { describe, expect, it } from 'vitest'
import { lerFrase } from './situacoes'
import { t } from '../../textos'
import { modelos } from '../modelos'
import { propor, responder, type Interpretacao } from './interpretacao'
import { escreverPedido, lerResposta } from './pedidoIA'
import { lerDescricao, medidasDe } from './regras'
import regras from '../../../docs/regras-da-app.md?raw'

const ler = (f: string): Interpretacao => { const r = lerDescricao(f); if (!('interpretacao' in r)) throw new Error(`${f}: ${JSON.stringify(r)}`); return r.interpretacao }
const resumo = (i: Interpretacao) => ({ modelo: i.modelo.valor, ...Object.fromEntries(Object.entries({ ...i.medidas }).map(([k, v]) => [k, v.valor])), ...Object.fromEntries(Object.entries(i.materiais).map(([k, v]) => [`m:${k}`, v.valor])) })

describe('regras', () => {
  it.each<[string, Record<string, unknown>]>([
    ['Parede exterior com 8 cm de cortiça e tijolo de 22', { modelo: 'parede', isolamento: 80, alvenaria: 220, 'm:isolamento': 'cortica', 'm:alvenaria': 'tijolo' }],
    ['Fachada com capoto de EPS de 10 cm, tijolo de 15 e reboco por dentro', { modelo: 'parede', isolamento: 100, alvenaria: 150, 'm:isolamento': 'eps', 'm:alvenaria': 'tijolo' }],
    ['encontro da laje de 25 cm com a parede, isolamento em lã mineral de 6 cm', { modelo: 'parede', laje: 250, isolamento: 60, 'm:isolamento': 'la-mineral' }],
    ['parede de betão de 20 com laje de betão de 25 cm e isolamento de cortiça', { modelo: 'parede', alvenaria: 200, laje: 250, 'm:alvenaria': 'betao-armado', 'm:isolamento': 'cortica' }],
    ['parede em bloco térmico com 120 mm de XPS e betonilha de 6', { modelo: 'parede', isolamento: 120, betonilha: 60, 'm:alvenaria': 'bloco-betao', 'm:isolamento': 'xps' }],
    ['Cobertura plana invertida com 14 cm de XPS, brita por cima e platibanda de 30 cm', { modelo: 'cobertura', isolamentoCobertura: 140, platibanda: 300 }],
    ['terraço com isolamento de 0,12 m em roofmate', { modelo: 'cobertura', isolamentoCobertura: 120 }],
    ['platibanda com isolamento da parede em cortiça de 100 mm', { modelo: 'cobertura', isolamento: 100, 'm:isolamento': 'cortica' }],
    ['peitoril em pedra com 5 cm de balanço e parede em tijolo de 24', { modelo: 'caixilho', balanco: 50, alvenaria: 240, 'm:alvenaria': 'tijolo' }],
    ['Sapata de 70 x 35 cm e pavimento térreo isolado com 10 cm de XPS', { modelo: 'fundacao', sapataLargura: 700, sapataAltura: 350, isolamentoPavimento: 100 }],
    ['sapata com 60 cm de largura e 30 de altura', { modelo: 'fundacao', sapataLargura: 600, sapataAltura: 300 }],
    ['duche com betonilha de 6 cm e parede em tijolo de 11', { modelo: 'banho', betonilha: 60, alvenaria: 110, 'm:alvenaria': 'tijolo' }],
    ['PAREDE COM OITO CENTÍMETROS DE CORTIÇA', { modelo: 'parede', isolamento: 80, 'm:isolamento': 'cortica' }],
    ['parede com vinte e dois cm de tijolo', { modelo: 'parede', alvenaria: 220, 'm:alvenaria': 'tijolo' }],
    ['parede exterior, pavimento em ladrilho', { modelo: 'parede', 'm:pavimento': 'ceramico' }],
    ['parede exterior com 13 cm de cortiça', { modelo: 'parede', isolamento: 130, 'm:isolamento': 'cortica' }],
    ['parede exterior, tijolo 15 laje 22', { modelo: 'parede', alvenaria: 150, laje: 220, 'm:alvenaria': 'tijolo' }],
    ['parede exterior, 15 cm tijolo 22 cm laje', { modelo: 'parede', alvenaria: 150, laje: 220, 'm:alvenaria': 'tijolo' }],
    ['parede com bloco de leca de 20 e rockwool de 8', { modelo: 'parede', alvenaria: 200, isolamento: 80, 'm:alvenaria': 'bloco-leve', 'm:isolamento': 'la-mineral' }],
    ['parede exterior com EPS 100 de 6 cm', { modelo: 'parede', isolamento: 60, 'm:isolamento': 'eps' }],
    ['cobertura plana, 13 cm de isolamento na cobertura, 7 cm na parede e um balanço de 6 cm da pedra', { modelo: 'cobertura', isolamentoCobertura: 130, isolamento: 70, balanco: 60 }],
    ['cobertura invertida com XPS na cobertura com 12 cm e PIR com 10 cm por fora da parede', { modelo: 'cobertura', isolamentoCobertura: 120, isolamento: 100, 'm:isolamento': 'pir' }],
    ['fundação, o isolamento da parede em XPS, o do chão com 9 centímetros e o da parede com 11', { modelo: 'fundacao', isolamentoPavimento: 90, isolamento: 110, 'm:isolamento': 'xps' }],
    ['sapata de 740x360mm e o pavimento com 10 cm de isolamento', { modelo: 'fundacao', sapataLargura: 740, sapataAltura: 360, isolamentoPavimento: 100 }],
    ['chuveiro sem degrau, betoniha de 6', { modelo: 'banho', betonilha: 60 }],
  ])('%s', (frase, esperado) => { const i = ler(frase); expect(resumo(i)).toEqual(esperado); expect(propor(i, t).faltas).toEqual([]) })

  it('frases correntes leem-se sem nada por entrar', () => { for (const f of ['Fachada com capoto de EPS de 10 cm, tijolo de 15 e reboco por dentro', 'Cobertura plana invertida com 14 cm de XPS, brita por cima e platibanda de 30 cm', 'Sapata de 70 x 35 cm e pavimento térreo isolado com 10 cm de XPS', 'Parede com 8 de isolamento e tijolo de 22']) { const i = ler(f); expect([f, propor(i, t).faltas, i.semUso]).toEqual([f, [], []]) } })

  it.each<[string, string, string]>([
    ['parede com 40 cm de cortiça', '40 cm de cortiça', 'limites'], ['parede de 30 cm com cortiça', 'parede de 30 cm', 'parede'], ['cobertura com 15 cm de brita e XPS', '15 cm de brita', 'fixo'],
    ['cobertura com rufo de zinco', 'zinco', 'material'], ['parede com cortiça sem reboco', 'sem reboco', 'sem'],
    ['parede com tijolo de 15 e tijolo de 11', 'tijolo de 11', 'repetido'], ['cobertura com isolamento da cobertura em cortiça', 'isolamento da cobertura em cortiça', 'material'],
  ])('diz o que não entrou: %s', (frase, trecho, motivo) => { const f = propor(ler(frase), t).faltas; expect(f).toContainEqual(expect.objectContaining({ trecho, motivo })) })
  it('nenhum número da frase se perde', () => {
    for (const f of ['parede 12 34 56', 'cobertura com 3 cm, 7 mm e 900', 'duche 2 pisos, tijolo de 11, 45 cm', 'peitoril a 90 cm do chão', 'parede com 8 de isolamento e 5 cm de betão leve']) {
      const i = ler(f), p = propor(i, t), n = p.faltas.length + i.perguntas.filter((x) => x.tipo === 'qualIsolamento').length + Object.keys(i.medidas).length
      expect([f, n >= medidasDe(f).length]).toEqual([f, true])
    }
  })
  it('mostra as palavras que não conhece', () => { expect(ler('parede com 8 cm de aerogel e tijolo de 22').semUso).toEqual(['aerogel']); expect(propor(ler('laje de CLT e parede de tijolo'), t).faltas).toContainEqual({ trecho: 'CLT', motivo: 'material' }) })
  it('assume o material do isolamento, e pergunta-o', () => {
    const i = ler('Parede com 8 de isolamento e tijolo de 22'); expect(i.medidas.isolamento).toMatchObject({ valor: 80, origem: { lido: 'cm' } }); expect(i.perguntas).toHaveLength(1); expect(propor(i, t).linhas).toContainEqual({ tipo: 'material', id: 'isolamento', valor: 'cortica', origem: { tipo: 'partida' } })
    const r = responder(i, i.perguntas[0], 1); expect(r.materiais.isolamento?.valor).toBe('eps')
  })
  it('pergunta de que isolamento se trata na fundação', () => {
    const i = ler('sapata e isolamento de 10 cm'), q = i.perguntas[0]; expect(q).toMatchObject({ tipo: 'qualIsolamento' }); expect(propor(i, t).linhas).toContainEqual({ tipo: 'medida', id: 'isolamentoPavimento', valor: 100, origem: { tipo: 'assumida' } })
    const a = responder(i, q, 1), b = responder(a, q, 0); expect(a.medidas).toMatchObject({ isolamentoPavimento: { valor: 100 } }); expect(b.medidas.isolamentoPavimento).toBeUndefined()
  })
  it('reconhece as pontes térmicas e a correção pedida', () => {
    for (const [frase, modelo, medidas] of [
      ['Varanda em consola com corte térmico', 'varanda', { corteTermico: 80 }], ['varanda sem corte térmico', 'varanda', { corteTermico: 0 }], ['varanda com corte térmico de 6 cm', 'varanda', { corteTermico: 60 }],
      ['viga com 3 cm de XPS à frente do betão', 'viga', { isolamentoBetao: 30 }], ['cunhal com pilar de betão', 'pilar', {}], ['caixa de estore', 'estore', {}], ['laje sobre garagem', 'pavimento', {}],
    ] as const) {
      const i = ler(frase); expect(i.modelo.valor, frase).toBe(modelo); expect(Object.fromEntries(Object.entries(i.medidas).map(([k, v]) => [k, v.valor])), frase).toEqual(medidas); expect(propor(i, t).faltas, frase).toEqual([]); expect(i.semUso, frase).toEqual([])
    }
    expect(lerDescricao('cobertura plana com platibanda em betão')).toEqual({ qual: ['cobertura', 'platibanda'] })
  })
  it('recusa o que não sabe desenhar e pergunta quando há dúvida', () => {
    expect(lerDescricao('Escada em consola')).toEqual({ qual: ['escadaArranque', 'escadaChegada'] }); expect(lerDescricao('porta para a escada')).toHaveProperty('fora'); expect(lerDescricao('guarda da rampa')).toHaveProperty('fora'); expect(lerDescricao('telhado em telha')).toEqual({ fora: 'telhado' })
    expect(lerDescricao('algo com 12 cm de cortiça')).toEqual({ qual: [] }); expect(lerDescricao('janela junto à platibanda')).toEqual({ qual: ['cobertura', 'caixilho'] }); expect(lerDescricao('')).toEqual({ qual: [] })
    expect(lerDescricao('algo com 12 cm de cortiça', 'parede')).toMatchObject({ interpretacao: { modelo: { valor: 'parede', origem: { tipo: 'escolha' } }, medidas: { isolamento: { valor: 120 } } } })
  })
  it.each([['parede dupla de tijolo 15 com caixa de ar', 'parede dupla'], ['parede com isolamento pelo interior de 6 cm', 'isolamento pelo interior'], ['cobertura inclinada', 'cobertura inclinada'], ['parede cortina', 'parede cortina']])('não desenha outra coisa em vez de «%s»', (f, fora) => { expect(lerDescricao(f)).toEqual({ fora }) })
  it('lê a fachada ventilada e a sua caixa de ar', () => {
    const i = ler('fachada ventilada com placas de pedra, caixa de ar de 5 cm, 10 cm de lã de rocha e tijolo de 20'); expect(i.modelo.valor).toBe('ventilada')
    expect(Object.fromEntries(Object.entries(i.medidas).map(([k, v]) => [k, v.valor]))).toEqual({ caixaAr: 50, isolamento: 100, alvenaria: 200 }); expect(i.faltas).toEqual([])
    expect(ler('parede exterior ventilada').modelo.valor).toBe('ventilada'); expect(ler('fachada ventilada com 10 cm de PIR').materiais.isolamento?.valor).toBe('pir')
  })
  it('lê os remates da fachada ventilada e pergunta qual quando só se diz janela', () => {
    for (const [f, m, medidas] of [
      ['arranque da fachada ventilada junto ao terreno, com 10 cm de lã de rocha', 'ventiladaArranque', { isolamento: 100 }], ['fachada ventilada com platibanda de 30 cm e caixa de ar de 6 cm', 'ventiladaTopo', { platibanda: 300, caixaAr: 60 }],
      ['peitoril da janela em fachada ventilada, tijolo de 20', 'ventiladaPeitoril', { alvenaria: 200 }], ['padieira de janela com fachada ventilada em pedra', 'ventiladaPadieira', {}], ['ombreira da janela numa fachada ventilada com caixa de ar de 5 cm', 'ventiladaOmbreira', { caixaAr: 50 }], ['topo da fachada ventilada com 12 cm de XPS na cobertura', 'ventiladaTopo', { isolamentoCobertura: 120 }],
    ] as const) { const i = ler(f); expect(i.modelo.valor, f).toBe(m); expect(Object.fromEntries(Object.entries(i.medidas).map(([k, v]) => [k, v.valor])), f).toEqual(medidas); expect(i.faltas, f).toEqual([]) }
    expect(lerDescricao('janela na fachada ventilada')).toEqual({ qual: ['ventiladaPeitoril', 'ventiladaPadieira', 'ventiladaOmbreira'] })
  })
  it('lê a cobertura ajardinada e a espessura da terra', () => {
    for (const [f, medidas] of [['cobertura ajardinada com 15 cm de terra', { terra: 150 }], ['Telhado verde com substrato de 8 cm e 12 cm de XPS', { terra: 80, isolamentoCobertura: 120 }], ['terraço com jardim', {}], ['cobertura verde extensiva com platibanda de 30 cm', { platibanda: 300 }], ['jardim na cobertura com terra vegetal de 20 cm', { terra: 200 }]] as const) {
      const i = ler(f); expect(i.modelo.valor, f).toBe('coberturaAjardinada'); expect(Object.fromEntries(Object.entries(i.medidas).map(([k, v]) => [k, v.valor])), f).toEqual(medidas); expect([i.faltas, i.semUso, propor(i, t).faltas], f).toEqual([[], [], []])
    }
  })
  it('lê a escada, com as medidas dos degraus, e pergunta que ponta é', () => {
    for (const [f, m, medidas] of [['arranque da escada de betão com degraus de 17,5 x 28 cm', 'escadaArranque', { espelho: 175, cobertor: 280 }], ['chegada da escada ao piso, espelho de 18 cm e cobertor de 30 cm', 'escadaChegada', { espelho: 180, cobertor: 300 }],
      ['primeiro degrau da escada com degraus de 17 cm de altura e 29 cm de cobertor', 'escadaArranque', { espelho: 170, cobertor: 290 }], ['topo da escada com garganta de 18 cm e laje de 22 cm', 'escadaChegada', { garganta: 180, laje: 220 }], ['base da escada em pedra', 'escadaArranque', {}]] as const) {
      const i = ler(f); expect(i.modelo.valor, f).toBe(m); expect(Object.fromEntries(Object.entries(i.medidas).map(([k, v]) => [k, v.valor])), f).toEqual(medidas); expect([i.faltas, i.semUso, propor(i, t).faltas], f).toEqual([[], [], []])
    }
    expect(lerDescricao('escada interior')).toEqual({ qual: ['escadaArranque', 'escadaChegada'] }); expect(propor(ler('arranque da escada com espelho de 20 cm'), t).faltas).toMatchObject([{ motivo: 'limites', min: 160, max: 180 }]); expect(propor(ler('arranque da escada em cortiça'), t).faltas).toMatchObject([{ motivo: 'material' }])
    for (const f of ['parede para a caixa de escada', 'corrimão da escada', 'rampa e escada', 'fachada com capoto junto à escada', 'chuveiro sem degrau']) expect(JSON.stringify(lerDescricao(f)), f).not.toContain('escadaArranque')
  })
  it('lê a escada de madeira', () => {
    for (const [f, m, medidas] of [['arranque da escada em madeira', 'escadaMadeiraArranque', {}], ['chegada da escada de madeira ao piso, com degraus de 17,5 x 28 cm', 'escadaMadeiraChegada', { espelho: 175, cobertor: 280 }], ['base da escada de madeira com pernas de 30 cm e pranchas de 5 cm', 'escadaMadeiraArranque', { perna: 300, prancha: 50 }]] as const) {
      const i = ler(f); expect(i.modelo.valor, f).toBe(m); expect(Object.fromEntries(Object.entries(i.medidas).map(([k, v]) => [k, v.valor])), f).toEqual(medidas); expect([i.faltas, i.semUso, i.perguntas, propor(i, t).faltas], f).toEqual([[], [], [], []])
    }
    expect(lerDescricao('escada de madeira')).toEqual({ qual: ['escadaMadeiraArranque', 'escadaMadeiraChegada'] }); expect(ler('arranque da escada de betão').modelo.valor).toBe('escadaArranque')
    expect(propor(ler('arranque da escada com degraus de madeira'), t).faltas).toMatchObject([{ motivo: 'material' }])
  })
  it('lê a escada metálica', () => {
    for (const [f, m, medidas] of [['arranque da escada metálica', 'escadaMetalicaArranque', {}], ['chegada da escada em ferro ao piso, com degraus de 17,5 x 28 cm', 'escadaMetalicaChegada', { espelho: 175, cobertor: 280 }], ['base da escada de aço com chapa de 8 mm e pernas de 26 cm', 'escadaMetalicaArranque', { chapa: 8, perna: 260 }], ['topo da escada metálica com degraus de madeira', 'escadaMetalicaChegada', {}]] as const) {
      const i = ler(f); expect(i.modelo.valor, f).toBe(m); expect(Object.fromEntries(Object.entries(i.medidas).map(([k, v]) => [k, v.valor])), f).toEqual(medidas); expect([i.faltas, i.semUso, i.perguntas, propor(i, t).faltas], f).toEqual([[], [], [], []])
    }
    expect(lerDescricao('escada metálica')).toEqual({ qual: ['escadaMetalicaArranque', 'escadaMetalicaChegada'] }); expect(ler('guarda metálica da escada').modelo.valor).toBe('escadaGuarda')
    expect(propor(ler('arranque da escada metálica com degraus de pedra'), t).faltas).toMatchObject([{ motivo: 'material' }]); expect(propor(ler('arranque da escada metálica com chapa de 2 cm'), t).faltas).toMatchObject([{ motivo: 'limites', min: 5, max: 8 }])
  })
  it('lê a guarda das escadas de madeira e de aço', () => {
    for (const [f, m, medidas] of [['guarda da escada de madeira', 'escadaMadeiraGuarda', {}], ['guarda metálica da escada de madeira, com pernas de 30 cm', 'escadaMadeiraGuarda', { perna: 300 }], ['fixação da guarda da escada de madeira, com corrimão de madeira', 'escadaMadeiraGuardaCorte', {}],
      ['guarda da escada metálica com degraus de 17,5 x 28 cm', 'escadaMetalicaGuarda', { espelho: 175, cobertor: 280 }], ['corte pela guarda da escada de aço com chapa de 8 mm', 'escadaMetalicaGuardaCorte', { chapa: 8 }], ['guarda da escada metálica com altura do corrimão de 90 cm', 'escadaMetalicaGuarda', { alturaCorrimao: 900 }], ['guarda da escada em aço', 'escadaGuarda', {}], ['guarda da escada metálica com degraus de madeira', 'escadaMetalicaGuarda', {}]] as const) {
      const i = ler(f); expect(i.modelo.valor, f).toBe(m); expect(Object.fromEntries(Object.entries(i.medidas).map(([k, v]) => [k, v.valor])), f).toEqual(medidas); expect([i.faltas, i.semUso, i.perguntas, propor(i, t).faltas], f).toEqual([[], [], [], []])
    }
    expect(propor(ler('guarda em madeira da escada de madeira'), t).faltas).toMatchObject([{ motivo: 'material' }]); expect(ler('arranque da escada de madeira com guarda').modelo.valor).toBe('escadaMadeiraArranque')
  })
  it('lê a guarda em vidro das três escadas', () => {
    for (const [f, m, medidas] of [['guarda da escada em vidro', 'escadaGuardaVidro', {}], ['guarda de vidro da escada, com altura do corrimão de 90 cm', 'escadaGuardaVidro', { alturaCorrimao: 900 }], ['fixação da guarda da escada em vidro laminado 8+8', 'escadaGuardaVidroCorte', { vidro: 17.5 }], ['corte pela guarda da escada em vidro laminado e temperado 10 + 10 mm', 'escadaGuardaVidroCorte', { vidro: 21.5 }],
      ['guarda em vidro da escada de madeira com pernas de 30 cm', 'escadaMadeiraGuardaVidro', { perna: 300 }], ['guarda da escada de madeira em vidro, fixada de lado', 'escadaMadeiraGuardaVidroCorte', {}], ['guarda em vidro da escada metálica', 'escadaMetalicaGuardaVidro', {}], ['fixação da guarda em vidro da escada metálica, com vidro de 17,5 mm', 'escadaMetalicaGuardaVidroCorte', { vidro: 17.5 }]] as const) {
      const i = ler(f); expect(i.modelo.valor, f).toBe(m); expect(Object.fromEntries(Object.entries(i.medidas).map(([k, v]) => [k, v.valor])), f).toEqual(medidas); expect([i.faltas, i.semUso, i.perguntas, propor(i, t).faltas], f).toEqual([[], [], [], []])
    }
    expect(lerDescricao('guarda em vidro')).toEqual({ qual: ['guardaFrente', 'guardaTopo', 'escadaGuardaVidro'] }); expect(propor(ler('fixação da guarda da escada em vidro 5+5'), t).faltas).toMatchObject([{ motivo: 'limites' }])
  })
  it('lê a guarda do patamar', () => {
    for (const [f, m, medidas] of [['guarda no patamar', 'escadaGuardaPatamar', {}], ['guarda do patamar da escada à frente da laje, com laje de 22 cm', 'escadaGuardaPatamar', { laje: 220 }], ['fixação da guarda metálica no patamar da escada, com betonilha de 8 cm', 'escadaGuardaPatamar', { betonilha: 80 }],
      ['guarda em vidro no patamar', 'escadaGuardaPatamarVidro', {}], ['guarda da escada no patamar em vidro 8+8', 'escadaGuardaPatamarVidro', { vidro: 17.5 }], ['guarda no patamar da escada de madeira', 'escadaGuardaPatamar', {}], ['guarda em vidro no patamar da escada metálica', 'escadaGuardaPatamarVidro', {}], ['patamar com guarda', 'escadaGuardaPatamar', {}]] as const) {
      const i = ler(f); expect(i.modelo.valor, f).toBe(m); expect(Object.fromEntries(Object.entries(i.medidas).map(([k, v]) => [k, v.valor])), f).toEqual(medidas); expect([i.faltas, i.semUso, i.perguntas, propor(i, t).faltas], f).toEqual([[], [], [], []])
    }
    expect(ler('patamar superior da escada').modelo.valor).toBe('escadaChegada'); expect(ler('guarda da escada').modelo.valor).toBe('escadaGuarda')
  })
  it('lê a guarda da escada, em alçado ou em corte', () => {
    for (const [f, m, medidas] of [['guarda da escada', 'escadaGuarda', {}], ['guarda metálica da escada com degraus de 17,5 x 28 cm', 'escadaGuarda', { espelho: 175, cobertor: 280 }], ['guarda-corpos da escada em aço com corrimão de madeira', 'escadaGuarda', {}], ['guarda da escada com altura do corrimão de 90 cm', 'escadaGuarda', { alturaCorrimao: 900 }],
      ['fixação da guarda da escada, com garganta de 18 cm', 'escadaGuardaCorte', { garganta: 180 }], ['corte pela guarda do lanço de escada', 'escadaGuardaCorte', {}]] as const) {
      const i = ler(f); expect(i.modelo.valor, f).toBe(m); expect(Object.fromEntries(Object.entries(i.medidas).map(([k, v]) => [k, v.valor])), f).toEqual(medidas); expect([i.faltas, i.semUso, i.perguntas, propor(i, t).faltas], f).toEqual([[], [], [], []])
    }
    for (const f of ['guarda da escada em alumínio', 'guarda de escada em madeira']) expect(propor(ler(f), t).faltas, f).toMatchObject([{ motivo: 'material' }])
    expect(lerDescricao('guarda metálica')).toEqual({ qual: ['guardaFrente', 'guardaTopo', 'escadaGuarda'] }); expect(ler('arranque da escada com guarda').modelo.valor).toBe('escadaArranque'); expect(ler('guarda de varanda à face da laje').modelo.valor).toBe('guardaFrente')
  })
  it('lê o corrimão, pela escada ou pelo suporte', () => {
    for (const [f, m, medidas] of [['corrimão da escada', 'corrimaoEscada', {}], ['corrimão da escada a 90 cm de altura, com diâmetro de 4,5 cm', 'corrimaoEscada', { alturaCorrimao: 900, diametro: 45 }], ['corrimão de escada com degraus de 17,5 x 28 cm', 'corrimaoEscada', { espelho: 175, cobertor: 280 }],
      ['corrimão de madeira na parede da escada, com afastamento de 6 cm', 'corrimaoParede', { afastamento: 60 }], ['suporte do corrimão em aço inox', 'corrimaoParede', {}], ['corrimões da escada', 'corrimaoEscada', {}], ['corrimão a 5 cm da parede', 'corrimaoParede', { afastamento: 50 }]] as const) {
      const i = ler(f); expect(i.modelo.valor, f).toBe(m); expect(Object.fromEntries(Object.entries(i.medidas).map(([k, v]) => [k, v.valor])), f).toEqual(medidas); expect([i.faltas, i.semUso, i.perguntas, propor(i, t).faltas], f).toEqual([[], [], [], []])
    }
    expect(lerDescricao('corrimão')).toEqual({ qual: ['corrimaoParede', 'corrimaoEscada'] }); expect(propor(ler('corrimão da escada em inox'), t).faltas).toMatchObject([{ motivo: 'material' }]); expect(propor(ler('corrimão da escada com 1 m de altura'), t).faltas).toMatchObject([{ motivo: 'limites', min: 850, max: 900 }])
    expect(lerDescricao('parede exterior com corrimão')).toEqual({ fora: 'corrimão' }); expect(lerFrase('parede exterior com corrimão', t)).toMatchObject({ interpretacao: { modelo: { valor: 'parede' }, semUso: ['corrimão'] } }); expect(ler('arranque da escada com corrimão').modelo.valor).toBe('escadaArranque'); expect(ler('guarda de varanda à face da laje com corrimão').modelo.valor).toBe('guardaFrente')
  })
  it('lê a claraboia, com o murete e o isolamento dele', () => {
    for (const [f, medidas] of [['claraboia na cobertura plana', {}], ['claraboia em cobertura invertida com murete de 25 cm e 12 cm de XPS na cobertura', { murete: 250, isolamentoCobertura: 120 }], ['clarabóia com isolamento do murete de 8 cm', { isolamentoMurete: 80 }], ['claraboia com murete de 30 cm de altura', { murete: 300 }]] as const) {
      const i = ler(f); expect(i.modelo.valor, f).toBe('claraboia'); expect(Object.fromEntries(Object.entries(i.medidas).map(([k, v]) => [k, v.valor])), f).toEqual(medidas); expect([i.faltas, i.semUso, i.perguntas, propor(i, t).faltas], f).toEqual([[], [], [], []])
    }
    expect(propor(ler('claraboia com murete de 10 cm'), t).faltas).toMatchObject([{ motivo: 'limites', min: 200, max: 300 }])
  })
  it('lê a guarda de varanda e pergunta onde se fixa', () => {
    for (const [f, m, medidas] of [['guarda de varanda em vidro à face da laje, laje de 20 cm', 'guardaFrente', { laje: 200 }], ['guarda da varanda fixada por cima da laje', 'guardaTopo', {}], ['guarda-corpos sobre a laje com betonilha de 5 cm', 'guardaTopo', { betonilha: 50 }]] as const) {
      const i = ler(f); expect(i.modelo.valor, f).toBe(m); expect(Object.fromEntries(Object.entries(i.medidas).map(([k, v]) => [k, v.valor])), f).toEqual(medidas); expect([i.faltas, i.semUso, propor(i, t).faltas], f).toEqual([[], [], []])
    }
    expect(lerDescricao('guarda de varanda em vidro')).toEqual({ qual: ['guardaFrente', 'guardaTopo'] })
  })
  it('não perde números colados a letras', () => { expect(ler('parede exterior EPS100 tijolo 22').semUso).toEqual(['EPS100']) })
  it('corrige uma letra errada, mas mostra o que foi escrito', () => {
    expect(ler('paerde exterior com 8 cm de cotriça').materiais.isolamento).toEqual({ valor: 'cortica', origem: { tipo: 'frase', trecho: 'cotriça' } })
    expect(ler('parede com cortina de 8 cm').materiais).toEqual({}); expect(ler('parede exterior que parece altera').semUso).toEqual(['parece', 'altera'])
  })
  it('troca o material em todo o desenho', () => { const d = propor(ler('parede com 10 cm de EPS'), t).doc; expect(JSON.stringify(d)).not.toContain('"cortica"'); expect(JSON.stringify(d)).toContain('"eps"') })
})

describe('pedido e resposta da IA', () => {
  const frase = 'Onde o chão do primeiro andar encosta à rua, com 12 cm de cortiça', boa = '{"modelo":"parede","medidas":{"isolamento":120},"materiais":{"isolamento":"cortica"},"duvidas":[]}'
  it('o pedido leva a frase, todos os modelos e todos os materiais permitidos', () => {
    const p = escreverPedido(frase, regras, t); expect(p).toContain(frase)
    for (const m of modelos) { expect(p).toContain(`"${m.id}"`); for (const x of m.parametros) expect(p).toContain(`"${x.id}"`); for (const x of m.partes) for (const o of x.opcoes) expect(p).toContain(`"${o}"`) }
  })
  it('lê a resposta com texto e bloco de código à volta', () => {
    for (const r of [boa, `Claro {ok}! Aqui vai:\n\`\`\`json\n${boa}\n\`\`\`\nDiz-me se {queres} mais.`, boa.replaceAll('"', '”')]) expect(lerResposta(r, frase, t)).toMatchObject({ interpretacao: { modelo: { valor: 'parede', origem: { tipo: 'ia' } }, medidas: { isolamento: { valor: 120, origem: { tipo: 'ia' } } }, faltas: [] } })
  })
  it('assinala medidas inventadas e medidas esquecidas', () => {
    const r = lerResposta('{"modelo":"parede","medidas":{"laje":250},"materiais":{}}', frase, t); if (!('interpretacao' in r)) throw new Error()
    expect(r.interpretacao.medidas.laje?.origem).toEqual({ tipo: 'ia', duvidosa: true }); expect(r.interpretacao.faltas).toEqual([{ trecho: '12 cm', motivo: 'solto' }])
  })
  it.each<[string, object]>([
    ['olá', { erro: 'ilegivel' }], ['', { erro: 'ilegivel' }], ['{"modelo":"parede"', { erro: 'ilegivel' }], ['{"modelo":"escada"}', { erro: 'modelo', onde: 'escada' }], ['{"modelo":"parede","medidas":[1]}', { erro: 'ilegivel' }],
    ['{"modelo":"parede","medidas":{"sapataAltura":300}}', { erro: 'medida', onde: 'sapataAltura' }], ['{"modelo":"parede","medidas":{"isolamento":12}}', { erro: 'limites', min: 60, max: 160 }], ['{"modelo":"parede","medidas":{"isolamento":"120"}}', { erro: 'limites' }],
    ['{"modelo":"parede","materiais":{"isolamento":"aerogel"}}', { erro: 'material', onde: 'isolamento: aerogel' }], ['{"modelo":"parede","materiais":{"__proto__x":"eps"}}', { erro: 'material' }], ['{"modelo":null,"duvidas":["É uma varanda."]}', { nenhum: true, duvidas: ['É uma varanda.'] }],
  ])('recusa ou explica: %s', (r, esperado) => { expect(lerResposta(r, frase, t)).toMatchObject(esperado) })
})
