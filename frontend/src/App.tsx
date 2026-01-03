import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import './App.css';

const API_URL = 'http://localhost:5000/api';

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

interface NotificationSettings {
  enabled: boolean;
  soundEnabled: boolean;
}

interface ProfitAnalysis {
  product: Product;
  ebayAvgPrice: number;
  ebayFees: number;
  shippingCost: number;
  netProfit: number;
  profitMargin: number;
  roi: number;
}

function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [platforms, setPlatforms] = useState(['Swappa', 'Facebook Marketplace', 'eBay', 'Newegg', 'Best Buy']);
  const [searchMode, setSearchMode] = useState<'search' | 'category'>('search');
  const [query, setQuery] = useState('iPhone 14');
  const [category, setCategory] = useState('phones');
  const [location, setLocation] = useState('New York, NY');
  const [maxResults, setMaxResults] = useState(30);
  const [lastRefresh, setLastRefresh] = useState<string | null>(null);
  const [refreshCount, setRefreshCount] = useState(0);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [newListingsCount, setNewListingsCount] = useState(0);
  const [activeTab, setActiveTab] = useState<'listings' | 'profit'>('listings');
  const [profitAnalysis, setProfitAnalysis] = useState<ProfitAnalysis[]>([]);
  
  // Notification settings
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>({
    enabled: false,
    soundEnabled: true
  });
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  
  // Filters
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(10000);
  const [sourceFilter, setSourceFilter] = useState<string[]>([]);

  const scrapeProducts = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/scrape`, {
        platforms,
        searchMode,
        query,
        category,
        maxResults,
        location
      });
      
      setProducts(response.data.products);
      setLastRefresh(response.data.lastRefresh);
      setRefreshCount(response.data.refreshCount);
      const newCount = response.data.newListings?.length || 0;
      setNewListingsCount(newCount);
      
      // Calculate profit analysis for non-eBay products
      calculateProfitAnalysis(response.data.products);
      
      // Send browser notification for new listings
      if (newCount > 0 && notificationSettings.enabled && notificationPermission === 'granted') {
        new Notification('🆕 New Listings Found!', {
          body: `${newCount} new listing${newCount > 1 ? 's' : ''} found for "${query}"`,
          icon: '💰'
        });
        if (notificationSettings.soundEnabled) {
          const audio = new Audio('https://actions.google.com/sounds/v1/alarms/beep_short.ogg');
          audio.play().catch(() => {});
        }
      }
    } catch (error) {
      console.error('Error scraping:', error);
    }
    setLoading(false);
  }, [platforms, searchMode, query, category, maxResults, location, notificationSettings.enabled, notificationSettings.soundEnabled, notificationPermission]);

  // Auto-refresh effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (autoRefresh && products.length > 0) {
      interval = setInterval(() => {
        scrapeProducts();
      }, 60000); // 1 minute
    }
    return () => clearInterval(interval);
  }, [autoRefresh, products.length, scrapeProducts]);

  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  const requestNotificationPermission = async () => {
    try {
      if (!('Notification' in window)) {
        alert('Your browser does not support notifications. Try using Chrome or Edge.');
        return;
      }
      
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      
      if (permission === 'granted') {
        setNotificationSettings({...notificationSettings, enabled: true});
        new Notification('✅ Notifications Enabled!', {
          body: 'You will be notified when new listings are found.'
        });
      } else if (permission === 'denied') {
        alert('Notifications were denied. Please enable them in your browser settings.');
      }
    } catch (error) {
      console.error('Notification error:', error);
      alert('Could not enable notifications. Make sure you are using a supported browser.');
    }
  };

  const togglePlatform = (platform: string) => {
    if (platforms.includes(platform)) {
      setPlatforms(platforms.filter(p => p !== platform));
    } else {
      setPlatforms([...platforms, platform]);
    }
  };

  const calculateProfitAnalysis = (productList: Product[]) => {
    // Filter products from Swappa and Facebook (not eBay - those are what we sell on)
    const buyProducts = productList.filter(p => 
      p.source === 'Swappa' || p.source === 'Facebook Marketplace'
    );
    
    // Get eBay products to estimate selling prices
    const ebayProducts = productList.filter(p => p.source === 'eBay');
    const ebayAvgPrice = ebayProducts.length > 0 
      ? ebayProducts.reduce((sum, p) => sum + p.price, 0) / ebayProducts.length
      : 0;
    
    // eBay fees: ~13.25% + $0.30 per order
    const ebayFeePercent = 0.1325;
    const shippingCost = 12; // Estimated shipping cost
    
    const analysis: ProfitAnalysis[] = buyProducts.map(product => {
      // Use eBay average or estimate based on product price + 15% markup
      const estimatedSellPrice = ebayAvgPrice > 0 ? ebayAvgPrice : product.price * 1.15;
      const ebayFees = estimatedSellPrice * ebayFeePercent + 0.30;
      const netProfit = estimatedSellPrice - product.price - ebayFees - shippingCost;
      const profitMargin = (netProfit / estimatedSellPrice) * 100;
      const roi = (netProfit / product.price) * 100;
      
      return {
        product,
        ebayAvgPrice: estimatedSellPrice,
        ebayFees,
        shippingCost,
        netProfit,
        profitMargin,
        roi
      };
    });
    
    // Sort by profit (highest first)
    analysis.sort((a, b) => b.netProfit - a.netProfit);
    setProfitAnalysis(analysis);
  };

  const filteredProducts = products.filter(product => {
    const priceMatch = product.price >= minPrice && product.price <= maxPrice;
    const sourceMatch = sourceFilter.length === 0 || sourceFilter.includes(product.source);
    return priceMatch && sourceMatch;
  });

  const stats = {
    total: filteredProducts.length,
    avgPrice: filteredProducts.length > 0 
      ? filteredProducts.reduce((sum, p) => sum + p.price, 0) / filteredProducts.length 
      : 0,
    minPrice: filteredProducts.length > 0 
      ? Math.min(...filteredProducts.map(p => p.price)) 
      : 0,
    maxPrice: filteredProducts.length > 0 
      ? Math.max(...filteredProducts.map(p => p.price)) 
      : 0
  };

  return (
    <div className="app">
      <header className="header">
        <h1>💰 Retail Arbitrage Dashboard</h1>
        <p>Scrape products from Swappa, Facebook Marketplace & eBay</p>
      </header>

      <div className="main-container">
        {/* Sidebar */}
        <aside className="sidebar">
          <section className="settings-section">
            <h3>⚙️ Settings</h3>
            
            <div className="form-group">
              <label>Platforms</label>
              <div className="checkbox-group">
                {['Swappa', 'Facebook Marketplace', 'eBay', 'Newegg', 'Best Buy'].map(platform => (
                  <label key={platform} className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={platforms.includes(platform)}
                      onChange={() => togglePlatform(platform)}
                    />
                    {platform}
                  </label>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>📍 Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City, State"
              />
            </div>

            <div className="form-group">
              <label>Search Mode</label>
              <select value={searchMode} onChange={(e) => setSearchMode(e.target.value as 'search' | 'category')}>
                <option value="search">Search Product</option>
                <option value="category">Browse Category</option>
              </select>
            </div>

            {searchMode === 'search' ? (
              <div className="form-group">
                <label>Search Query</label>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="iPhone 14"
                />
              </div>
            ) : (
              <div className="form-group">
                <label>Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="phones">Phones</option>
                  <option value="tablets">Tablets</option>
                  <option value="laptops">Laptops</option>
                  <option value="gaming">Gaming</option>
                  <option value="electronics">Electronics</option>
                </select>
              </div>
            )}

            <div className="form-group">
              <label>Max Results: {maxResults}</label>
              <input
                type="range"
                min="10"
                max="100"
                value={maxResults}
                onChange={(e) => setMaxResults(Number(e.target.value))}
              />
            </div>

            <button 
              className="btn btn-primary" 
              onClick={scrapeProducts}
              disabled={loading}
            >
              {loading ? '🔄 Scraping...' : '🔍 Start Scraping'}
            </button>
          </section>

          <section className="settings-section">
            <h3>⏰ Auto-Refresh</h3>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
              />
              Enable Auto-Refresh (1 min)
            </label>
            {lastRefresh && (
              <p className="refresh-info">
                Last: {new Date(lastRefresh).toLocaleTimeString()}<br/>
                Refresh Count: {refreshCount}
              </p>
            )}
          </section>

          <section className="settings-section">
            <h3>� Notifications</h3>
            {notificationPermission !== 'granted' ? (
              <>
                <p style={{fontSize: '13px', color: '#71767b', marginBottom: '12px'}}>
                  Get notified when new listings are found!
                </p>
                <button type="button" className="btn btn-secondary" onClick={requestNotificationPermission}>
                  🔔 Enable Browser Notifications
                </button>
              </>
            ) : (
              <>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={notificationSettings.enabled}
                    onChange={(e) => setNotificationSettings({...notificationSettings, enabled: e.target.checked})}
                  />
                  Enable Notifications
                </label>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={notificationSettings.soundEnabled}
                    onChange={(e) => setNotificationSettings({...notificationSettings, soundEnabled: e.target.checked})}
                  />
                  Play Sound
                </label>
                <p style={{fontSize: '12px', color: '#3fb950', marginTop: '8px'}}>✅ Notifications enabled</p>
              </>
            )}
          </section>
        </aside>

        {/* Main Content */}
        <main className="content">
          {/* Tab Navigation */}
          <div className="tabs">
            <button 
              className={`tab ${activeTab === 'listings' ? 'active' : ''}`}
              onClick={() => setActiveTab('listings')}
            >
              📋 All Listings
            </button>
            <button 
              className={`tab ${activeTab === 'profit' ? 'active' : ''}`}
              onClick={() => setActiveTab('profit')}
            >
              💰 Profit Analysis
            </button>
          </div>

          {/* Stats */}
          {products.length > 0 && (
            <div className="stats-grid">
              <div className="stat-card">
                <h4>Total Products</h4>
                <span className="stat-value">{stats.total}</span>
              </div>
              <div className="stat-card">
                <h4>Avg Price</h4>
                <span className="stat-value">${stats.avgPrice.toFixed(2)}</span>
              </div>
              <div className="stat-card">
                <h4>Min Price</h4>
                <span className="stat-value">${stats.minPrice.toFixed(2)}</span>
              </div>
              <div className="stat-card">
                <h4>Max Price</h4>
                <span className="stat-value">${stats.maxPrice.toFixed(2)}</span>
              </div>
              {newListingsCount > 0 && (
                <div className="stat-card new-listings">
                  <h4>🆕 New Listings</h4>
                  <span className="stat-value">{newListingsCount}</span>
                </div>
              )}
            </div>
          )}

          {/* Filters */}
          {products.length > 0 && (
            <div className="filters">
              <div className="form-group">
                <label>Min Price ($)</label>
                <input
                  type="number"
                  value={minPrice}
                  onChange={(e) => setMinPrice(Number(e.target.value))}
                />
              </div>
              <div className="form-group">
                <label>Max Price ($)</label>
                <input
                  type="number"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                />
              </div>
              <div className="form-group">
                <label>Filter by Platform</label>
                <select 
                  multiple 
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(Array.from(e.target.selectedOptions, o => o.value))}
                >
                  {Array.from(new Set(products.map(p => p.source))).map(source => (
                    <option key={source} value={source}>{source}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Notice */}
          {products.length > 0 && activeTab === 'listings' && (
            <div className="notice">
              ⚠️ Links go to search pages where you can find similar products. For real-time product links, manual browsing or API access is required.
            </div>
          )}

          {/* Products List Tab */}
          {activeTab === 'listings' && (
            <div className="products-list">
              {loading && <div className="loading">🔄 Scraping products...</div>}
              
              {!loading && products.length === 0 && (
                <div className="empty-state">
                  <h2>👈 Use the sidebar to start scraping</h2>
                  <p>Select platforms, enter a search query, and click "Start Scraping"</p>
                </div>
              )}

              {filteredProducts.map((product) => (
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
          )}

          {/* Profit Analysis Tab */}
          {activeTab === 'profit' && (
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
                      <span className="stat-value" style={{color: '#3fb950'}}>
                        {profitAnalysis.filter(p => p.netProfit > 0).length}
                      </span>
                    </div>
                    <div className="stat-card">
                      <h4>Best Profit</h4>
                      <span className="stat-value" style={{color: '#3fb950'}}>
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
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
