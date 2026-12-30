// Ficheiro do projeto: JSON aberto, com formato e versão. Ao abrir, tudo é validado e só entram campos conhecidos.
import { lerMateriais } from './biblioteca'
import { escreverFundo, lerFundo } from './fundo'
import { ANTES, acertar, ligacaoDe, type Escolha, type NomeEixo } from './catalogo'
import type { Arte } from './materiais'
import { modelos, type Medidas, type Trocas } from './modelos'
import { projetoDe } from './projeto'
import { CLIMAS } from './clima'
import { ALTITUDE_MAX, CONCELHOS } from './concelhos'
import { CHUVA_LIMITES, FX_LIMITES } from './chuva'
import { LIMITES } from './janela'
import { VOLUME } from './passos'
import { ALTURAS, CAIXILHOS, CIMAS, EDIFICIOS, JUNTAS, ORIENTACOES, PAREDES_QUARTO, POSICOES, PROTECOES, USOS, VENTILACOES, VIDROS, ZONAS, type EscolhaChuva, type EscolhaJanela, type Protecao } from './tipos'
import type { Camada, Comentario, DeLigacao, DeModelo, DesenhoGuardado, Detalhe, Escala, Layer, Legal, LinhaCalculo, Objeto, Passos, Projeto, Psi, Vapor, Versao } from './tipos'
import { cor, data, falhar, id, Invalido, lista, medida, numero, objeto, ponto, semRepetir, sim, texto, um, type Dados } from './validar'

export const FORMATO = 'detalhes-construtivos'
export type ErroFicheiro = 'ilegivel' | 'outroFormato' | 'versaoNova' | 'invalido'
export type Leitura = { projeto: Projeto } | { erro: ErroFicheiro; onde?: string }

export const escreverProjeto = (projeto: Projeto) => JSON.stringify({ formato: FORMATO, ...projeto, detalhes: projeto.detalhes.map((d) => (d.fundo ? { ...d, fundo: escreverFundo(d.fundo) } : d)) }, null, 2) + '\n'

/** Nome de ficheiro seguro em qualquer sistema. */
export const nomeFicheiro = (nome: string) =>
  nome.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').replace(/^[.\s]+|[.\s]+$/g, '').slice(0, 120) || 'detalhe'

function lerObjeto(v: unknown, onde: string, layers: Set<string>): Objeto {
  const o = objeto(v, onde)
  const em = (campo: string) => `${onde}.${campo}`
  const base = { id: id(o.id, em('id')), layerId: id(o.layerId, em('layerId')) }
  if (!layers.has(base.layerId)) falhar(em('layerId'))
  const mat = o.materialId === undefined ? {} : { materialId: id(o.materialId, em('materialId')) }
  const p = (campo: string) => ponto(o[campo], em(campo))
  switch (o.tipo) {
    case 'linha': return { ...base, tipo: 'linha', a: p('a'), b: p('b') }
    case 'rotura': return { ...base, tipo: 'rotura', a: p('a'), b: p('b') }
    case 'polilinha': {
      const pontos = lista(o.pontos, em('pontos')).map((q, i) => ponto(q, em(`pontos[${i}]`)))
      if (pontos.length < 2) falhar(em('pontos'))
      return { ...base, tipo: 'polilinha', pontos, fechada: sim(o.fechada, em('fechada')), ...mat }
    }
    case 'retangulo': return { ...base, tipo: 'retangulo', x: numero(o.x, em('x')), y: numero(o.y, em('y')), largura: medida(o.largura, em('largura')), altura: medida(o.altura, em('altura')), ...mat }
    case 'circulo': return { ...base, tipo: 'circulo', centro: p('centro'), raio: medida(o.raio, em('raio')), ...mat }
    case 'texto': return { ...base, tipo: 'texto', pos: p('pos'), conteudo: texto(o.conteudo, em('conteudo')), altura: medida(o.altura, em('altura')) }
    case 'cota': return { ...base, tipo: 'cota', a: p('a'), b: p('b'), pos: p('pos'), direcao: um(o.direcao, ['vertical', 'horizontal'] as const, em('direcao')) }
    case 'etiqueta': return { ...base, tipo: 'etiqueta', a: p('a'), b: p('b'), objetoId: texto(o.objetoId, em('objetoId')) }
    case 'elemento': {
      const camadas = lista(o.camadas, em('camadas')).map((c, i): Camada => {
        const k = objeto(c, em(`camadas[${i}]`))
        return { id: id(k.id, em(`camadas[${i}].id`)), materialId: id(k.materialId, em(`camadas[${i}].materialId`)), espessura: medida(k.espessura, em(`camadas[${i}].espessura`)) }
      })
      if (!camadas.length) falhar(em('camadas'))
      return {
        ...base, tipo: 'elemento', nome: texto(o.nome, em('nome')), x: numero(o.x, em('x')), y: numero(o.y, em('y')), comprimento: medida(o.comprimento, em('comprimento')),
        direcao: um(o.direcao, ['vertical', 'horizontal'] as const, em('direcao')), camadas, cotas: sim(o.cotas, em('cotas')),
      }
    }
    default: return falhar(em('tipo'))
  }
}

function lerDesenho(d: Dados, em: (c: string) => string) {
  const layers = lista(d.layers, em('layers')).map((v, i): Layer => {
    const onde = em(`layers[${i}]`), l = objeto(v, onde), c = (campo: string) => `${onde}.${campo}`
    return { id: id(l.id, c('id')), nome: texto(l.nome, c('nome')), cor: cor(l.cor, c('cor')), visivel: sim(l.visivel, c('visivel')), bloqueado: sim(l.bloqueado, c('bloqueado')) }
  })
  if (!layers.length) falhar(em('layers'))
  semRepetir(layers.map((l) => l.id), em('layers'))
  const idsLayers = new Set(layers.map((l) => l.id))
  const objetos = lista(d.objetos, em('objetos')).map((o, i) => lerObjeto(o, em(`objetos[${i}]`), idsLayers))
  semRepetir(objetos.map((o) => o.id), em('objetos'))
  semRepetir(objetos.flatMap((o) => (o.tipo === 'elemento' ? o.camadas.map((c) => c.id) : [])), em('camadas'))
  return { escala: um<Escala>(d.escala, [5, 10, 20], em('escala')), layers, objetos }
}

function lerModelo(v: unknown, onde: string): DeModelo {
  const d = objeto(v, onde), m = modelos.find((x) => x.id === d.id) ?? falhar(`${onde}.id`), medidas: Medidas = {}, materiais: Trocas = {}
  const dm = objeto(d.medidas, `${onde}.medidas`), dt = objeto(d.materiais, `${onde}.materiais`)
  for (const { id: k, opcoes } of m.parametros) { const x = numero(dm[k], `${onde}.medidas.${k}`); if (x < opcoes[0] || x > opcoes[opcoes.length - 1]) falhar(`${onde}.medidas.${k}`); medidas[k] = x }
  for (const { id: k } of m.partes) materiais[k] = id(dt[k], `${onde}.materiais.${k}`)
  const pecas = lista(d.pecas, `${onde}.pecas`).map((x, i) => id(x, `${onde}.pecas[${i}]`))
  semRepetir(pecas, `${onde}.pecas`)
  return { id: m.id, medidas, materiais, pecas }
}

function lerLigacao(v: unknown, onde: string): DeLigacao {
  const d = objeto(v, onde), l = ligacaoDe(texto(d.id, `${onde}.id`)) ?? falhar(`${onde}.id`), de = objeto(d.escolha, `${onde}.escolha`)
  // Só entram combinações que existem. Um ficheiro antigo pode não ter as escolhas que vieram depois
  const antes = Object.fromEntries(Object.entries(ANTES).filter(([k]) => !(k in de))), escolha = acertar(l, { ...antes, ...de } as Escolha)
  for (const [k, x] of Object.entries(escolha)) if ((de[k] ?? ANTES[k as NomeEixo]) !== x) falhar(`${onde}.escolha.${k}`)
  const pecas = lista(d.pecas, `${onde}.pecas`).map((x, i) => id(x, `${onde}.pecas[${i}]`))
  semRepetir(pecas, `${onde}.pecas`)
  return { id: l.id, escolha, pecas }
}

function lerVapor(v: unknown, onde: string): Vapor {
  const d = objeto(v, onde), local = um(d.local, ['outro', ...CLIMAS.map((c) => c.id)], `${onde}.local`), uso = um(d.uso, USOS, `${onde}.uso`)
  if (d.outro === undefined) return { local, uso }
  const em = `${onde}.outro`, o = objeto(d.outro, em), humidade = o.humidade === undefined ? undefined : medida(o.humidade, `${em}.humidade`)
  if (humidade !== undefined && humidade > 100) falhar(`${em}.humidade`)
  return { local, uso, outro: { ...(o.temperatura === undefined ? {} : { temperatura: numero(o.temperatura, `${em}.temperatura`) }), ...(humidade === undefined ? {} : { humidade }), ...(o.fonte === undefined ? {} : { fonte: texto(o.fonte, `${em}.fonte`) }) } }
}
function lerLegal(v: unknown, em: string): Legal {
  const l = objeto(v, em), altitude = l.altitude === undefined ? undefined : numero(l.altitude, `${em}.altitude`)
  if (altitude !== undefined && (altitude < 0 || altitude > ALTITUDE_MAX)) falhar(`${em}.altitude`)
  return { edificio: um(l.edificio, EDIFICIOS, `${em}.edificio`), altura: um(l.altura, ALTURAS, `${em}.altura`), ...(l.zona === undefined ? {} : { zona: um(l.zona, ZONAS, `${em}.zona`) }), ...(l.concelho === undefined ? {} : { concelho: um(l.concelho, CONCELHOS, `${em}.concelho`) }), ...(altitude === undefined ? {} : { altitude }) }
}
function lerPassos(v: unknown, em: string): Passos {
  const p = objeto(v, em), positivo = (n: unknown, onde: string, max: number) => { const r = medida(n, onde); if (r > max) falhar(onde); return r }
  const valores = (d: Dados, onde: string) => ({ ...(d.valor === undefined ? {} : { valor: positivo(d.valor, `${onde}.valor`, 150) }), ...(d.fonte === undefined ? {} : { fonte: texto(d.fonte, `${onde}.fonte`) }) })
  const delta = p.delta === undefined ? null : objeto(p.delta, `${em}.delta`)
  return {
    ...(p.cima === undefined ? {} : { cima: um(p.cima, CIMAS, `${em}.cima`) }), ...(p.paredes === undefined ? {} : { paredes: um(p.paredes, PAREDES_QUARTO, `${em}.paredes`) }), ...(p.volume === undefined ? {} : { volume: positivo(p.volume, `${em}.volume`, VOLUME.max) }),
    ...(delta ? { delta: { ...valores(delta, `${em}.delta`), materialId: texto(delta.materialId, `${em}.delta.materialId`), espessura: medida(delta.espessura, `${em}.delta.espessura`) } } : {}),
    ...(p.ensaio === undefined ? {} : { ensaio: valores(objeto(p.ensaio, `${em}.ensaio`), `${em}.ensaio`) }),
  }
}
function lerChuva(v: unknown, em: string): EscolhaChuva {
  const c = objeto(v, em), par = (k: 'ensaio' | 'precipitacao', { min, max }: { min: number; max: number }) => {
    if (c[k] === undefined) return {}
    const d = objeto(c[k], `${em}.${k}`), valor = d.valor === undefined ? undefined : numero(d.valor, `${em}.${k}.valor`)
    if (valor !== undefined && (valor < min || valor > max)) falhar(`${em}.${k}.valor`)
    return { [k]: { ...(valor === undefined ? {} : { valor }), ...(d.fonte === undefined ? {} : { fonte: texto(d.fonte, `${em}.${k}.fonte`) }) } }
  }
  return { ...(c.juntas === undefined ? {} : { juntas: um(c.juntas, JUNTAS, `${em}.juntas`) }), ...par('ensaio', FX_LIMITES), ...par('precipitacao', CHUVA_LIMITES) }
}
function lerLinhas(v: unknown, onde: string): LinhaCalculo[] {
  const linhas = lista(v, onde).map((x, i): LinhaCalculo => {
    const em = `${onde}[${i}]`, l = objeto(x, em), a = ponto(l.a, `${em}.a`), b = ponto(l.b, `${em}.b`)
    // Só horizontal ou vertical, e com comprimento
    if ((a.x === b.x) === (a.y === b.y)) falhar(`${em}.b`)
    return { id: id(l.id, `${em}.id`), a, b, ...(l.entreEspacos === undefined ? {} : { entreEspacos: sim(l.entreEspacos, `${em}.entreEspacos`) }), ...(l.ventilacao === undefined ? {} : { ventilacao: um(l.ventilacao, VENTILACOES, `${em}.ventilacao`) }), ...(l.vapor === undefined ? {} : { vapor: lerVapor(l.vapor, `${em}.vapor`) }), ...(l.legal === undefined ? {} : { legal: lerLegal(l.legal, `${em}.legal`) }), ...(l.passos === undefined ? {} : { passos: lerPassos(l.passos, `${em}.passos`) }), ...(l.chuva === undefined ? {} : { chuva: lerChuva(l.chuva, `${em}.chuva`) }) }
  })
  semRepetir(linhas.map((l) => l.id), onde)
  return linhas
}

const lerOrigem = (d: Dados, em: (c: string) => string): Pick<DesenhoGuardado, 'modelo' | 'ligacao' | 'linhas'> =>
  ({ ...(d.modelo === undefined ? {} : { modelo: lerModelo(d.modelo, em('modelo')) }), ...(d.ligacao === undefined ? {} : { ligacao: lerLigacao(d.ligacao, em('ligacao')) }), ...(d.linhas === undefined ? {} : { linhas: lerLinhas(d.linhas, em('linhas')) }) })
function lerComentarios(v: unknown, onde: string): Comentario[] {
  const r = lista(v, onde).map((x, i): Comentario => {
    const em = (c: string) => `${onde}[${i}].${c}`, c = objeto(x, `${onde}[${i}]`), letra = texto(c.letra, em('letra'))
    if (!/^[A-Z]{1,3}$/.test(letra)) falhar(em('letra'))
    return { id: id(c.id, em('id')), letra, ponto: ponto(c.ponto, em('ponto')), texto: texto(c.texto, em('texto')), data: data(c.data, em('data')), resolvido: sim(c.resolvido, em('resolvido')) }
  })
  semRepetir(r.map((c) => c.id), onde); semRepetir(r.map((c) => c.letra), onde)
  return r
}
function lerVersoes(v: unknown, onde: string): Versao[] {
  const r = lista(v, onde).map((x, i): Versao => {
    const em = (c: string) => `${onde}[${i}].${c}`, d = objeto(x, `${onde}[${i}]`), n = numero(d.numero, em('numero'))
    if (!Number.isInteger(n) || n < 1) falhar(em('numero'))
    return { numero: n, data: data(d.data, em('data')), nota: texto(d.nota, em('nota')), ...lerDesenho(d, em), ...lerOrigem(d, em) }
  })
  semRepetir(r.map((x) => String(x.numero)), onde)
  return r
}

function lerPsi(v: unknown, onde: string): Psi {
  const d = objeto(v, onde), em = (c: string) => `${onde}.${c}`
  return {
    ...(d.comprimento === undefined ? {} : { comprimento: medida(d.comprimento, em('comprimento')) }), ...(d.valor === undefined ? {} : { valor: numero(d.valor, em('valor')) }),
    ...(d.referencia === undefined ? {} : { referencia: texto(d.referencia, em('referencia')) }), ...(d.isolamento === undefined ? {} : { isolamento: medida(d.isolamento, em('isolamento')) }),
    ...(d.fora === undefined || !sim(d.fora, em('fora')) ? {} : { fora: true as const }),
  }
}

/** Até 30/12/2026 havia uma só proteção, com estes nomes. */
const ANTIGAS: Record<string, EscolhaJanela['protecoes']> = {
  plastico: { fora: { tipo: 'persianaPlastica' } }, plasticoIsolado: { fora: { tipo: 'persianaIsolada' } }, metal: { fora: { tipo: 'persianaMetal' } }, madeira: { fora: { tipo: 'persianaMadeira' } },
  veneziano: { fora: { tipo: 'venezianoMetal' } }, cortina: { dentro: { tipo: 'cortinaTransparente' } }, portada: { fora: { tipo: 'portadaOpaca' } },
}
function lerProtecoes(d: Record<string, unknown>, em: (c: string) => string): Pick<EscolhaJanela, 'protecoes'> {
  if (d.protecao !== undefined && d.protecoes === undefined) return { protecoes: ANTIGAS[um(d.protecao, Object.keys(ANTIGAS), em('protecao'))] }
  if (d.protecoes === undefined) return {}
  const p = objeto(d.protecoes, em('protecoes'))
  return { protecoes: Object.fromEntries(POSICOES.filter((k) => p[k] !== undefined).map((k): [string, Protecao] => {
    const onde = em(`protecoes.${k}`), q = objeto(p[k], onde)
    return [k, { tipo: um(q.tipo, PROTECOES[k], `${onde}.tipo`), ...(q.cor === undefined ? {} : { cor: um(q.cor, ['media', 'escura'] as const, `${onde}.cor`) }), ...(q.fixa === undefined || !sim(q.fixa, `${onde}.fixa`) ? {} : { fixa: true as const }) }]
  })) }
}

function lerJanela(v: unknown, onde: string): EscolhaJanela {
  const d = objeto(v, onde), em = (c: string) => `${onde}.${c}`, entre = (c: 'largura' | 'altura' | 'vidros' | 'aro') => { const n = numero(d[c], em(c)); if (n < LIMITES[c].min || n > LIMITES[c].max) falhar(em(c)); return n }
  const opcional = (...cs: ('recuo' | 'pala' | 'acima' | 'esquerda' | 'direita' | 'base' | 'vaos')[]) => Object.fromEntries(cs.filter((c) => d[c] !== undefined).map((c) => { const n = numero(d[c], em(c)); if (n < LIMITES[c].min || n > LIMITES[c].max) falhar(em(c)); return [c, n] }))
  const valor = (c: 'Uw' | 'Ug' | 'Uf' | 'g' | 'gtot', l = LIMITES.U) => {
    if (d[c] === undefined) return {}
    const o = objeto(d[c], em(c)), n = o.valor === undefined ? undefined : numero(o.valor, em(`${c}.valor`))
    if (n !== undefined && (n < l.min || n > l.max)) falhar(em(`${c}.valor`))
    return { [c]: { ...(n === undefined ? {} : { valor: n }), ...(o.fonte === undefined ? {} : { fonte: texto(o.fonte, em(`${c}.fonte`)) }) } }
  }
  const vidros = entre('vidros')
  if (!Number.isInteger(vidros)) falhar(em('vidros'))
  return { modo: um(d.modo, ['ficha', 'pecas'] as const, em('modo')), ...(d.horizontal === undefined || !sim(d.horizontal, em('horizontal')) ? {} : { horizontal: true as const }), largura: entre('largura'), altura: entre('altura'), vidros, aro: entre('aro'), vidro: um(d.vidro, VIDROS, em('vidro')), caixilho: um(d.caixilho, CAIXILHOS, em('caixilho')), ...valor('Uw'), ...valor('Ug'), ...valor('Uf'), ...lerProtecoes(d, em), ...valor('g', LIMITES.g), ...valor('gtot', LIMITES.gtot), ...(d.virada === undefined ? {} : { virada: um(d.virada, ORIENTACOES, em('virada')) }), ...opcional('recuo', 'pala', 'acima', 'esquerda', 'direita', 'base', 'vaos'), ...(d.fraca === undefined || !sim(d.fraca, em('fraca')) ? {} : { fraca: true as const }), ...(d.legal === undefined ? {} : { legal: lerLegal(d.legal, em('legal')) }) }
}

function lerDetalhes(v: unknown): Detalhe[] {
  const detalhes = lista(v, 'detalhes').map((x, i): Detalhe => {
    const em = (c: string) => `detalhes[${i}].${c}`, d = objeto(x, `detalhes[${i}]`)
    const codigo = texto(d.codigo, em('codigo'))
    if (!codigo.trim()) falhar(em('codigo'))
    return { id: id(d.id, em('id')), codigo, nome: texto(d.nome, em('nome')), nota: texto(d.nota, em('nota')), ...lerDesenho(d, em), ...(d.varianteDe === undefined ? {} : { varianteDe: id(d.varianteDe, em('varianteDe')) }), ...lerOrigem(d, em), ...(d.fundo === undefined ? {} : { fundo: lerFundo(d.fundo, em('fundo')) }),
      ...(d.comentarios === undefined ? {} : { comentarios: lerComentarios(d.comentarios, em('comentarios')) }), ...(d.versoes === undefined ? {} : { versoes: lerVersoes(d.versoes, em('versoes')) }), ...(d.qr === undefined ? {} : { qr: sim(d.qr, em('qr')) }), ...(d.psi === undefined ? {} : { psi: lerPsi(d.psi, em('psi')) }), ...(d.janela === undefined ? {} : { janela: lerJanela(d.janela, em('janela')) }) }
  })
  if (!detalhes.length) falhar('detalhes')
  const ids = detalhes.map((d) => d.id)
  semRepetir(ids, 'detalhes'); semRepetir(detalhes.map((d) => d.codigo), 'detalhes.codigo')
  detalhes.forEach((d, i) => { if (d.varianteDe !== undefined && (d.varianteDe === d.id || !ids.includes(d.varianteDe))) falhar(`detalhes[${i}].varianteDe`) })
  return detalhes
}

export function lerProjeto(conteudo: string): Leitura {
  let d: Dados
  try { d = JSON.parse(conteudo.replace(/^\uFEFF/, '')) } catch { return { erro: 'ilegivel' } }
  if (!d || typeof d !== 'object' || d.formato !== FORMATO) return { erro: 'outroFormato' }
  if (typeof d.versao === 'number' && d.versao > 2) return { erro: 'versaoNova' }
  try {
    const versao = um(d.versao, [1, 2] as const, 'versao')
    const artes = lista(d.artes, 'artes').map((v, i): Arte => { const a = objeto(v, `artes[${i}]`); return { id: id(a.id, `artes[${i}].id`), nome: texto(a.nome, `artes[${i}].nome`) } })
    semRepetir(artes.map((a) => a.id), 'artes')
    const arteDeMaterial = Object.fromEntries(Object.entries(objeto(d.arteDeMaterial, 'arteDeMaterial')).map(([k, v]) => [k, id(v, `arteDeMaterial.${k}`)]))
    // Os ficheiros da Fase 1 não têm este campo
    const materiais = d.materiais === undefined && versao === 1 ? [] : lerMateriais(d.materiais, 'materiais')
    const comum = { artes, arteDeMaterial, materiais }
    // Na versão 1 o ficheiro era um só detalhe, com o nome da obra em `projeto`
    if (versao === 1) return { projeto: projetoDe({ codigo: '', nome: texto(d.nome, 'nome'), projeto: texto(d.projeto, 'projeto'), ...lerDesenho(d, (c) => c), ...comum }) }
    return { projeto: { versao: 2, nome: texto(d.nome, 'nome'), detalhes: lerDetalhes(d.detalhes), ...comum } }
  } catch (e) {
    if (e instanceof Invalido) return { erro: 'invalido', onde: e.message }
    throw e
  }
}
