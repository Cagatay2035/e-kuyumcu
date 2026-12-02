import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { PRODUCTS, type Product } from '../data/products'

const STORAGE_KEY = 'e-kuyumcu-comparison'
const MAX_PRODUCTS = 4

type ComparisonContextType = {
  compareIds: number[]
  selectedProducts: Product[]
  isComparable: (product: Product) => boolean
  isSelected: (id: number) => boolean
  canAdd: (product: Product) => boolean
  toggleCompare: (product: Product) => void
  removeProduct: (id: number) => void
  clearComparison: () => void
}

const ComparisonContext = createContext<ComparisonContextType | null>(null)

function sameSpecifications(first: Product, second: Product) {
  return first.category === second.category
    && first.weight === second.weight
    && first.purity === second.purity
    && first.carat === second.carat
    && first.synthetic === second.synthetic
    && first.variant === second.variant
}

function loadComparison(): number[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)

    if (!stored) return []

    const parsed: unknown = JSON.parse(stored)

    if (!Array.isArray(parsed)) return []

    const products: Product[] = []

    for (const id of parsed) {
      const product = PRODUCTS.find((item) => item.id === id)

      if (!product) continue
      if (products.some((item) => item.id === product.id)) continue
      if (products.length && !sameSpecifications(products[0], product)) continue

      products.push(product)

      if (products.length >= MAX_PRODUCTS) break
    }

    return products.map((product) => product.id)
  } catch {
    return []
  }
}

export function ComparisonProvider({ children }: { children: ReactNode }) {
  const [compareIds, setCompareIds] = useState<number[]>(loadComparison)

  const selectedProducts = compareIds
    .map((id) => PRODUCTS.find((product) => product.id === id))
    .filter((product): product is Product => product !== undefined)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compareIds))
    } catch {
      return
    }
  }, [compareIds])

  const isComparable = (product: Product) => {
    const first = selectedProducts[0]
    return !first || sameSpecifications(first, product)
  }

  const isSelected = (id: number) => compareIds.includes(id)

  const canAdd = (product: Product) => {
    return isSelected(product.id)
      || (compareIds.length < MAX_PRODUCTS && isComparable(product))
  }

  const toggleCompare = (product: Product) => {
    setCompareIds((current) => {
      if (current.includes(product.id)) {
        return current.filter((id) => id !== product.id)
      }

      if (current.length >= MAX_PRODUCTS) return current

      const first = PRODUCTS.find((item) => item.id === current[0])

      if (first && !sameSpecifications(first, product)) {
        return current
      }

      return [...current, product.id]
    })
  }

  const removeProduct = (id: number) => {
    setCompareIds((current) => current.filter((item) => item !== id))
  }

  const clearComparison = () => {
    setCompareIds([])
  }

  return (
    <ComparisonContext.Provider
      value={{
        compareIds,
        selectedProducts,
        isComparable,
        isSelected,
        canAdd,
        toggleCompare,
        removeProduct,
        clearComparison,
      }}
    >
      {children}
    </ComparisonContext.Provider>
  )
}

export function useComparison() {
  const context = useContext(ComparisonContext)

  if (!context) {
    throw new Error('useComparison must be used within ComparisonProvider')
  }

  return context
}