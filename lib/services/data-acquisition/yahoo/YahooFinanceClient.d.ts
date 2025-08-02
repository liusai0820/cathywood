/**
 * Yahoo Finance API Client
 */
import type { DataAcquisitionConfig, StockData, PerformanceData } from '../types';
export interface YahooQuoteResponse {
    chart: {
        result: Array<{
            meta: {
                currency: string;
                symbol: string;
                exchangeName: string;
                instrumentType: string;
                firstTradeDate: number;
                regularMarketTime: number;
                gmtoffset: number;
                timezone: string;
                exchangeTimezoneName: string;
                regularMarketPrice: number;
                chartPreviousClose: number;
                previousClose: number;
                scale: number;
                priceHint: number;
                currentTradingPeriod: any;
                tradingPeriods: any[];
                dataGranularity: string;
                range: string;
                validRanges: string[];
            };
            timestamp: number[];
            indicators: {
                quote: Array<{
                    open: number[];
                    high: number[];
                    low: number[];
                    close: number[];
                    volume: number[];
                }>;
                adjclose?: Array<{
                    adjclose: number[];
                }>;
            };
        }>;
        error: any;
    };
}
export interface YahooStatsResponse {
    quoteSummary: {
        result: Array<{
            summaryDetail?: {
                marketCap?: {
                    raw: number;
                };
                fiftyTwoWeekHigh?: {
                    raw: number;
                };
                fiftyTwoWeekLow?: {
                    raw: number;
                };
            };
            defaultKeyStatistics?: {
                sharesOutstanding?: {
                    raw: number;
                };
                floatShares?: {
                    raw: number;
                };
            };
            assetProfile?: {
                sector?: string;
                industry?: string;
                website?: string;
                longBusinessSummary?: string;
            };
        }>;
        error: any;
    };
}
export declare class YahooFinanceClient {
    private baseUrl;
    private timeout;
    private apiKey?;
    constructor(config: DataAcquisitionConfig['yahoo']);
    /**
     * 发送HTTP请求到Yahoo Finance API
     */
    private makeRequest;
    /**
     * 获取股票的历史价格数据
     */
    getHistoricalData(ticker: string, period?: string): Promise<YahooQuoteResponse>;
    /**
     * 获取股票的统计数据
     */
    getStockStats(ticker: string): Promise<YahooStatsResponse>;
    /**
     * 获取当前股价
     */
    getCurrentPrice(ticker: string): Promise<number>;
    /**
     * 计算YTD表现
     */
    getYTDPerformance(ticker: string): Promise<PerformanceData>;
    /**
     * 计算指定期间的回报率
     */
    private calculatePeriodReturn;
    /**
     * 获取完整的股票数据
     */
    getStockData(ticker: string): Promise<StockData>;
    /**
     * 批量获取多只股票的数据
     */
    getBatchStockData(tickers: string[]): Promise<StockData[]>;
    /**
     * 验证股票代码是否存在
     */
    validateTicker(ticker: string): Promise<boolean>;
    /**
     * 搜索股票
     */
    searchStocks(query: string): Promise<Array<{
        ticker: string;
        name: string;
        sector?: string;
    }>>;
}
//# sourceMappingURL=YahooFinanceClient.d.ts.map