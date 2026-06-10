import { useCallback, useEffect, useMemo, useState } from 'react'
import { catalogApi } from '../api/catalogApi'
import { demoBrands, demoCategories, fallbackProducts } from '../constants/catalog'
import { loadPublicCatalog } from '../utils/publicCatalog'
import { minVariant } from '../utils/catalog'
import { normalizeMoney } from '../utils/money'
import { CatalogContext } from '../context/CatalogContext'
import { useToast } from '../hooks/useToast'

const demoCatalog = {
  products: fallbackProducts,
  categories: demoCategories,
  brands: demoBrands,
  stores: [],
}

export function CatalogProvider({ children }) {
  const { showMessage } = useToast()

  const [status, setStatus] = useState('loading')
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [brands, setBrands] = useState([])
  const [stores, setStores] = useState([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [brand, setBrand] = useState('all')
  const [materialFilter, setMaterialFilter] = useState('all')
  const [goldAgeFilter, setGoldAgeFilter] = useState('all')
  const [stoneTypeFilter, setStoneTypeFilter] = useState('all')
  const [maxPriceFilter, setMaxPriceFilter] = useState('')
  const [inStockOnly, setInStockOnly] = useState(false)
  const [sortMode, setSortMode] = useState('featured')
  const [selectedProductId, setSelectedProductId] = useState(null)
  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState({})
  const [selectedStoreByVariant, setSelectedStoreByVariant] = useState({})
  const [inventoryByVariant, setInventoryByVariant] = useState({})

  const applyCatalog = useCallback((catalog) => {
    setProducts(catalog.products)
    setCategories(catalog.categories)
    setBrands(catalog.brands)
    setStores(catalog.stores)
    setSelectedProductId((current) => current ?? catalog.products[0]?.id ?? null)
  }, [])

  const loadCatalog = useCallback(async () => {
    setStatus('loading')
    try {
      const catalog = await loadPublicCatalog()
      applyCatalog(catalog)
      setStatus('ready')
    } catch (error) {
      applyCatalog(demoCatalog)
      setStatus('demo')
      showMessage(`Backend catalog chưa sẵn sàng: ${error.message}`)
    }
  }, [applyCatalog, showMessage])

  useEffect(() => {
    let ignore = false
    async function initialLoad() {
      try {
        const catalog = await loadPublicCatalog()
        if (!ignore) {
          applyCatalog(catalog)
          setStatus('ready')
        }
      } catch {
        if (!ignore) {
          applyCatalog(demoCatalog)
          setStatus('demo')
        }
      }
    }
    initialLoad()
    return () => {
      ignore = true
    }
  }, [applyCatalog])

  const loadInventory = useCallback(
    async (product, variantId) => {
      const targetVariantId = variantId ?? selectedVariantByProduct[product.id]
      const variant = product.variants?.find((item) => item.id === targetVariantId)
      if (!variant) return

      try {
        const data = await catalogApi.getInventoryByVariant(variant.id)
        setInventoryByVariant((current) => ({ ...current, [variant.id]: data }))
        const available = data.find((item) => item.quantityAvailable > 0)
        if (available) {
          setSelectedStoreByVariant((current) => ({ ...current, [variant.id]: current[variant.id] || available.storeId }))
        }
      } catch (error) {
        showMessage(`Không tải được tồn kho: ${error.message}`)
      }
    },
    [selectedVariantByProduct, showMessage],
  )

  const filteredProducts = useMemo(() => {
    const text = query.trim().toLowerCase()
    const maxPrice = maxPriceFilter ? Number(maxPriceFilter) : null
    const result = products.filter((product) => {
      const activeVariants = product.variants?.filter((variant) => variant.active !== false) ?? []
      const minPrice = minVariant(product)?.price
      const found =
        !text ||
        [product.name, product.description, product.material, product.goldAge, product.stoneType, product.brand?.name, product.category?.name]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(text))
      const categoryMatch = category === 'all' || product.category?.id === category
      const brandMatch = brand === 'all' || product.brand?.id === brand
      const materialMatch = materialFilter === 'all' || product.material === materialFilter
      const goldAgeMatch = goldAgeFilter === 'all' || product.goldAge === goldAgeFilter
      const stoneTypeMatch = stoneTypeFilter === 'all' || product.stoneType === stoneTypeFilter
      const priceMatch = maxPrice === null || normalizeMoney(minPrice) <= maxPrice
      const stockMatch = !inStockOnly || activeVariants.length > 0
      return found && categoryMatch && brandMatch && materialMatch && goldAgeMatch && stoneTypeMatch && priceMatch && stockMatch
    })
    return result.sort((a, b) => {
      if (sortMode === 'priceAsc') return normalizeMoney(minVariant(a)?.price) - normalizeMoney(minVariant(b)?.price)
      if (sortMode === 'priceDesc') return normalizeMoney(minVariant(b)?.price) - normalizeMoney(minVariant(a)?.price)
      return 0
    })
  }, [brand, category, goldAgeFilter, inStockOnly, materialFilter, maxPriceFilter, products, query, sortMode, stoneTypeFilter])

  const materialOptions = useMemo(() => [...new Set(products.map((item) => item.material).filter(Boolean))], [products])
  const goldAgeOptions = useMemo(() => [...new Set(products.map((item) => item.goldAge).filter(Boolean))], [products])
  const stoneTypeOptions = useMemo(() => [...new Set(products.map((item) => item.stoneType).filter(Boolean))], [products])

  const selectedProduct = products.find((product) => product.id === selectedProductId) ?? filteredProducts[0] ?? products[0]
  const selectedVariant =
    selectedProduct?.variants?.find((variant) => variant.id === selectedVariantByProduct[selectedProduct.id]) ?? null

  const value = {
    status,
    products,
    categories,
    brands,
    stores,
    query,
    setQuery,
    category,
    setCategory,
    brand,
    setBrand,
    materialFilter,
    setMaterialFilter,
    goldAgeFilter,
    setGoldAgeFilter,
    stoneTypeFilter,
    setStoneTypeFilter,
    maxPriceFilter,
    setMaxPriceFilter,
    inStockOnly,
    setInStockOnly,
    sortMode,
    setSortMode,
    selectedProductId,
    setSelectedProductId,
    selectedVariantByProduct,
    setSelectedVariantByProduct,
    selectedStoreByVariant,
    setSelectedStoreByVariant,
    inventoryByVariant,
    filteredProducts,
    materialOptions,
    goldAgeOptions,
    stoneTypeOptions,
    selectedProduct,
    selectedVariant,
    applyCatalog,
    loadCatalog,
    loadInventory,
  }

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}
