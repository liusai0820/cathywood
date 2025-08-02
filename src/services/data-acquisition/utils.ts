/**
 * Data Acquisition System Utilities
 */

import type { RetryConfig } from './types';
import { RETRY_CONFIGS } from './types';

/**
 * 延迟函数
 */
export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 指数退避重试装饰器
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  config: RetryConfig = RETRY_CONFIGS.SEC_API
): Promise<T> {
  let lastError: Error;
  
  for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;
      
      if (attempt === config.maxRetries) {
        break;
      }
      
      const delayMs = Math.min(
        config.baseDelay * Math.pow(config.backoffFactor, attempt),
        config.maxDelay
      );
      
      console.warn(`Attempt ${attempt + 1} failed, retrying in ${delayMs}ms:`, error);
      await delay(delayMs);
    }
  }
  
  throw lastError!;
}

/**
 * 格式化 CIK 号码
 */
export function formatCik(cik: string): string {
  // 移除前导零并确保是10位数字
  const cleaned = cik.replace(/^0+/, '');
  return cleaned.padStart(10, '0');
}

/**
 * 验证 CIK 格式
 */
export function isValidCik(cik: string): boolean {
  const cleaned = cik.replace(/^0+/, '');
  return /^\d{1,10}$/.test(cleaned);
}

/**
 * 格式化股票代码
 */
export function formatTicker(ticker: string): string {
  return ticker.toUpperCase().trim();
}

/**
 * 验证股票代码格式
 */
export function isValidTicker(ticker: string): boolean {
  return /^[A-Z]{1,5}$/.test(ticker.toUpperCase());
}

/**
 * 格式化货币金额
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * 格式化百分比
 */
export function formatPercentage(value: number, decimals: number = 2): string {
  return `${value.toFixed(decimals)}%`;
}

/**
 * 计算持仓比例
 */
export function calculatePercentage(value: number, total: number): number {
  if (total === 0) return 0;
  return (value / total) * 100;
}

/**
 * 安全的 JSON 解析
 */
export function safeJsonParse<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json);
  } catch {
    return fallback;
  }
}

/**
 * 深度合并对象
 */
export function deepMerge<T extends Record<string, any>>(target: T, source: Partial<T>): T {
  const result = { ...target };
  
  for (const key in source) {
    if (source[key] !== undefined) {
      if (typeof source[key] === 'object' && source[key] !== null && !Array.isArray(source[key])) {
        result[key] = deepMerge(result[key] || {} as any, source[key] as any);
      } else {
        result[key] = source[key] as T[Extract<keyof T, string>];
      }
    }
  }
  
  return result;
}

/**
 * 生成缓存键
 */
export function generateCacheKey(prefix: string, ...parts: string[]): string {
  return [prefix, ...parts.map(part => part.toLowerCase())].join(':');
}

/**
 * 检查数据是否过期
 */
export function isExpired(timestamp: number, ttl: number): boolean {
  return Date.now() - timestamp > ttl;
}

/**
 * 获取时间戳
 */
export function getTimestamp(): number {
  return Date.now();
}

/**
 * 格式化时间戳为可读字符串
 */
export function formatTimestamp(timestamp: number): string {
  return new Date(timestamp).toISOString();
}

/**
 * 解析日期字符串
 */
export function parseDate(dateString: string): Date {
  // 处理常见的日期格式
  const formats = [
    /^\d{4}-\d{2}-\d{2}$/, // YYYY-MM-DD
    /^\d{2}\/\d{2}\/\d{4}$/, // MM/DD/YYYY
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/, // ISO format
  ];
  
  for (const format of formats) {
    if (format.test(dateString)) {
      const date = new Date(dateString);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }
  }
  
  throw new Error(`Invalid date format: ${dateString}`);
}

/**
 * 计算年初至今的日期范围
 */
export function getYTDDateRange(): { start: Date; end: Date } {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1); // January 1st of current year
  return { start, end: now };
}

/**
 * 限制并发请求数量
 */
export class ConcurrencyLimiter {
  private running = 0;
  private queue: Array<() => void> = [];

  constructor(private limit: number) {}

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      const run = async () => {
        this.running++;
        try {
          const result = await operation();
          resolve(result);
        } catch (error) {
          reject(error);
        } finally {
          this.running--;
          if (this.queue.length > 0) {
            const next = this.queue.shift()!;
            next();
          }
        }
      };

      if (this.running < this.limit) {
        run();
      } else {
        this.queue.push(run);
      }
    });
  }
}

/**
 * 批处理工具
 */
export function chunk<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

/**
 * 去重工具
 */
export function unique<T>(array: T[], keyFn?: (item: T) => string): T[] {
  if (!keyFn) {
    return [...new Set(array)];
  }
  
  const seen = new Set<string>();
  return array.filter(item => {
    const key = keyFn(item);
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

/**
 * 清理和标准化公司名称
 */
export function normalizeCompanyName(name: string): string {
  return name
    .replace(/\b(Inc|Corp|Ltd|LLC|LP|Co)\b\.?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 提取股票代码从公司名称或其他文本
 */
export function extractTicker(text: string): string | null {
  const match = text.match(/\b([A-Z]{1,5})\b/);
  return match ? match[1] : null;
}

/**
 * 验证 URL 格式
 */
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * 创建用户代理字符串
 */
export function createUserAgent(appName: string, version: string, contact: string): string {
  return `${appName}/${version} (${contact})`;
}

/**
 * HTTP 状态码检查
 */
export function isSuccessStatus(status: number): boolean {
  return status >= 200 && status < 300;
}

export function isRetryableStatus(status: number): boolean {
  return status >= 500 || status === 429; // Server errors or rate limiting
}

/**
 * 错误信息提取
 */
export function extractErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'Unknown error occurred';
}