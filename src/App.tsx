import { AnimatePresence } from 'framer-motion'
import { useCallback, useMemo, useState } from 'react'
import { clearAccessCode, useAccessState } from './ai/access'
import { AccessCodeDialog } from './components/AccessCodeDialog'
import { ApprovalBar } from './components/ApprovalBar'
import { ApprovalDialog, DEFAULT_APPROVER } from './components/ApprovalDialog'
import { ConfirmDialog } from './components/ConfirmDialog'
import { DecisionLog } from './components/DecisionLog'
import { DRAWER_WIDTH_CLASS } from './components/Drawer'
import { Header } from './components/Header'
import { KpiCard } from './components/KpiCard'
import { ProductList, type ProductEntry } from './components/ProductList'
import { ProductPanel } from './components/ProductPanel'
import { ServiceSlider } from './components/ServiceSlider'
import type { AiUsage } from './ai/contract'
import { products } from './data/products'
import { listAdjustments } from './engine/adjustments'
import { findBreakEven, portfolioSummary, recommendQuantity } from './engine/forecast'
import { formatEuro, formatPercent } from './lib/format'
import type { DecisionRecord, Overrides, OverridesById } from './types'

const INITIAL_SERVICE_LEVEL = 0.9
const MAX_SERVICE_LEVEL = 0.99
const NO_AI = { model: 'Ninguno (textos de respaldo)', tokens: 0, costEur: 0 }
const NO_USAGE: AiUsageTotals = { models: [], tokens: 0, costEur: 0 }

interface AiUsageTotals {
  models: string[]
  tokens: number
  costEur: number
}

interface Approval {
  signature: string
  timestamp: string
}

export default function App() {
  const [serviceLevel, setServiceLevel] = useState(INITIAL_SERVICE_LEVEL)
  const [overridesById, setOverridesById] = useState<OverridesById>({})
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null)
  const [logOpen, setLogOpen] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [decisionLog, setDecisionLog] = useState<DecisionRecord[]>([])
  const [approval, setApproval] = useState<Approval | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [accessOpen, setAccessOpen] = useState(false)
  const aiMode = useAccessState().status === 'active' ? 'real' : 'demo'
  const [aiUsage, setAiUsage] = useState<AiUsageTotals>(NO_USAGE)

  const summary = useMemo(
    () => portfolioSummary(products, serviceLevel, overridesById),
    [serviceLevel, overridesById],
  )

  const entries = useMemo<ProductEntry[]>(
    () =>
      products
        .map((product) => ({
          product,
          recommendation: recommendQuantity(product, serviceLevel, overridesById[product.id]),
          adjusted: Object.keys(overridesById[product.id] ?? {}).length > 0,
        }))
        .sort((a, b) => b.recommendation.qty - a.recommendation.qty),
    [serviceLevel, overridesById],
  )

  const breakEven = useMemo(() => findBreakEven(products, overridesById), [overridesById])

  const barScale = useMemo(
    () =>
      Math.max(
        ...products.map((product) => recommendQuantity(product, MAX_SERVICE_LEVEL, overridesById[product.id]).qty),
      ),
    [overridesById],
  )

  const adjustments = useMemo(() => listAdjustments(products, overridesById), [overridesById])
  const signature = useMemo(() => JSON.stringify([serviceLevel, overridesById]), [serviceLevel, overridesById])
  const approvedAt = approval?.signature === signature ? approval.timestamp : null

  const selectedProduct = products.find((product) => product.id === selectedProductId) ?? null
  const drawerOpen = selectedProduct !== null || logOpen

  const closePanel = useCallback(() => setSelectedProductId(null), [])
  const closeLog = useCallback(() => setLogOpen(false), [])

  const selectProduct = (productId: string) => {
    setLogOpen(false)
    setSelectedProductId(productId)
  }

  const openLog = () => {
    setSelectedProductId(null)
    setLogOpen(true)
  }

  const updateOverrides = (productId: string, overrides: Overrides) =>
    setOverridesById(({ [productId]: _previous, ...rest }) =>
      Object.keys(overrides).length > 0 ? { ...rest, [productId]: overrides } : rest,
    )

  const recordAiUsage = useCallback(
    (usage: AiUsage) =>
      setAiUsage((totals) => ({
        models: totals.models.includes(usage.model) ? totals.models : [...totals.models, usage.model],
        tokens: totals.tokens + usage.tokens,
        costEur: totals.costEur + (usage.costEur ?? 0),
      })),
    [],
  )

  const resetDemo = () => {
    setOverridesById({})
    setServiceLevel(INITIAL_SERVICE_LEVEL)
    setApproval(null)
    setResetOpen(false)
  }

  const confirmApproval = ({ approvedBy, note }: { approvedBy: string; note: string }) => {
    const timestamp = new Date().toISOString()
    const record: DecisionRecord = {
      id: `DEC-${String(decisionLog.length + 1).padStart(4, '0')}`,
      timestamp,
      approvedBy: approvedBy || DEFAULT_APPROVER,
      note,
      serviceLevel,
      totalUnits: summary.totalUnits,
      totalInvestment: summary.totalInvestment,
      stockoutRisk: summary.stockoutRisk,
      idleMoney: summary.idleMoney,
      lostSales: summary.lostSales,
      totalCost: summary.totalCost,
      adjustments,
      ai: aiUsage.models.length > 0 ? { model: aiUsage.models.join(', '), tokens: aiUsage.tokens, costEur: aiUsage.costEur } : NO_AI,
    }
    setDecisionLog((log) => [record, ...log])
    setAiUsage(NO_USAGE)
    setApproval({ signature, timestamp })
    setDialogOpen(false)
    openLog()
  }

  return (
    <div className={`min-h-screen pb-[68px] transition-[padding] duration-300 ${drawerOpen ? DRAWER_WIDTH_CLASS : ''}`}>
      <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-3 sm:px-6">
        <Header
          decisionCount={decisionLog.length}
          aiMode={aiMode}
          onOpenLog={openLog}
          onActivateAi={() => setAccessOpen(true)}
          onDeactivateAi={clearAccessCode}
          onResetDemo={() => setResetOpen(true)}
        />
        <div className="@container grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-[1fr_auto_1fr]">
          <KpiCard
            tone="risk"
            title="Ventas perdidas esperadas"
            legend="Margen perdido por falta de stock"
            tooltip={`Riesgo de agotar un producto: ${formatPercent(summary.stockoutRisk)}`}
            value={summary.lostSales}
            format={formatEuro}
          />
          <KpiCard
            tone="total"
            title="Coste total de la decisión"
            legend="Sobrante + ventas perdidas"
            value={summary.totalCost}
            format={formatEuro}
          />
          <KpiCard
            tone="money"
            title="Dinero parado esperado"
            legend="Inventario sobrante a coste"
            value={summary.idleMoney}
            format={formatEuro}
          />
        </div>
        <ServiceSlider serviceLevel={serviceLevel} breakEven={breakEven} onChange={setServiceLevel} />
        <ProductList entries={entries} selectedId={selectedProductId} barScale={barScale} onSelect={selectProduct} />
      </main>

      <ApprovalBar
        totalUnits={summary.totalUnits}
        totalInvestment={summary.totalInvestment}
        approvedAt={approvedAt}
        shifted={drawerOpen}
        onApprove={() => setDialogOpen(true)}
      />

      <AnimatePresence>
        {selectedProduct && (
          <ProductPanel
            key="product-panel"
            product={selectedProduct}
            serviceLevel={serviceLevel}
            overrides={overridesById[selectedProduct.id] ?? {}}
            onOverridesChange={(overrides) => updateOverrides(selectedProduct.id, overrides)}
            onAiUsage={recordAiUsage}
            onClose={closePanel}
          />
        )}
        {logOpen && <DecisionLog key="decision-log" records={decisionLog} onClose={closeLog} />}
      </AnimatePresence>

      <AnimatePresence>
        {dialogOpen && (
          <ApprovalDialog
            key="approval-dialog"
            serviceLevel={serviceLevel}
            summary={summary}
            adjustments={adjustments}
            onConfirm={confirmApproval}
            onCancel={() => setDialogOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {accessOpen && <AccessCodeDialog key="access-dialog" onClose={() => setAccessOpen(false)} />}
        {resetOpen && (
          <ConfirmDialog
            key="reset-dialog"
            title="Restablecer demo"
            description="Se borrarán los ajustes de todos los productos y el nivel de servicio volverá al 90 %. El registro de aprobaciones se conserva."
            confirmLabel="Restablecer"
            onConfirm={resetDemo}
            onCancel={() => setResetOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
