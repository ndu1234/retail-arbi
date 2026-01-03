import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

import './App.css';
import Sidebar from './components/Sidebar';
import StatsGrid from './components/StatsGrid';
import Filters from './components/Filters';
import ProductsList from './components/ProductsList';
import ProfitAnalysis from './components/ProfitAnalysis';
import Tabs from './components/Tabs';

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
          audio.play().catch(() => { });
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
        setNotificationSettings({ ...notificationSettings, enabled: true });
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
        <Sidebar
          platforms={platforms}
          togglePlatform={togglePlatform}
          location={location}
          setLocation={setLocation}
          searchMode={searchMode}
          setSearchMode={setSearchMode}
          query={query}
          setQuery={setQuery}
          category={category}
          setCategory={setCategory}
          maxResults={maxResults}
          setMaxResults={setMaxResults}
          scrapeProducts={scrapeProducts}
          loading={loading}
          autoRefresh={autoRefresh}
          setAutoRefresh={setAutoRefresh}
          lastRefresh={lastRefresh}
          refreshCount={refreshCount}
          notificationPermission={notificationPermission}
          notificationSettings={notificationSettings}
          setNotificationSettings={setNotificationSettings}
          requestNotificationPermission={requestNotificationPermission}
        />
        <main className="content">
          <Tabs activeTab={activeTab} setActiveTab={setActiveTab} />
          {/* Stats */}
          {products.length > 0 && (
            <StatsGrid stats={stats} newListingsCount={newListingsCount} />
          )}
          {/* Filters */}
          {products.length > 0 && (
            <Filters
              minPrice={minPrice}
              setMinPrice={setMinPrice}
              maxPrice={maxPrice}
              setMaxPrice={setMaxPrice}
              sourceFilter={sourceFilter}
              setSourceFilter={setSourceFilter}
              products={products}
            />
          )}
          {/* Notice */}
          {products.length > 0 && activeTab === 'listings' && (
            <div className="notice">
              ⚠️ Links go to search pages where you can find similar products. For real-time product links, manual browsing or API access is required.
            </div>
          )}
          {/* Products List Tab */}
          {activeTab === 'listings' && (
            <ProductsList products={filteredProducts} loading={loading} />
          )}
          {/* Profit Analysis Tab */}
          {activeTab === 'profit' && (
            <ProfitAnalysis profitAnalysis={profitAnalysis} loading={loading} />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
