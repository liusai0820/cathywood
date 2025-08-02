import React from 'react'
import type { ReportData } from '@/types'
import { StockListItem } from './StockListItem'
import { ManagerProfile } from './ManagerProfile'
import { BrandFooter } from './BrandFooter'

interface ReportImageProps {
  data: ReportData;
}

export const ReportImage: React.FC<ReportImageProps> = ({ data }) => {
  return (
    <div className="chart-container">
      <div className="h-full flex flex-col" style={{ padding: '32px 36px' }}>
        {/* Header Section */}
        <div style={{ marginBottom: '32px' }}>
          <h1 className="main-title">
            {data.mainTitle}
          </h1>
          <h2 className="sub-title">
            {data.subTitle}
          </h2>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex" style={{ gap: '36px' }}>
          {/* Left Side - Manager Profile */}
          <div style={{ width: '320px', flexShrink: 0 }}>
            <ManagerProfile
              name={data.managerName}
              photoUrl={data.managerPhoto}
              sectorColors={data.sectorColors}
            />
          </div>

          {/* Right Side - Holdings List */}
          <div className="flex-1">
            <div style={{ 
              background: 'rgba(249, 250, 251, 0.5)', 
              borderRadius: '16px',
              border: '1px solid rgba(229, 231, 235, 0.6)',
              overflow: 'hidden'
            }}>
              {data.holdings.map((holding, index) => (
                <StockListItem
                  key={holding.ticker}
                  logoUrl={holding.logo}
                  ticker={holding.ticker}
                  name={holding.name}
                  companyName={holding.companyName}
                  category={holding.category}
                  categoryColor={holding.categoryColor}
                  percentage={holding.percentage}
                  ytdChange={holding.ytdChange}
                  rank={index + 1}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Footer Section */}
        <BrandFooter
          brandLogo={data.brandLogo}
          dataSource={data.dataSource}
          disclaimer={data.disclaimer}
        />
      </div>
    </div>
  )
}