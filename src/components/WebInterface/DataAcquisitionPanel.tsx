import React, { useState, useCallback } from 'react';
import { useAuth } from './AuthProvider';
import { handleDataAcquisitionRequest } from '@/api/data-acquisition';

interface DataAcquisitionPanelProps {
  onDataGenerated: (data: any) => void;
}

export const DataAcquisitionPanel: React.FC<DataAcquisitionPanelProps> = ({
  onDataGenerated
}) => {
  const { hasPermission } = useAuth();
  const [fundCik, setFundCik] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [status, setStatus] = useState<string>('');
  const [topHoldings, setTopHoldings] = useState(10);

  // 知名基金列表
  const knownFunds = [
    { name: 'ARK Investment Management (Cathie Wood)', cik: '0001649339' },
    { name: 'Berkshire Hathaway (Warren Buffett)', cik: '0001067983' },
    { name: 'Vanguard Group', cik: '0000102909' },
    { name: 'BlackRock', cik: '0001086364' },
    { name: 'Fidelity', cik: '0000315066' },
  ];

  const handleGenerate = useCallback(async () => {
    if (!hasPermission('generate')) {
      setStatus('您没有生成数据的权限');
      return;
    }

    if (!fundCik.trim()) {
      setStatus('请输入基金CIK号码');
      return;
    }

    setIsGenerating(true);
    setStatus('正在获取SEC 13F数据...');

    try {
      // 调用数据获取API
      const result = await handleDataAcquisitionRequest({
        fundCik: fundCik.trim(),
        topHoldings,
        forceRefresh: true,
        includeManagerPhoto: true,
      });

      if (!result.success) {
        throw new Error(result.error || '数据获取失败');
      }

      setStatus('数据整合完成！');
      onDataGenerated(result.data!);
      
      const statusMessage = result.cached 
        ? `数据获取成功！使用缓存数据，包含${result.data!.holdings.length}个持仓`
        : `数据获取成功！实时获取${result.data!.holdings.length}个持仓数据`;
      
      setStatus(statusMessage);

    } catch (error) {
      console.error('Data acquisition error:', error);
      setStatus(`数据获取失败: ${error instanceof Error ? error.message : '未知错误'}`);
    } finally {
      setIsGenerating(false);
      setTimeout(() => setStatus(''), 5000);
    }
  }, [fundCik, topHoldings, hasPermission, onDataGenerated]);



  const handleQuickSelect = (cik: string) => {
    setFundCik(cik);
  };

  if (!hasPermission('write')) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h3 className="text-lg font-semibold text-gray-700 mb-4">数据获取</h3>
        <p className="text-gray-600">您没有数据获取权限</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h3 className="text-lg font-semibold text-gray-700 mb-4">自动数据获取</h3>
      
      {/* 快速选择 */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          快速选择知名基金
        </label>
        <div className="grid grid-cols-1 gap-2">
          {knownFunds.map((fund) => (
            <button
              key={fund.cik}
              onClick={() => handleQuickSelect(fund.cik)}
              className="text-left px-3 py-2 text-sm bg-gray-50 hover:bg-gray-100 rounded border transition-colors"
            >
              <div className="font-medium">{fund.name}</div>
              <div className="text-gray-500 text-xs">CIK: {fund.cik}</div>
            </button>
          ))}
        </div>
      </div>

      {/* CIK输入 */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          基金CIK号码
        </label>
        <input
          type="text"
          value={fundCik}
          onChange={(e) => setFundCik(e.target.value)}
          placeholder="例如: 0001649339"
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <p className="text-xs text-gray-500 mt-1">
          CIK是SEC分配给每个基金的唯一标识符
        </p>
      </div>

      {/* 持仓数量设置 */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          显示持仓数量
        </label>
        <select
          value={topHoldings}
          onChange={(e) => setTopHoldings(parseInt(e.target.value))}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value={5}>前5大持仓</option>
          <option value={10}>前10大持仓</option>
          <option value={15}>前15大持仓</option>
          <option value={20}>前20大持仓</option>
        </select>
      </div>

      {/* 生成按钮 */}
      <button
        onClick={handleGenerate}
        disabled={isGenerating || !fundCik.trim()}
        className="w-full px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
      >
        {isGenerating ? '正在获取数据...' : '获取最新数据'}
      </button>

      {/* 状态显示 */}
      {status && (
        <div className={`mt-4 p-3 rounded-md text-sm ${
          status.includes('成功') 
            ? 'bg-green-100 text-green-800' 
            : status.includes('失败') || status.includes('权限')
            ? 'bg-red-100 text-red-800'
            : 'bg-blue-100 text-blue-800'
        }`}>
          {status}
        </div>
      )}

      {/* 说明 */}
      <div className="mt-4 p-3 bg-gray-50 rounded-md">
        <h4 className="text-sm font-medium text-gray-700 mb-2">功能说明</h4>
        <ul className="text-xs text-gray-600 space-y-1">
          <li>• 自动从SEC EDGAR获取最新13F报告</li>
          <li>• 从Yahoo Finance获取股票表现数据</li>
          <li>• 自动计算持仓比例和YTD涨跌幅</li>
          <li>• 生成标准化的投资图表数据</li>
        </ul>
      </div>
    </div>
  );
};