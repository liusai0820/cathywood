import React from 'react';

interface BrandFooterProps {
  logoUrl: string;
  dataSource: string;
  disclaimer: string;
}

export const BrandFooter: React.FC<BrandFooterProps> = ({ dataSource, disclaimer }) => {
  const generationDate = new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="flex items-start justify-between text-slate-500 text-sm">
      <div className="flex-shrink-0">
        <div className="font-bold text-lg text-slate-800">[你的应用名称]</div>
      </div>
      <div className="flex-grow ml-6 text-xs leading-relaxed">
        <p><span className="font-semibold">数据时间:</span> {dataSource}</p>
        <p className="mt-1"><span className="font-semibold">免责声明:</span> {disclaimer}</p>
      </div>
      <div className="flex-shrink-0 text-right text-xs">
        <p className="font-semibold">生成于</p>
        <p>{generationDate}</p>
      </div>
    </div>
  );
};
