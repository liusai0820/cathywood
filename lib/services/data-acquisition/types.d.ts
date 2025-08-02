/**
 * Data Acquisition System Type Definitions
 */
import type { ReportData } from '@/types';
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
    topHoldings?: number;
    forceRefresh?: boolean;
    includeManagerPhoto?: boolean;
}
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
export interface ManagerInfo {
    name: string;
    title: string;
    company: string;
    photoUrl?: string;
    bio?: string;
    aum?: number;
}
export interface EnhancedReportData extends ReportData {
    fundCik: string;
    filingDate: string;
    reportDate: string;
    totalAUM: number;
    dataFreshness: {
        sec13f: string;
        stockPrices: string;
        managerInfo: string;
    };
    holdings: EnhancedHolding[];
}
export interface EnhancedHolding {
    cusip: string;
    shares: number;
    marketValue: number;
    sector: string;
    marketCap: number;
    fiftyTwoWeekHigh: number;
    fiftyTwoWeekLow: number;
    logo: string;
    ticker: string;
    name: string;
    companyName: string;
    category: string;
    categoryColor: string;
    percentage: string;
    ytdChange: number;
}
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
export declare const CACHE_TTL: {
    readonly SEC_13F_DATA: number;
    readonly STOCK_PRICES: number;
    readonly MANAGER_INFO: number;
    readonly FUND_METADATA: number;
};
export declare enum DataAcquisitionErrorType {
    SEC_API_ERROR = "SEC_API_ERROR",
    YAHOO_API_ERROR = "YAHOO_API_ERROR",
    DATA_PARSING_ERROR = "DATA_PARSING_ERROR",
    CACHE_ERROR = "CACHE_ERROR",
    VALIDATION_ERROR = "VALIDATION_ERROR",
    RATE_LIMIT_ERROR = "RATE_LIMIT_ERROR"
}
export declare class DataAcquisitionError extends Error {
    type: DataAcquisitionErrorType;
    details?: any | undefined;
    constructor(type: DataAcquisitionErrorType, message: string, details?: any | undefined);
}
export interface ValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
}
export interface RetryConfig {
    maxRetries: number;
    baseDelay: number;
    maxDelay: number;
    backoffFactor: number;
}
export declare const RETRY_CONFIGS: {
    readonly SEC_API: {
        readonly maxRetries: 3;
        readonly baseDelay: 1000;
        readonly maxDelay: 10000;
        readonly backoffFactor: 2;
    };
    readonly YAHOO_API: {
        readonly maxRetries: 5;
        readonly baseDelay: 500;
        readonly maxDelay: 5000;
        readonly backoffFactor: 1.5;
    };
    readonly CACHE: {
        readonly maxRetries: 2;
        readonly baseDelay: 100;
        readonly maxDelay: 1000;
        readonly backoffFactor: 2;
    };
};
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
    integrateData(sec13fData: SEC13FData, stockData: StockData[], managerInfo: ManagerInfo): Promise<EnhancedReportData>;
    assignSectorColors(holdings: Holding[]): string[];
    validateData(data: EnhancedReportData): ValidationResult;
}
//# sourceMappingURL=types.d.ts.map