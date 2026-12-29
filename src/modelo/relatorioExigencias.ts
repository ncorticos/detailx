// Põe as exigências legais em palavras: o que pede cada diploma e o que a app consegue comparar.
import type { Textos } from '../textos/pt'
import type { Exigencia, Exigencias, ExigenciaU } from './exigencias'
import { ligacaoDe, MANUAL_ZONAS, PORTARIA_138I, RRAE, RT_SCIE } from './fontes'
import { estadoPassos } from './passos'
import { decimal, type LinhaRelatorio, type Relatorio } from './relatorio'

export function relatorioExigencias(r: Exigencias, t: Textos): Relatorio {
  const x = t.relatorios.exigencias, us = r.lista.filter((e): e is ExigenciaU => e.tipo === 'U' && e.caso !== 'plana'), [principal, outro] = us, avisos: string[] = [], u = r.U === null ? null : decimal(r.U, 2)
  const l = r.lugar, sitio = l && `${l.concelho}, NUTS III ${l.nuts}${l.altitude === null ? '' : `, ${decimal(l.altitude, 0)} m`}`
  const estado = !principal ? null : principal.estado === 'naoCumpre' && outro?.estado === 'cumpre' ? 'depende' : principal.estado
  if (r.terreno) avisos.push(x.terreno)
  else if (!r.zona) avisos.push(l ? x.semAltitude : x.semZona)
  else if (r.U === null) avisos.push(x.semU)
  else if (r.porExcesso) avisos.push(x.porExcesso)
  if (l?.daCidade && !r.terreno && !r.legal.zona) avisos.push(x.altitudeDaCidade.replace('{c}', l.concelho))
  if (r.comConforto) avisos.push(x.comConforto)
  if (r.entreEspacos && us.length) avisos.push(x.espacos)
  const fonte = (e: Exigencia) => (e.tipo === 'U' ? `${PORTARIA_138I}, ${e.tabela.includes(' ') ? 'tabelas' : 'tabela'} ${e.tabela}` : e.tipo === 'som' ? `${RRAE}, artigo ${r.legal.edificio === 'servicos' ? '6.º' : '5.º'}` : `${RT_SCIE}, artigo ${e.onde}`)
  const linha = (e: Exigencia): LinhaRelatorio => ({
    numero: null, nome: x.casos[e.caso], fonte: fonte(e), ligacao: ligacaoDe(fonte(e)), falta: false, preencher: null,
    valores: e.tipo === 'U' ? [`U ≤ ${decimal(e.max, 2)}`, e.caso === 'plana' || !u ? '' : u, x.estados[e.estado]]
      : [e.tipo === 'fogo' ? e.classe : e.caso.startsWith('passos') ? `L’nT,w ≤ ${e.dB} dB` : `${e.caso.startsWith('fachada') ? 'D2m,nT,w' : 'DnT,w'} ≥ ${e.dB} dB`, ...(e.tipo === 'som' && e.estimativa !== undefined ? [`≈ ${decimal(e.estimativa, 0)} dB`, t.relatorios.passos.estados[estadoPassos(e.estimativa, e.dB)].toLowerCase()] : ['', x.estados.porConfirmar])],
  })
  const i = r.inverno, comparadas = r.lista.filter((e) => (e.tipo === 'U' && e.estado !== 'porConfirmar') || (e.tipo === 'som' && e.estimativa !== undefined)).length, sinal = i && i.z < i.ref[0] ? '–' : '+'
  const aMao = r.legal.zona && r.legal.zona !== i?.zona
  return {
    titulo: x.titulo, resultado: r.terreno ? x.semComparacao : estado ? x.resultados[estado] : x.semComparacao, avisos,
    nota: principal && u ? `${u} ${x.paraMaximo} ${decimal((estado === 'depende' ? outro : principal).max, 2)} W/(m²·°C)` : '',
    complemento: `${x.edificios[r.legal.edificio]}, ${x.alturas[r.legal.altura].toLowerCase()}. ${r.zona ? `${x.zona} I${r.zona}${aMao || !i ? `, ${x.aMao}` : `: ${sitio}`}` : x.zonaPorEscolher}.`,
    formula: i ? [`${x.grausDias} ${sitio}: ${i.ref[1]} ${sinal} ${i.ref[2]} × ${decimal(Math.abs(i.z - i.ref[0]) / 1000, 3)} km = ${decimal(i.gd, 0)} °C, ${x.zona.toLowerCase()} I${i.zona}`, x.limitesZona] : [x.limitesZona],
    fonteFormula: { texto: MANUAL_ZONAS, ligacao: ligacaoDe(MANUAL_ZONAS)! },
    dados: x.dados, colunaNome: x.coluna, colunas: [[x.pede, ''], [x.detalhe, ''], [x.resultado, '']], linhas: r.lista.map(linha),
    total: x.comparadas, totais: ['', '', `${comparadas} ${t.relatorios.carbono.de} ${r.lista.length}`], exclusoes: x.exclusoes,
  }
}
