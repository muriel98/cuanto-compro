import type { FactorKey, Override, Overrides, OverridesById, Product } from '../types'

const EPSILON = 1e-9
const FACTOR_KEYS: FactorKey[] = ['seasonality', 'trend', 'campaign']

export function setFactorOverride(
  current: Overrides,
  product: Product,
  key: FactorKey,
  value: number,
): Overrides {
  const { [key]: _removed, ...rest } = current
  return Math.abs(value - product.factors[key].value) < EPSILON ? rest : { ...rest, [key]: value }
}

export function listAdjustments(products: Product[], overridesById: OverridesById): Override[] {
  return products.flatMap((product) =>
    FACTOR_KEYS.flatMap((factor) => {
      const to = overridesById[product.id]?.[factor]
      return to === undefined
        ? []
        : [{ productId: product.id, productName: product.name, factor, from: product.factors[factor].value, to }]
    }),
  )
}
