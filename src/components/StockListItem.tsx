import React from 'react';
import type { Holding } from '@/types';

/**
 * Renders a single row in the holdings list.
 * Final definitive version with robust alignment and spacing.
 */
export const StockListItem: React.FC<Holding & { rank: number }> = ({
  logo,
  ticker,
  companyName,
  category,
  brandColor,
  percentage,
  ytdChange,
  rank,
}) => {
  const isPositive = ytdChange >= 0;
  const ytdChangeText = `${isPositive ? '+' : ''}${ytdChange.toFixed(2)}%`;

  return (
    <div className="flex items-center py-3 border-b border-dashed border-slate-200 last:border-none">
      {/* Column 1: Rank */}
      <div className="w-12 text-slate-500 font-medium text-base flex-shrink-0 text-center">{rank}</div>

      {/* Column 2: Company Info */}
      <div className="flex-grow flex items-center gap-4">
        <div className="w-11 h-11 flex-shrink-0">
          <img 
            src={logo} 
            alt={`${ticker} logo`}
            className="w-full h-full object-contain"
            onError={(e) => {
              e.currentTarget.outerHTML = `<div class="w-11 h-11 bg-slate-100 rounded-full flex items-center justify-center text-sm font-bold text-slate-500">${ticker}</div>`;
            }}
          />
        </div>
        
        {/* Vertical container for precise alignment */}
        <div>
          <span 
            className="text-xs font-semibold text-white px-2 py-0.5 rounded-full whitespace-nowrap"
            style={{ backgroundColor: brandColor }}
          >
            {category}
          </span>
          <div className="font-bold text-2xl text-slate-900 whitespace-nowrap leading-tight mt-1">{ticker}</div>
          <div className="text-base text-slate-500 whitespace-nowrap leading-tight">{companyName}</div>
        </div>
      </div>

      {/* Column 3: Percentage (Left Aligned) */}
      <div className="w-32 text-left font-bold text-2xl text-slate-900 tracking-tighter flex-shrink-0">{percentage}</div>

      {/* Column 4: YTD Change (Left Aligned) */}
      <div className={`w-32 text-left font-semibold text-2xl ${isPositive ? 'text-green-600' : 'text-red-600'} flex-shrink-0`}>
        {ytdChangeText}
      </div>
    </div>
  );
};