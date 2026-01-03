import React from 'react';

interface FiltersProps {
    minPrice: number;
    setMinPrice: (n: number) => void;
    maxPrice: number;
    setMaxPrice: (n: number) => void;
    sourceFilter: string[];
    setSourceFilter: (s: string[]) => void;
    products: { source: string }[];
}

const Filters: React.FC<FiltersProps> = ({ minPrice, setMinPrice, maxPrice, setMaxPrice, sourceFilter, setSourceFilter, products }) => (
    <div className="filters">
        <div className="form-group">
            <label>Min Price ($)</label>
            <input
                type="number"
                value={minPrice}
                onChange={e => setMinPrice(Number(e.target.value))}
            />
        </div>
        <div className="form-group">
            <label>Max Price ($)</label>
            <input
                type="number"
                value={maxPrice}
                onChange={e => setMaxPrice(Number(e.target.value))}
            />
        </div>
        <div className="form-group">
            <label>Filter by Platform</label>
            <select
                multiple
                value={sourceFilter}
                onChange={e => setSourceFilter(Array.from(e.target.selectedOptions, o => o.value))}
            >
                {Array.from(new Set(products.map(p => p.source))).map(source => (
                    <option key={source} value={source}>{source}</option>
                ))}
            </select>
        </div>
    </div>
);

export default Filters;
