import React from 'react';

interface Product {
    product_id: string;
    title: string;
    price: number;
    source: string;
    category: string;
    location: string;
    url: string;
    scraped_at: string;
}

interface ProductsListProps {
    products: Product[];
    loading: boolean;
}

const ProductsList: React.FC<ProductsListProps> = ({ products, loading }) => (
    <div className="products-list">
        {loading && <div className="loading">🔄 Scraping products...</div>}
        {!loading && products.length === 0 && (
            <div className="empty-state">
                <h2>👈 Use the sidebar to start scraping</h2>
                <p>Select platforms, enter a search query, and click "Start Scraping"</p>
            </div>
        )}
        {products.map(product => (
            <div key={product.product_id} className="product-card">
                <div className="product-info">
                    <h4 className="product-title">{product.title}</h4>
                    <p className="product-location">📍 {product.location}</p>
                </div>
                <div className="product-price">
                    <span>${product.price.toFixed(2)}</span>
                </div>
                <div className="product-source">
                    <span className={`source-badge ${product.source.toLowerCase().replace(' ', '-')}`}>
                        {product.source}
                    </span>
                </div>
                <div className="product-action">
                    <a href={product.url} target="_blank" rel="noopener noreferrer" className="btn btn-small">
                        Search →
                    </a>
                </div>
            </div>
        ))}
    </div>
);

export default ProductsList;
