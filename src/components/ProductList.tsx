import type { Product, Recommendation } from '../types'
import { ProductRow, ROW_GRID } from './ProductRow'

export interface ProductEntry {
  product: Product
  recommendation: Recommendation
  adjusted: boolean
}

interface Props {
  entries: ProductEntry[]
  selectedId: string | null
  barScale: number
  onSelect: (productId: string) => void
}

export function ProductList({ entries, selectedId, barScale, onSelect }: Props) {
  return (
    <section aria-label="Productos" className="@container">
      <div aria-hidden="true" className={`${ROW_GRID} h-8 border-b border-stone/40 px-1 text-stone`}>
        <span>Producto</span>
        <span className="hidden text-right sm:block">Previsión</span>
        <span className="text-right sm:text-left">Recomendada</span>
        <span className="hidden sm:block">Variabilidad</span>
      </div>
      <ul>
        {entries.map(({ product, recommendation, adjusted }, index) => (
          <ProductRow
            key={product.id}
            index={index}
            product={product}
            recommendation={recommendation}
            adjusted={adjusted}
            selected={product.id === selectedId}
            barScale={barScale}
            onSelect={() => onSelect(product.id)}
          />
        ))}
      </ul>
    </section>
  )
}
