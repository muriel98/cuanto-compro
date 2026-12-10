import { products } from '../src/data/products'
import { portfolioSummary, recommendQuantity } from '../src/engine/forecast'

const rows = products.map((p) => {
  const r80 = recommendQuantity(p, 0.8)
  const r95 = recommendQuantity(p, 0.95)
  return {
    Producto: p.name,
    'Demanda esperada': Math.round(r80.mu),
    'Incert.': p.uncertainty,
    'Cant. 80 %': r80.qty,
    'Cant. 95 %': r95.qty,
    'Extra 95 vs 80': r95.qty - r80.qty,
  }
})
console.table(rows)

for (const level of [0.8, 0.95]) {
  const s = portfolioSummary(products, level, {})
  console.log(
    `${level * 100} %: ${s.totalUnits} uds | inversión ${Math.round(s.totalInvestment)} € | riesgo rotura ${(s.stockoutRisk * 100).toFixed(0)} % | dinero parado ${Math.round(s.idleMoney)} €`,
  )
}
