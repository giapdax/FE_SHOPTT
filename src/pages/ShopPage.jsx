import { useCatalog } from '../hooks/useCatalog'
import Hero from '../components/layout/Hero'
import TrustBadges from '../components/layout/TrustBadges'
import CollectionShowcase from '../components/layout/CollectionShowcase'
import PromoBanner from '../components/layout/PromoBanner'
import CategoryChips from '../components/product/CategoryChips'
import CatalogToolbar from '../components/product/CatalogToolbar'
import ProductCard from '../components/product/ProductCard'
import ProductSkeleton from '../components/common/ProductSkeleton'
import Reveal from '../components/common/Reveal'

function ShopPage() {
  const { status, filteredProducts } = useCatalog()

  return (
    <>
      <Hero />
      <Reveal>
        <TrustBadges />
      </Reveal>
      <Reveal>
        <CollectionShowcase />
      </Reveal>
      <Reveal>
        <CategoryChips />
      </Reveal>
      <Reveal>
        <PromoBanner />
      </Reveal>
      <Reveal as="section" className="featured-section" id="catalog">
        <div className="section-head shop-head">
          <h2 className="section-title">Sản phẩm nổi bật</h2>
          <p>Tuyển chọn những thiết kế được yêu thích nhất</p>
        </div>
        <CatalogToolbar />
        <section className="workspace">
          <div className="catalog-grid full-width-grid">
            {status === 'loading' && Array.from({ length: 8 }).map((_, index) => <ProductSkeleton key={index} />)}
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      </Reveal>
    </>
  )
}

export default ShopPage
