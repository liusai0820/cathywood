import React, { forwardRef } from 'react';
import { SectorPieChart } from './SectorPieChart';
import { StockListItem } from './StockListItem';
import { BrandFooter } from './BrandFooter';
import type { ReportData } from '@/types';

/**
 * A complete, self-contained, and professionally designed report component.
 * Final definitive version using a 1080x1728 (5:8) canvas to match the reference aspect ratio.
 */
export const HoldingsReport = forwardRef<HTMLDivElement, { data: ReportData }>(({ data }, ref) => {
  const {
    mainTitle,
    subTitle,
    holdings,
    managerName,
    managerPhoto,
    brandLogo,
    dataSource,
    disclaimer,
  } = data;

  const fundName = `${managerName.split(' ')[0]}'s Fund`;

  const sortedHoldings = [...holdings].sort((a, b) => {
    const percentageA = parseFloat(a.percentage.replace('%', ''));
    const percentageB = parseFloat(b.percentage.replace('%', ''));
    return percentageB - percentageA;
  });

  return (
    <div 
      ref={ref}
      className="w-[1080px] h-[1728px] bg-white rounded-3xl shadow-2xl p-16 flex flex-col relative overflow-hidden font-sans"
      id="holdings-report"
    >
      <header className="flex-shrink-0 z-10">
        <h1 className="text-6xl font-extrabold text-slate-800 leading-tight">{mainTitle}</h1>
        <h2 className="text-8xl font-extrabold text-orange-500 mt-4">{subTitle}</h2>
      </header>

      <main className="flex-grow relative grid grid-cols-5 gap-x-12 mt-16">
        <div className="relative h-full col-span-2">
          <div className="absolute top-1/2 w-[900px] h-[900px] transform -translate-y-1/2 -translate-x-[55%]">
            <SectorPieChart
              holdings={sortedHoldings}
              managerName={managerName}
              managerPhoto={managerPhoto}
              fundName={fundName}
              width={900}
              height={900}
            />
          </div>
        </div>
        <div className="flex flex-col justify-center col-span-3">
          <div className="flex text-sm font-semibold text-slate-500 px-4 pb-2 border-b border-slate-200">
            <div className="flex-grow">持仓公司</div>
            <div className="w-32 text-left">持仓比例</div>
            <div className="w-32 text-left">今年以来表现</div>
          </div>
          <div className="space-y-6 mt-4">
            {sortedHoldings.map((holding, index) => (
              <StockListItem
                key={holding.ticker}
                rank={index + 1}
                {...holding}
              />
            ))}
          </div>
        </div>
      </main>

      <footer className="flex-shrink-0 mt-auto z-10">
        <div className="pt-8 border-t border-slate-200">
          <BrandFooter
            logoUrl={brandLogo}
            dataSource={dataSource}
            disclaimer={disclaimer}
          />
        </div>
      </footer>
    </div>
  );
});
