import React from "react";
import type { ReportData } from "@/types";
import { StockListItem } from "./StockListItem";
import { SectorPieChart } from "./SectorPieChart";
import { BrandFooter } from "./BrandFooter";

interface ReportImageProps {
  data: ReportData;
}

export const ReportImage: React.FC<ReportImageProps> = ({ data }) => {
  return (
    <div className="chart-container">
      <div className="h-full flex flex-col" style={{ padding: "32px 36px" }}>
        {/* Header Section */}
        <div style={{ marginBottom: "32px" }}>
          <h1 className="main-title">{data.mainTitle}</h1>
          <h2 className="sub-title">{data.subTitle}</h2>
        </div>

        {/* Main Content Area - 左右布局 */}
        <div className="flex-1 flex" style={{ gap: "36px" }}>
          {/* Left Side - Sector Fan Chart with Manager Photo */}
          <div style={{ width: "400px", flexShrink: 0 }}>
            <SectorPieChart
              holdings={data.holdings}
              managerName={data.managerName}
              managerPhoto={data.managerPhoto}
              width={400}
              height={600}
            />
          </div>

          {/* Right Side - Holdings List */}
          <div className="flex-1">
            <div
              style={{
                background: "rgba(249, 250, 251, 0.5)",
                borderRadius: "16px",
                border: "1px solid rgba(229, 231, 235, 0.6)",
                overflow: "hidden",
                height: "100%"
              }}
            >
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
  );
};
