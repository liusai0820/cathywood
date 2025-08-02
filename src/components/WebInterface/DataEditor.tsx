import React, { useState, useCallback } from 'react';
import type { ReportData } from '@/types';

interface DataEditorProps {
  data: ReportData;
  onChange: (data: ReportData) => void;
  onPreview: () => void;
  onGenerate: () => void;
  isGenerating?: boolean;
}

export const DataEditor: React.FC<DataEditorProps> = ({
  data,
  onChange,
  onPreview,
  onGenerate,
  isGenerating = false
}) => {
  const [jsonData, setJsonData] = useState(JSON.stringify(data, null, 2));
  const [isValid, setIsValid] = useState(true);
  const [error, setError] = useState<string>('');

  const handleJsonChange = useCallback((value: string) => {
    setJsonData(value);
    try {
      const parsed = JSON.parse(value);
      setIsValid(true);
      setError('');
      onChange(parsed);
    } catch (err) {
      setIsValid(false);
      setError(err instanceof Error ? err.message : 'Invalid JSON format');
    }
  }, [onChange]);

  const handleFieldChange = useCallback((field: keyof ReportData, value: any) => {
    const updatedData = { ...data, [field]: value };
    onChange(updatedData);
    setJsonData(JSON.stringify(updatedData, null, 2));
  }, [data, onChange]);

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">数据编辑器</h2>
        <div className="flex gap-2">
          <button
            onClick={onPreview}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
          >
            预览
          </button>
          <button
            onClick={onGenerate}
            disabled={!isValid || isGenerating}
            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {isGenerating ? '生成中...' : '生成图片'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form Editor */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-700">表单编辑</h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              经理姓名
            </label>
            <input
              type="text"
              value={data.managerName}
              onChange={(e) => handleFieldChange('managerName', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              主标题
            </label>
            <input
              type="text"
              value={data.mainTitle}
              onChange={(e) => handleFieldChange('mainTitle', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              副标题
            </label>
            <input
              type="text"
              value={data.subTitle}
              onChange={(e) => handleFieldChange('subTitle', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              数据来源
            </label>
            <textarea
              value={data.dataSource}
              onChange={(e) => handleFieldChange('dataSource', e.target.value)}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              免责声明
            </label>
            <textarea
              value={data.disclaimer}
              onChange={(e) => handleFieldChange('disclaimer', e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* JSON Editor */}
        <div>
          <h3 className="text-lg font-semibold text-gray-700 mb-2">JSON 编辑</h3>
          <div className="relative">
            <textarea
              value={jsonData}
              onChange={(e) => handleJsonChange(e.target.value)}
              className={`w-full h-96 px-3 py-2 border rounded-md font-mono text-sm focus:outline-none focus:ring-2 ${
                isValid 
                  ? 'border-gray-300 focus:ring-blue-500' 
                  : 'border-red-300 focus:ring-red-500'
              }`}
              placeholder="输入 JSON 数据..."
            />
            {!isValid && (
              <div className="mt-2 text-sm text-red-600">
                错误: {error}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};