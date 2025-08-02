/**
 * Data Acquisition System Utilities
 */
import type { RetryConfig } from './types';
/**
 * 延迟函数
 */
export declare function delay(ms: number): Promise<void>;
/**
 * 指数退避重试装饰器
 */
export declare function withRetry<T>(operation: () => Promise<T>, config?: RetryConfig): Promise<T>;
/**
 * 格式化 CIK 号码
 */
export declare function formatCik(cik: string): string;
/**
 * 验证 CIK 格式
 */
export declare function isValidCik(cik: string): boolean;
/**
 * 格式化股票代码
 */
export declare function formatTicker(ticker: string): string;
/**
 * 验证股票代码格式
 */
export declare function isValidTicker(ticker: string): boolean;
/**
 * 格式化货币金额
 */
export declare function formatCurrency(amount: number): string;
/**
 * 格式化百分比
 */
export declare function formatPercentage(value: number, decimals?: number): string;
/**
 * 计算持仓比例
 */
export declare function calculatePercentage(value: number, total: number): number;
/**
 * 安全的 JSON 解析
 */
export declare function safeJsonParse<T>(json: string, fallback: T): T;
/**
 * 深度合并对象
 */
export declare function deepMerge<T extends Record<string, any>>(target: T, source: Partial<T>): T;
/**
 * 生成缓存键
 */
export declare function generateCacheKey(prefix: string, ...parts: string[]): string;
/**
 * 检查数据是否过期
 */
export declare function isExpired(timestamp: number, ttl: number): boolean;
/**
 * 获取时间戳
 */
export declare function getTimestamp(): number;
/**
 * 格式化时间戳为可读字符串
 */
export declare function formatTimestamp(timestamp: number): string;
/**
 * 解析日期字符串
 */
export declare function parseDate(dateString: string): Date;
/**
 * 计算年初至今的日期范围
 */
export declare function getYTDDateRange(): {
    start: Date;
    end: Date;
};
/**
 * 限制并发请求数量
 */
export declare class ConcurrencyLimiter {
    private limit;
    private running;
    private queue;
    constructor(limit: number);
    execute<T>(operation: () => Promise<T>): Promise<T>;
}
/**
 * 批处理工具
 */
export declare function chunk<T>(array: T[], size: number): T[][];
/**
 * 去重工具
 */
export declare function unique<T>(array: T[], keyFn?: (item: T) => string): T[];
/**
 * 清理和标准化公司名称
 */
export declare function normalizeCompanyName(name: string): string;
/**
 * 提取股票代码从公司名称或其他文本
 */
export declare function extractTicker(text: string): string | null;
/**
 * 验证 URL 格式
 */
export declare function isValidUrl(url: string): boolean;
/**
 * 创建用户代理字符串
 */
export declare function createUserAgent(appName: string, version: string, contact: string): string;
/**
 * HTTP 状态码检查
 */
export declare function isSuccessStatus(status: number): boolean;
export declare function isRetryableStatus(status: number): boolean;
/**
 * 错误信息提取
 */
export declare function extractErrorMessage(error: unknown): string;
//# sourceMappingURL=utils.d.ts.map