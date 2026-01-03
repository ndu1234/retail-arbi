import React from 'react';

interface SidebarProps {
    platforms: string[];
    togglePlatform: (platform: string) => void;
    location: string;
    setLocation: (loc: string) => void;
    searchMode: 'search' | 'category';
    setSearchMode: (mode: 'search' | 'category') => void;
    query: string;
    setQuery: (q: string) => void;
    category: string;
    setCategory: (cat: string) => void;
    maxResults: number;
    setMaxResults: (n: number) => void;
    scrapeProducts: () => void;
    loading: boolean;
    autoRefresh: boolean;
    setAutoRefresh: (b: boolean) => void;
    lastRefresh: string | null;
    refreshCount: number;
    notificationPermission: NotificationPermission;
    notificationSettings: { enabled: boolean; soundEnabled: boolean };
    setNotificationSettings: (s: any) => void;
    requestNotificationPermission: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
    platforms,
    togglePlatform,
    location,
    setLocation,
    searchMode,
    setSearchMode,
    query,
    setQuery,
    category,
    setCategory,
    maxResults,
    setMaxResults,
    scrapeProducts,
    loading,
    autoRefresh,
    setAutoRefresh,
    lastRefresh,
    refreshCount,
    notificationPermission,
    notificationSettings,
    setNotificationSettings,
    requestNotificationPermission
}) => (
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
                    onChange={e => setLocation(e.target.value)}
                    placeholder="City, State"
                />
            </div>
            <div className="form-group">
                <label>Search Mode</label>
                <select value={searchMode} onChange={e => setSearchMode(e.target.value as 'search' | 'category')}>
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
                        onChange={e => setQuery(e.target.value)}
                        placeholder="iPhone 14"
                    />
                </div>
            ) : (
                <div className="form-group">
                    <label>Category</label>
                    <select value={category} onChange={e => setCategory(e.target.value)}>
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
                    onChange={e => setMaxResults(Number(e.target.value))}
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
                    onChange={e => setAutoRefresh(e.target.checked)}
                />
                Enable Auto-Refresh (1 min)
            </label>
            {lastRefresh && (
                <p className="refresh-info">
                    Last: {new Date(lastRefresh).toLocaleTimeString()}<br />
                    Refresh Count: {refreshCount}
                </p>
            )}
        </section>
        <section className="settings-section">
            <h3>🔔 Notifications</h3>
            {notificationPermission !== 'granted' ? (
                <>
                    <p style={{ fontSize: '13px', color: '#71767b', marginBottom: '12px' }}>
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
                            onChange={e => setNotificationSettings({ ...notificationSettings, enabled: e.target.checked })}
                        />
                        Enable Notifications
                    </label>
                    <label className="checkbox-label">
                        <input
                            type="checkbox"
                            checked={notificationSettings.soundEnabled}
                            onChange={e => setNotificationSettings({ ...notificationSettings, soundEnabled: e.target.checked })}
                        />
                        Play Sound
                    </label>
                    <p style={{ fontSize: '12px', color: '#3fb950', marginTop: '8px' }}>✅ Notifications enabled</p>
                </>
            )}
        </section>
    </aside>
);

export default Sidebar;
