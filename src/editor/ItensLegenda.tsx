// Materiais de um desenho, agrupados e numerados como na legenda.
import type { GrupoLegenda } from '../modelo/legenda'
import { Amostra } from './DesenhoTrama'

export const ItensLegenda = ({ legenda }: { legenda: GrupoLegenda[] }) => (
  <div className="legenda">{legenda.map((g) => (
    <div key={g.arteId}><h3>{g.nome}</h3><ul>{g.itens.map(({ numero, material: m }) => <li key={m.id}><b>{numero}</b><Amostra cor={m.cor} trama={m.trama} /><span>{m.nome}</span></li>)}</ul></div>
  ))}</div>
)
