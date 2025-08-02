import React, { useState, useCallback, useRef } from 'react';
import { useAuth } from './AuthProvider';
import { DataAcquisitionPanel } from './DataAcquisitionPanel';
import { HoldingsReport } from '@/components/HoldingsReport';
import type { ReportData, Holding } from '@/types';
import { toPng } from 'html-to-image';

// Import assets directly to get correct paths from the bundler
import tslaLogo from '/assets/logos/TSLA.png';
import coinLogo from '/assets/logos/COIN.png';
import rblxLogo from '/assets/logos/RBLX.png';
import rokuLogo from '/assets/logos/ROKU.png';
import crspLogo from '/assets/logos/CRSP.png';
import hoodLogo from '/assets/logos/HOOD.png';
import crclLogo from '/assets/logos/CRCL.png';
import shopLogo from '/assets/logos/SHOP.png';
import temLogo from '/assets/logos/TEM.png';
import pltrLogo from '/assets/logos/PLTR.png';

const defaultData: ReportData = {
  managerName: "Cathie Wood",
  managerPhoto: "/assets/photos/cathie.png",
  mainTitle: "木頭姐十大持倉股大公開！",
  subTitle: "最勁年內已升逾597%",
  brandLogo: "/assets/brand/logo.png",
  dataSource: "持仓数据截至2025年07月21日",
  disclaimer: "本图表由 [你的名字或应用名称] 生成。所有数据仅供参考，不构成任何投资建议或财务意见。过往表现不预示未来回报，市场有风险，投资需谨慎。",
  holdings: [
    { logo: tslaLogo, ticker: "TSLA", name: "特斯拉", companyName: "Tesla Inc", category: "新能源車", brandColor: "#CC0000", percentage: "9.71%", ytdChange: -18.66 },
    { logo: coinLogo, ticker: "COIN", name: "Coinbase", companyName: "Coinbase Global", category: "加密貨幣概念", brandColor: "#0052FF", percentage: "8.92%", ytdChange: 66.58 },
    { logo: rblxLogo, ticker: "RBLX", name: "Roblox", companyName: "Roblox Corp", category: "AI應用軟件", brandColor: "#00A2FF", percentage: "6.89%", ytdChange: 115.17 },
    { logo: rokuLogo, ticker: "ROKU", name: "Roku", companyName: "Roku Inc", category: "流媒體", brandColor: "#6F2D91", percentage: "6.76%", ytdChange: 23.34 },
    { logo: crspLogo, ticker: "CRSP", name: "CRISPR", companyName: "CRISPR Thera", category: "AI醫療", brandColor: "#009A44", percentage: "6.16%", ytdChange: 65.98 },
    { logo: hoodLogo, ticker: "HOOD", name: "Robinhood", companyName: "Robinhood Markets", category: "加密貨幣概念", brandColor: "#00C805", percentage: "5.20%", ytdChange: 180.03 },
    { logo: crclLogo, ticker: "CRCL", name: "Circle", companyName: "Circle Internet", category: "加密貨幣概念", brandColor: "#7F5AF0", percentage: "5.12%", ytdChange: 597.10 },
    { logo: shopLogo, ticker: "SHOP", name: "Shopify", companyName: "Shopify Inc", category: "AI應用軟件", brandColor: "#96BF48", percentage: "4.71%", ytdChange: 20.78 },
    { logo: temLogo, ticker: "TEM", name: "Tempus AI", companyName: "Tempus AI Inc", category: "AI醫療", brandColor: "#25272A", percentage: "4.40%", ytdChange: 71.83 },
    { logo: pltrLogo, ticker: "PLTR", name: "Palantir", companyName: "Palantir Technologies", category: "AI應用軟件", brandColor: "#1C1E22", percentage: "4.27%", ytdChange: 100.70 },
  ]
};

export const Dashboard: React.FC = () => {
  const { user, logout, hasPermission } = useAuth();
  const [data, setData] = useState<ReportData>(defaultData);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const reportRef = useRef<HTMLDivElement>(null);

  const handleDataUpdate = useCallback((newHoldings: Holding[], managerName: string) => {
    setData(prevData => ({
      ...prevData,
      holdings: newHoldings,
      managerName: managerName,
      managerPhoto: managerName === 'Cathie Wood' ? '/assets/photos/cathie.png' : undefined
    }));
    setStatusMessage('数据已更新，图表已刷新。');
    setTimeout(() => setStatusMessage(''), 4000);
  }, []);

  const handleExport = useCallback(() => {
    if (reportRef.current === null) {
      return;
    }

    setStatusMessage('正在生成高清图片，请稍候...');

    toPng(reportRef.current, { 
      cacheBust: true, 
      pixelRatio: 5, // Increased pixel ratio for ultra-high resolution
      width: reportDimensions.width,
      height: reportDimensions.height,
    })
      .then((dataUrl) => {
        const managerName = data.managerName.replace(/\s+/g, '-');
        const date = new Date().toISOString().split('T')[0];
        const fileName = `Report-${managerName}-${date}.png`;

        const link = document.createElement('a');
        link.download = fileName;
        link.href = dataUrl;
        link.click();
        setStatusMessage('图片导出成功！');
        setTimeout(() => setStatusMessage(''), 4000);
      })
      .catch((err) => {
        console.error('oops, something went wrong!', err);
        setStatusMessage('图片导出失败，请重试。');
        setTimeout(() => setStatusMessage(''), 4000);
      });
  }, [reportRef, data.managerName]);

  const [generationHistory] = useState<string[]>(['report_2025-08-01.png', 'report_2025-07-31.png']);

  // --- Define dimensions for robust scaling ---
  const reportDimensions = { width: 1080, height: 1728 };
  const previewScale = 0.5; // Adjust this to control preview size
  const previewViewportStyle = {
    width: `${reportDimensions.width * previewScale}px`,
    height: `${reportDimensions.height * previewScale}px`,
    overflow: 'hidden',
    border: '1px solid #e2e8f0', // Added border
    backgroundColor: '#f8fafc', // Added background color
  };
  const previewTransformStyle = {
    transform: `scale(${previewScale})`,
    transformOrigin: 'top left',
  };

  return (
    <div className="min-h-screen bg-slate-100 font-sans">
      <header className="bg-white shadow-sm sticky top-0 z-20">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3">
            <h1 className="text-xl font-bold text-slate-800">投资图表生成器</h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-slate-600 hidden md:block">欢迎, {user?.username} ({user?.role})</span>
              <button onClick={logout} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors">退出</button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-screen-2xl mx-auto p-4 sm:p-6 lg:p-8">
        {statusMessage && <div className="mb-6 p-3 rounded-md bg-blue-100 text-blue-800 text-sm shadow-sm">{statusMessage}</div>}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-8">
            {hasPermission('write') && (
              <div className="bg-white rounded-xl shadow-md">
                <div className="p-6 border-b border-slate-200"><h2 className="text-lg font-semibold text-slate-800">数据获取</h2></div>
                <div className="p-6"><DataAcquisitionPanel onDataGenerated={handleDataUpdate} /></div>
              </div>
            )}
            <div className="bg-white rounded-xl shadow-md">
              <div className="p-6 border-b border-slate-200"><h3 className="text-lg font-semibold text-slate-800">生成历史</h3></div>
              <div className="p-6 space-y-3">
                {generationHistory.map((filename, index) => (
                  <div key={index} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                    <span className="text-sm font-medium text-slate-700">{filename}</span>
                    {hasPermission('delete') && <button className="text-xs text-red-500 hover:text-red-700">删除</button>}
                  </div>
                ))
              }
              </div>
            </div>
          </div>
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-md p-6 sticky top-24">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-slate-800">实时预览</h2>
                <button onClick={handleExport} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors">导出图片</button>
              </div>
              <div className="w-full flex items-center justify-center bg-slate-50 rounded-lg p-4">
                {data.holdings.length > 0 ? (
                  // The robust "Viewport Scaling" container
                  <div style={previewViewportStyle}>
                    <div style={previewTransformStyle}>
                      <HoldingsReport ref={reportRef} key={JSON.stringify(data)} data={data} />
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-slate-500 h-96 flex flex-col justify-center">
                    <p>暂无数据</p>
                    <p className="text-sm">请先在左侧获取数据</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
