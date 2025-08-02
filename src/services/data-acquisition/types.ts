/**
 * Data Acquisition System Type Definitions
 */

import type { ReportData } from '@/types';

// ============================================================================
// Configuration Types
// ============================================================================

export interface DataAcquisitionConfig {
  sec: {
    baseUrl: string;
    userAgent: string;
    requestDelay: number;
  };
  yahoo: {
    apiKey?: string;
    baseUrl: string;
    timeout: number;
  };
  cache: {
    type: 'redis' | 'file' | 'memory';
    connectionString?: string;
    defaultTTL: number;
  };
  logging: {
    level: 'debug' | 'info' | 'warn' | 'error';
    enableFileLogging: boolean;
  };
}

export interface GenerationOptions {
  topHoldings?: number; // 默认 10
  forceRefresh?: boolean; // 强制刷新数据
  includeManagerPhoto?: boolean; // 包含经理照片
}

// ============================================================================
// SEC 13F Data Types
// ============================================================================

export interface SEC13FData {
  filingDate: string;
  reportDate: string;
  fundName: string;
  cik: string;
  holdings: Holding[];
  totalValue: number;
}

export interface Holding {
  cusip: string;
  ticker: string;
  companyName: string;
  shares: number;
  marketValue: number;
  percentage: number;
}

export interface FundInfo {
  cik: string;
  name: string;
  sic: string;
  sicDescription: string;
  ownerOrg: string;
  stateOfIncorporation: string;
  fiscalYearEnd: string;
}

// ============================================================================
// Yahoo Finance Data Types
// ============================================================================

export interface StockData {
  ticker: string;
  currentPrice: number;
  ytdChange: number;
  ytdChangePercent: number;
  fiftyTwoWeekHigh: number;
  fiftyTwoWeekLow: number;
  marketCap: number;
  sector: string;
}

export interface PerformanceData {
  ytdReturn: number;
  oneMonthReturn: number;
  threeMonthReturn: number;
  oneYearReturn: number;
}

// ============================================================================
// Fund Manager Data Types
// ============================================================================

export interface ManagerInfo {
  name: string;
  title: string;
  company: string;
  photoUrl?: string;
  bio?: string;
  aum?: number; // Assets Under Management
}

// ============================================================================
// Enhanced Report Data Types
// ============================================================================

export interface EnhancedReportData extends ReportData {
  // 新增字段
  fundCik: string;
  filingDate: string;
  reportDate: string;
  totalAUM: number;
  dataFreshness: {
    sec13f: string; // 最后更新时间
    stockPrices: string;
    managerInfo: string;
  };
  
  // 增强的持仓信息
  holdings: EnhancedHolding[];
}

export interface EnhancedHolding {
  // SEC 13F 数据
  cusip: string;
  shares: number;
  marketValue: number;
  
  // Yahoo Finance 数据
  sector: string;
  marketCap: number;
  fiftyTwoWeekHigh: number;
  fiftyTwoWeekLow: number;
  
  // 原有 ReportData 字段
  logo: string;
  ticker: string;
  name: string;
  companyName: string;
  category: string;
  categoryColor: string;
  percentage: string;
  ytdChange: number;
}

// ============================================================================
// Cache Types
// ============================================================================

export interface CachedFundData {
  fundCik: string;
  data: EnhancedReportData;
  timestamp: number;
  expiresAt: number;
}

export interface CacheService {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttl?: number): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
  isExpired(key: string): Promise<boolean>;
}

// 缓存策略
export const CACHE_TTL = {
  SEC_13F_DATA: 90 * 24 * 60 * 60 * 1000, // 90天
  STOCK_PRICES: 60 * 60 * 1000, // 1小时
  MANAGER_INFO: 30 * 24 * 60 * 60 * 1000, // 30天
  FUND_METADATA: 7 * 24 * 60 * 60 * 1000, // 7天
} as const;

// ============================================================================
// Error Types
// ============================================================================

export enum DataAcquisitionErrorType {
  SEC_API_ERROR = 'SEC_API_ERROR',
  YAHOO_API_ERROR = 'YAHOO_API_ERROR',
  DATA_PARSING_ERROR = 'DATA_PARSING_ERROR',
  CACHE_ERROR = 'CACHE_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  RATE_LIMIT_ERROR = 'RATE_LIMIT_ERROR'
}

export class DataAcquisitionError extends Error {
  constructor(
    public type: DataAcquisitionErrorType,
    message: string,
    public details?: any
  ) {
    super(message);
    this.name = 'DataAcquisitionError';
  }
}

// ============================================================================
// Validation Types
// ============================================================================

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

// ============================================================================
// Retry Configuration
// ============================================================================

export interface RetryConfig {
  maxRetries: number;
  baseDelay: number; // 毫秒
  maxDelay: number;
  backoffFactor: number;
}

export const RETRY_CONFIGS = {
  SEC_API: { maxRetries: 3, baseDelay: 1000, maxDelay: 10000, backoffFactor: 2 },
  YAHOO_API: { maxRetries: 5, baseDelay: 500, maxDelay: 5000, backoffFactor: 1.5 },
  CACHE: { maxRetries: 2, baseDelay: 100, maxDelay: 1000, backoffFactor: 2 }
} as const;

// ============================================================================
// Service Interfaces
// ============================================================================

export interface DataAcquisitionController {
  generateReport(fundCik: string, options?: GenerationOptions): Promise<EnhancedReportData>;
  updateFundData(fundCik: string): Promise<void>;
  getCachedData(fundCik: string): Promise<CachedFundData | null>;
  clearCache(fundCik?: string): Promise<void>;
}

export interface SEC13FService {
  getLatest13F(cik: string): Promise<SEC13FData>;
  parseHoldings(filingData: string): Promise<Holding[]>;
  getFundInfo(cik: string): Promise<FundInfo>;
}

export interface YahooFinanceService {
  getStockData(tickers: string[]): Promise<StockData[]>;
  getYTDPerformance(ticker: string): Promise<PerformanceData>;
  getCurrentPrice(ticker: string): Promise<number>;
}

export interface FundManagerService {
  getManagerInfo(fundName: string, cik: string): Promise<ManagerInfo>;
  getManagerPhoto(managerName: string): Promise<string | null>;
}

export interface DataIntegrationService {
  integrateData(
    sec13fData: SEC13FData,
    stockData: StockData[],
    managerInfo: ManagerInfo
  ): Promise<EnhancedReportData>;
  
  assignSectorColors(holdings: Holding[]): string[];
  validateData(data: EnhancedReportData): ValidationResult;
}