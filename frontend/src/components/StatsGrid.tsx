import React from 'react';

interface StatsGridProps {
    stats: { total: number; avgPrice: number; minPrice: number; maxPrice: number };
    newListingsCount: number;
}

const StatsGrid: React.FC<StatsGridProps> = ({ stats, newListingsCount }) => (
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
);

export default StatsGrid;
