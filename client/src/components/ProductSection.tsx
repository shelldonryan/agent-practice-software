import { products } from '../data/products';

function ProductCard({ product }: { product: typeof products[number] }) {
  return <article className="product-card"><div className="product-image"><img src={product.image} alt={product.alt} /></div><h3>{product.name}</h3><p>{product.description}</p></article>;
}
export default function ProductSection() {
  return <section id="produtos" className="products shell" aria-labelledby="products-title"><div className="section-heading"><div><p className="eyebrow"><span /> ESCOLHAS COM CARINHO</p><h2 id="products-title">Peças para viver <em>com calma.</em></h2></div><p>Uma pequena seleção de objetos pensados para fazer parte das suas histórias.</p></div><div className="product-grid">{products.map(product => <ProductCard key={product.name} product={product} />)}</div></section>;
}
