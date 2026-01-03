import React from 'react';

interface ProfitAnalysisItem {
    product: {
        title: string;
        source: string;
        price: number;
        url: string;
    };
    ebayAvgPrice: number;
    ebayFees: number;
    shippingCost: number;
    netProfit: number;
    profitMargin: number;
    roi: number;
}

interface ProfitAnalysisProps {
    profitAnalysis: ProfitAnalysisItem[];
    loading: boolean;
}

const ProfitAnalysis: React.FC<ProfitAnalysisProps> = ({ profitAnalysis, loading }) => (
    <div className="profit-analysis">
        {loading && <div className="loading">🔄 Analyzing profit margins...</div>}
        {!loading && profitAnalysis.length === 0 && (
            <div className="empty-state">
                <h2>💰 No Arbitrage Opportunities Yet</h2>
                <p>Scrape products from Swappa or Facebook Marketplace to see profit potential when reselling on eBay</p>
            </div>
        )}
        {profitAnalysis.length > 0 && (
            <>
                <div className="profit-summary">
                    <div className="stat-card">
                        <h4>Profitable Deals</h4>
                        <span className="stat-value" style={{ color: '#3fb950' }}>
                            {profitAnalysis.filter(p => p.netProfit > 0).length}
                        </span>
                    </div>
                    <div className="stat-card">
                        <h4>Best Profit</h4>
                        <span className="stat-value" style={{ color: '#3fb950' }}>
                            ${Math.max(...profitAnalysis.map(p => p.netProfit)).toFixed(2)}
                        </span>
                    </div>
                    <div className="stat-card">
                        <h4>Avg ROI</h4>
                        <span className="stat-value">
                            {(profitAnalysis.reduce((sum, p) => sum + p.roi, 0) / profitAnalysis.length).toFixed(1)}%
                        </span>
                    </div>
                </div>
                <div className="profit-table">
                    <div className="profit-header">
                        <span>Product</span>
                        <span>Buy Price</span>
                        <span>eBay Est. Sale</span>
                        <span>Fees</span>
                        <span>Net Profit</span>
                        <span>ROI</span>
                        <span>Action</span>
                    </div>
                    {profitAnalysis.map((item, index) => (
                        <div
                            key={index}
                            className={`profit-row ${item.netProfit > 0 ? 'profitable' : 'not-profitable'}`}
                        >
                            <div className="profit-product">
                                <span className="profit-title">{item.product.title}</span>
                                <span className="profit-source">{item.product.source}</span>
                            </div>
                            <span className="buy-price">${item.product.price.toFixed(2)}</span>
                            <span className="sell-price">${item.ebayAvgPrice.toFixed(2)}</span>
                            <span className="fees">${(item.ebayFees + item.shippingCost).toFixed(2)}</span>
                            <span className={`net-profit ${item.netProfit > 0 ? 'positive' : 'negative'}`}>
                                {item.netProfit > 0 ? '+' : ''}${item.netProfit.toFixed(2)}
                            </span>
                            <span className={`roi ${item.roi > 0 ? 'positive' : 'negative'}`}>
                                {item.roi > 0 ? '+' : ''}{item.roi.toFixed(1)}%
                            </span>
                            <a
                                href={item.product.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-small"
                            >
                                Buy →
                            </a>
                        </div>
                    ))}
                </div>
            </>
        )}
    </div>
);

export default ProfitAnalysis;
