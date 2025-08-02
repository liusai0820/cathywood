/**
 * Data Acquisition System Utilities
 */
import { RETRY_CONFIGS } from './types';
/**
 * 延迟函数
 */
export function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
/**
 * 指数退避重试装饰器
 */
export async function withRetry(operation, config = RETRY_CONFIGS.SEC_API) {
    let lastError;
    for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
        try {
            return await operation();
        }
        catch (error) {
            lastError = error;
            if (attempt === config.maxRetries) {
                break;
            }
            const delayMs = Math.min(config.baseDelay * Math.pow(config.backoffFactor, attempt), config.maxDelay);
            console.warn(`Attempt ${attempt + 1} failed, retrying in ${delayMs}ms:`, error);
            await delay(delayMs);
        }
    }
    throw lastError;
}
/**
 * 格式化 CIK 号码
 */
export function formatCik(cik) {
    // 移除前导零并确保是10位数字
    const cleaned = cik.replace(/^0+/, '');
    return cleaned.padStart(10, '0');
}
/**
 * 验证 CIK 格式
 */
export function isValidCik(cik) {
    const cleaned = cik.replace(/^0+/, '');
    return /^\d{1,10}$/.test(cleaned);
}
/**
 * 格式化股票代码
 */
export function formatTicker(ticker) {
    return ticker.toUpperCase().trim();
}
/**
 * 验证股票代码格式
 */
export function isValidTicker(ticker) {
    return /^[A-Z]{1,5}$/.test(ticker.toUpperCase());
}
/**
 * 格式化货币金额
 */
export function formatCurrency(amount) {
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
export function formatPercentage(value, decimals = 2) {
    return `${value.toFixed(decimals)}%`;
}
/**
 * 计算持仓比例
 */
export function calculatePercentage(value, total) {
    if (total === 0)
        return 0;
    return (value / total) * 100;
}
/**
 * 安全的 JSON 解析
 */
export function safeJsonParse(json, fallback) {
    try {
        return JSON.parse(json);
    }
    catch {
        return fallback;
    }
}
/**
 * 深度合并对象
 */
export function deepMerge(target, source) {
    const result = { ...target };
    for (const key in source) {
        if (source[key] !== undefined) {
            if (typeof source[key] === 'object' && source[key] !== null && !Array.isArray(source[key])) {
                result[key] = deepMerge(result[key] || {}, source[key]);
            }
            else {
                result[key] = source[key];
            }
        }
    }
    return result;
}
/**
 * 生成缓存键
 */
export function generateCacheKey(prefix, ...parts) {
    return [prefix, ...parts.map(part => part.toLowerCase())].join(':');
}
/**
 * 检查数据是否过期
 */
export function isExpired(timestamp, ttl) {
    return Date.now() - timestamp > ttl;
}
/**
 * 获取时间戳
 */
export function getTimestamp() {
    return Date.now();
}
/**
 * 格式化时间戳为可读字符串
 */
export function formatTimestamp(timestamp) {
    return new Date(timestamp).toISOString();
}
/**
 * 解析日期字符串
 */
export function parseDate(dateString) {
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
export function getYTDDateRange() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1); // January 1st of current year
    return { start, end: now };
}
/**
 * 限制并发请求数量
 */
export class ConcurrencyLimiter {
    constructor(limit) {
        this.limit = limit;
        this.running = 0;
        this.queue = [];
    }
    async execute(operation) {
        return new Promise((resolve, reject) => {
            const run = async () => {
                this.running++;
                try {
                    const result = await operation();
                    resolve(result);
                }
                catch (error) {
                    reject(error);
                }
                finally {
                    this.running--;
                    if (this.queue.length > 0) {
                        const next = this.queue.shift();
                        next();
                    }
                }
            };
            if (this.running < this.limit) {
                run();
            }
            else {
                this.queue.push(run);
            }
        });
    }
}
/**
 * 批处理工具
 */
export function chunk(array, size) {
    const chunks = [];
    for (let i = 0; i < array.length; i += size) {
        chunks.push(array.slice(i, i + size));
    }
    return chunks;
}
/**
 * 去重工具
 */
export function unique(array, keyFn) {
    if (!keyFn) {
        return [...new Set(array)];
    }
    const seen = new Set();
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
export function normalizeCompanyName(name) {
    return name
        .replace(/\b(Inc|Corp|Ltd|LLC|LP|Co)\b\.?/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
}
/**
 * 提取股票代码从公司名称或其他文本
 */
export function extractTicker(text) {
    const match = text.match(/\b([A-Z]{1,5})\b/);
    return match ? match[1] : null;
}
/**
 * 验证 URL 格式
 */
export function isValidUrl(url) {
    try {
        new URL(url);
        return true;
    }
    catch {
        return false;
    }
}
/**
 * 创建用户代理字符串
 */
export function createUserAgent(appName, version, contact) {
    return `${appName}/${version} (${contact})`;
}
/**
 * HTTP 状态码检查
 */
export function isSuccessStatus(status) {
    return status >= 200 && status < 300;
}
export function isRetryableStatus(status) {
    return status >= 500 || status === 429; // Server errors or rate limiting
}
/**
 * 错误信息提取
 */
export function extractErrorMessage(error) {
    if (error instanceof Error) {
        return error.message;
    }
    if (typeof error === 'string') {
        return error;
    }
    return 'Unknown error occurred';
}
//# sourceMappingURL=utils.js.map