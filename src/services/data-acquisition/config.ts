/**
 * Data Acquisition System Configuration
 */

import type { DataAcquisitionConfig } from './types';

// 默认配置
const DEFAULT_CONFIG: DataAcquisitionConfig = {
  sec: {
    baseUrl: 'https://data.sec.gov',
    userAgent: 'Investment Chart Generator contact@example.com',
    requestDelay: 100, // 100ms between requests to respect SEC rate limits
  },
  yahoo: {
    baseUrl: 'https://query1.finance.yahoo.com/v8/finance/chart',
    timeout: 10000, // 10 seconds
  },
  cache: {
    type: 'file',
    defaultTTL: 60 * 60 * 1000, // 1 hour default
  },
  logging: {
    level: 'info',
    enableFileLogging: true,
  },
};

/**
 * 获取数据获取系统配置
 */
export function getDataAcquisitionConfig(): DataAcquisitionConfig {
  const config: DataAcquisitionConfig = {
    sec: {
      baseUrl: process.env.SEC_BASE_URL || DEFAULT_CONFIG.sec.baseUrl,
      userAgent: process.env.SEC_USER_AGENT || DEFAULT_CONFIG.sec.userAgent,
      requestDelay: parseInt(process.env.SEC_REQUEST_DELAY || '100'),
    },
    yahoo: {
      apiKey: process.env.YAHOO_API_KEY,
      baseUrl: process.env.YAHOO_BASE_URL || DEFAULT_CONFIG.yahoo.baseUrl,
      timeout: parseInt(process.env.YAHOO_TIMEOUT || '10000'),
    },
    cache: {
      type: (process.env.CACHE_TYPE as 'redis' | 'file' | 'memory') || DEFAULT_CONFIG.cache.type,
      connectionString: process.env.CACHE_CONNECTION_STRING,
      defaultTTL: parseInt(process.env.CACHE_DEFAULT_TTL || '3600000'),
    },
    logging: {
      level: (process.env.LOG_LEVEL as 'debug' | 'info' | 'warn' | 'error') || DEFAULT_CONFIG.logging.level,
      enableFileLogging: process.env.ENABLE_FILE_LOGGING !== 'false',
    },
  };

  return config;
}

/**
 * 验证配置是否有效
 */
export function validateConfig(config: DataAcquisitionConfig): string[] {
  const errors: string[] = [];

  // 验证 SEC 配置
  if (!config.sec.baseUrl) {
    errors.push('SEC base URL is required');
  }
  if (!config.sec.userAgent || !config.sec.userAgent.includes('@')) {
    errors.push('SEC user agent must include a valid email address');
  }
  if (config.sec.requestDelay < 100) {
    errors.push('SEC request delay must be at least 100ms to respect rate limits');
  }

  // 验证 Yahoo Finance 配置
  if (!config.yahoo.baseUrl) {
    errors.push('Yahoo Finance base URL is required');
  }
  if (config.yahoo.timeout < 1000) {
    errors.push('Yahoo Finance timeout must be at least 1000ms');
  }

  // 验证缓存配置
  if (config.cache.type === 'redis' && !config.cache.connectionString) {
    errors.push('Redis connection string is required when using Redis cache');
  }
  if (config.cache.defaultTTL < 1000) {
    errors.push('Cache default TTL must be at least 1000ms');
  }

  return errors;
}

/**
 * 行业分类映射
 */
export const SECTOR_MAPPING = {
  'Technology': '#3b82f6', // Blue
  'Healthcare': '#10b981', // Green
  'Financial Services': '#f59e0b', // Amber
  'Consumer Cyclical': '#ef4444', // Red
  'Communication Services': '#8b5cf6', // Purple
  'Industrials': '#06b6d4', // Cyan
  'Consumer Defensive': '#84cc16', // Lime
  'Energy': '#f97316', // Orange
  'Utilities': '#6366f1', // Indigo
  'Real Estate': '#ec4899', // Pink
  'Materials': '#14b8a6', // Teal
  'Other': '#6b7280', // Gray
} as const;

/**
 * 获取行业颜色
 */
export function getSectorColor(sector: string): string {
  return SECTOR_MAPPING[sector as keyof typeof SECTOR_MAPPING] || SECTOR_MAPPING.Other;
}

/**
 * 获取所有可用的行业颜色
 */
export function getAllSectorColors(): string[] {
  return Object.values(SECTOR_MAPPING);
}

/**
 * 知名基金公司 CIK 映射
 */
export const WELL_KNOWN_FUNDS = {
  'ARK Investment Management': '0001649339',
  'Berkshire Hathaway': '0001067983',
  'Vanguard Group': '0000102909',
  'BlackRock': '0001086364',
  'Fidelity': '0000315066',
  'State Street': '0000093751',
  'T. Rowe Price': '0000916457',
  'Capital Group': '0000811006',
  'JPMorgan Chase': '0000019617',
  'Goldman Sachs': '0000886982',
} as const;

/**
 * 根据基金名称获取 CIK
 */
export function getFundCik(fundName: string): string | null {
  const normalizedName = fundName.toLowerCase();
  
  for (const [name, cik] of Object.entries(WELL_KNOWN_FUNDS)) {
    if (normalizedName.includes(name.toLowerCase()) || 
        name.toLowerCase().includes(normalizedName)) {
      return cik;
    }
  }
  
  return null;
}

/**
 * 环境变量模板
 */
export const ENV_TEMPLATE = `
# Data Acquisition System Configuration

# SEC Configuration
SEC_BASE_URL=https://data.sec.gov
SEC_USER_AGENT=Investment Chart Generator contact@yourcompany.com
SEC_REQUEST_DELAY=100

# Yahoo Finance Configuration
YAHOO_BASE_URL=https://query1.finance.yahoo.com/v8/finance/chart
YAHOO_API_KEY=your_yahoo_api_key_here
YAHOO_TIMEOUT=10000

# Cache Configuration
CACHE_TYPE=file
CACHE_CONNECTION_STRING=redis://localhost:6379
CACHE_DEFAULT_TTL=3600000

# Logging Configuration
LOG_LEVEL=info
ENABLE_FILE_LOGGING=true
`.trim();

/**
 * 生成环境变量文件
 */
export function generateEnvFile(): string {
  return ENV_TEMPLATE;
}