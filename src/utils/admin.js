export function matchesAdminSearch(item, query) {
  const text = query.trim().toLowerCase()
  if (!text) return true
  return [
    item?.id,
    item?.name,
    item?.email,
    item?.slug,
    item?.sku,
    item?.code,
    item?.size,
    item?.category?.name,
    item?.brand?.name,
  ]
    .filter(Boolean)
    .some((value) => String(value).toLowerCase().includes(text))
}

export function formatCatalogImportMessage(result) {
  const total = result?.totalRows ?? 0
  const success = result?.successRows ?? 0
  const failed = result?.failedRows ?? 0
  const createdProducts = result?.createdProducts ?? 0
  const createdVariants = result?.createdVariants ?? 0
  return `Catalog imported: ${success}/${total} rows ok, ${failed} failed. Created ${createdProducts} products and ${createdVariants} variants.`
}
