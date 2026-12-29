// Escolhas de que dependem as exigências legais: tipo de edifício, altura e zona climática.
import { useId } from 'react'
import { ALTITUDE_MAX, CONCELHOS, nutsDe } from '../modelo/concelhos'
import type { Exigencias as Conta } from '../modelo/exigencias'
import { ALTURAS, EDIFICIOS, ZONAS, type Altura, type Edificio, type Legal, type Zona } from '../modelo/tipos'
import { t } from '../textos'
import { CampoOpcional } from './Campos'

const x = t.relatorios.exigencias

export function EscolhasLegais({ conta: { legal, lugar, inverno }, aoMudar }: { conta: Conta; aoMudar(l: Legal): void }) {
  const id = useId(), { zona: _, ...semZona } = legal, { concelho: _c, ...semConcelho } = legal, { altitude: _a, ...semAltitude } = legal, regiao = (c: string) => `${c} (${nutsDe(c)})`
  return <>
    <div className="campos-legais">
      <div className="campo"><label htmlFor={`${id}e`}>{x.edificio}</label><select id={`${id}e`} value={legal.edificio} onChange={(e) => aoMudar({ ...legal, edificio: e.target.value as Edificio })}>{EDIFICIOS.map((k) => <option key={k} value={k}>{x.edificios[k]}</option>)}</select></div>
      <div className="campo"><label htmlFor={`${id}a`}>{x.altura}</label><select id={`${id}a`} value={legal.altura} onChange={(e) => aoMudar({ ...legal, altura: e.target.value as Altura })}>{ALTURAS.map((k) => <option key={k} value={k}>{x.alturas[k]}</option>)}</select></div>
      <div className="campo"><label htmlFor={`${id}c`}>{x.concelho}</label><select id={`${id}c`} value={legal.concelho ?? ''} onChange={(e) => aoMudar(e.target.value ? { ...legal, concelho: e.target.value } : semConcelho)}>
        <option value="">{!legal.concelho && lugar ? `${x.daCidade}: ${regiao(lugar.concelho)}` : legal.concelho ? x.daCidade : x.escolher}</option>{CONCELHOS.map((c) => <option key={c} value={c}>{regiao(c)}</option>)}</select></div>
      <CampoOpcional rotulo={x.altitude} valor={legal.altitude} sugestao={lugar?.daCidade ? String(lugar.altitude) : undefined} aoMudar={(v) => aoMudar(v === undefined ? semAltitude : { ...legal, altitude: Math.min(ALTITUDE_MAX, Math.max(0, v)) })} />
      <div className="campo"><label htmlFor={`${id}z`}>{x.zona}</label><select id={`${id}z`} value={legal.zona ?? ''} onChange={(e) => aoMudar(e.target.value ? { ...semZona, zona: Number(e.target.value) as Zona } : semZona)}>
        <option value="">{inverno ? `${x.doLocal}: I${inverno.zona}` : x.escolher}</option>{ZONAS.map((z) => <option key={z} value={z}>{`I${z}`}</option>)}</select></div>
    </div>
    <p className="nota">{x.notaEscolhas}</p>
  </>
}
