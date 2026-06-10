import { catalogApi } from '../api/catalogApi'

export async function loadPublicCatalog() {
  const [products, categories, brands, stores] = await Promise.all([
    catalogApi.getProducts(),
    catalogApi.getCategories(),
    catalogApi.getBrands(),
    catalogApi.getStores(),
  ])

  return {
    products: products.filter((item) => item.active !== false),
    categories: categories.filter((item) => item.active !== false),
    brands: brands.filter((item) => item.active !== false),
    stores: stores.filter((item) => item.active !== false),
  }
}
