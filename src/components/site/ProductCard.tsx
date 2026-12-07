import { CheckoutButton } from '@/components/CheckoutButton';
import type { Product } from '@/data/products';

/**
 * Readings follow the Big Three mapping (brand book): natal = sun (clay),
 * relocation = moon (gold), both = rising (sage). The course borrows rising too.
 */
export type ProductTone = 'sun' | 'moon' | 'rising' | 'mist';

export const PRODUCT_TONE: Record<string, ProductTone> = {
  'natal-chart': 'sun',
  astrocartography: 'moon',
  'relocation-birth-chart': 'rising',
  'mini-course': 'rising',
};

// Glyphs from the astro set rather than the emoji in products.ts (🌍 🪐 📖):
// the brand book keeps emoji for rare product moments, glyphs for UI.
export const PRODUCT_GLYPH: Record<string, string> = {
  'natal-chart': '☉',
  astrocartography: '☍',
  'relocation-birth-chart': '✧',
  'mini-course': '☽',
};

interface ProductCardProps {
  product: Product;
  /** Show the feature list (Readings page) instead of the short card (Home). */
  showFeatures?: boolean;
  /** Home page: title, the one-line hook, price and button only. The Readings page carries the detail. */
  compact?: boolean;
  className?: string;
}

export function ProductCard({ product, showFeatures = false, compact = false, className = '' }: ProductCardProps) {
  const tone = PRODUCT_TONE[product.id] ?? 'sun';
  const featured = product.id === 'astrocartography';
  // One accent (clay-deep) pill per view for the paid action that leads with "sun";
  // the rest stay ink so the page never shouts.
  const btn = tone === 'sun' ? 'tlp-btn--accent' : 'tlp-btn--primary';

  return (
    <article
      id={product.id}
      className={`tlp-card tlp-product tone-${tone}${featured ? ' is-featured' : ''} ${showFeatures ? 'p-6' : ''} ${className}`}
    >
      <div className="tlp-arch">
        <span className="tlp-sym" aria-hidden="true">
          {PRODUCT_GLYPH[product.id] ?? product.icon}
        </span>
        {product.badge && <span className="tlp-badge">{product.badge}</span>}
      </div>
      <h3>{product.title}</h3>
      {compact ? (
        <p className="desc">{product.hook ?? product.subtitle}</p>
      ) : (
        <>
          <div className="sub">{product.subtitle}</div>
          <p className={`desc ${showFeatures ? '!flex-none' : ''}`}>{product.description}</p>
        </>
      )}
      {showFeatures && (
        <ul className="mt-1.5 mb-5 grid flex-1 content-start gap-2.5 p-0">
          {product.features.map((f) => (
            <li key={f} className="flex gap-2.5 text-sm leading-[1.45] text-ink-soft">
              <span className="tlp-sym text-[color:var(--t-ink)]" aria-hidden="true">
                ✧
              </span>
              <span>{f}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="foot">
        <span className="price">
          {product.price}
          {product.priceNote && <span className="ml-2 font-sans text-sm text-ink-muted">{product.priceNote}</span>}
        </span>
        <CheckoutButton productId={product.id} label={product.ctaText} className={`tlp-btn tlp-btn--sm ${btn}`} />
      </div>
    </article>
  );
}
