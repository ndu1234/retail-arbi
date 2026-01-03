import React from 'react';

interface TabsProps {
    activeTab: 'listings' | 'profit';
    setActiveTab: (tab: 'listings' | 'profit') => void;
}

const Tabs: React.FC<TabsProps> = ({ activeTab, setActiveTab }) => (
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
);

export default Tabs;
