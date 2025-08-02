/**
 * Yahoo Finance API Client
 */

import type { DataAcquisitionConfig, StockData, PerformanceData } from '../types';
import { DataAcquisitionError, DataAcquisitionErrorType } from '../types';
import { withRetry, formatTicker, isValidTicker, isSuccessStatus, isRetryableStatus } from '../utils';
import { RETRY_CONFIGS } from '../types';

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
        marketCap?: { raw: number };
        fiftyTwoWeekHigh?: { raw: number };
        fiftyTwoWeekLow?: { raw: number };
      };
      defaultKeyStatistics?: {
        sharesOutstanding?: { raw: number };
        floatShares?: { raw: number };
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

export class YahooFinanceClient {
  private baseUrl: string;
  private timeout: number;
  private apiKey?: string;

  constructor(config: DataAcquisitionConfig['yahoo']) {
    this.baseUrl = config.baseUrl;
    this.timeout = config.timeout;
    this.apiKey = config.apiKey;
  }

  /**
   * 发送HTTP请求到Yahoo Finance API
   */
  private async makeRequest(url: string): Promise<Response> {
    const headers: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept': 'application/json',
    };

    if (this.apiKey) {
      headers['X-API-KEY'] = this.apiKey;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!isSuccessStatus(response.status)) {
        if (isRetryableStatus(response.status)) {
          throw new DataAcquisitionError(
            DataAcquisitionErrorType.YAHOO_API_ERROR,
            `Yahoo Finance API returned ${response.status}: ${response.statusText}`,
            { status: response.status, url }
          );
        } else {
          throw new DataAcquisitionError(
            DataAcquisitionErrorType.YAHOO_API_ERROR,
            `Yahoo Finance API request failed: ${response.status} ${response.statusText}`,
            { status: response.status, url, permanent: true }
          );
        }
      }

      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error instanceof Error && error.name === 'AbortError') {
        throw new DataAcquisitionError(
          DataAcquisitionErrorType.YAHOO_API_ERROR,
          'Yahoo Finance API request timeout',
          { url, timeout: this.timeout }
        );
      }
      
      throw error;
    }
  }

  /**
   * 获取股票的历史价格数据
   */
  async getHistoricalData(ticker: string, period: string = 'ytd'): Promise<YahooQuoteResponse> {
    if (!isValidTicker(ticker)) {
      throw new DataAcquisitionError(
        DataAcquisitionErrorType.VALIDATION_ERROR,
        `Invalid ticker format: ${ticker}`
      );
    }

    const formattedTicker = formatTicker(ticker);
    const url = `${this.baseUrl}/${formattedTicker}?range=${period}&interval=1d`;

    return withRetry(async () => {
      const response = await this.makeRequest(url);
      const data: YahooQuoteResponse = await response.json();

      if (data.chart.error) {
        throw new DataAcquisitionError(
          DataAcquisitionErrorType.YAHOO_API_ERROR,
          `Yahoo Finance API error: ${JSON.stringify(data.chart.error)}`,
          { ticker: formattedTicker, error: data.chart.error }
        );
      }

      if (!data.chart.result || data.chart.result.length === 0) {
        throw new DataAcquisitionError(
          DataAcquisitionErrorType.YAHOO_API_ERROR,
          `No data found for ticker: ${formattedTicker}`,
          { ticker: formattedTicker }
        );
      }

      return data;
    }, RETRY_CONFIGS.YAHOO_API);
  }

  /**
   * 获取股票的统计数据
   */
  async getStockStats(ticker: string): Promise<YahooStatsResponse> {
    if (!isValidTicker(ticker)) {
      throw new DataAcquisitionError(
        DataAcquisitionErrorType.VALIDATION_ERROR,
        `Invalid ticker format: ${ticker}`
      );
    }

    const formattedTicker = formatTicker(ticker);
    const modules = 'summaryDetail,defaultKeyStatistics,assetProfile';
    const url = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${formattedTicker}?modules=${modules}`;

    return withRetry(async () => {
      const response = await this.makeRequest(url);
      const data: YahooStatsResponse = await response.json();

      if (data.quoteSummary.error) {
        throw new DataAcquisitionError(
          DataAcquisitionErrorType.YAHOO_API_ERROR,
          `Yahoo Finance API error: ${JSON.stringify(data.quoteSummary.error)}`,
          { ticker: formattedTicker, error: data.quoteSummary.error }
        );
      }

      return data;
    }, RETRY_CONFIGS.YAHOO_API);
  }

  /**
   * 获取当前股价
   */
  async getCurrentPrice(ticker: string): Promise<number> {
    const data = await this.getHistoricalData(ticker, '1d');
    const result = data.chart.result[0];
    
    if (result.meta.regularMarketPrice) {
      return result.meta.regularMarketPrice;
    }

    // 如果没有实时价格，使用最新的收盘价
    const quotes = result.indicators.quote[0];
    const lastIndex = quotes.close.length - 1;
    
    if (lastIndex >= 0 && quotes.close[lastIndex] !== null) {
      return quotes.close[lastIndex];
    }

    throw new DataAcquisitionError(
      DataAcquisitionErrorType.YAHOO_API_ERROR,
      `No price data available for ticker: ${ticker}`,
      { ticker }
    );
  }

  /**
   * 计算YTD表现
   */
  async getYTDPerformance(ticker: string): Promise<PerformanceData> {
    const data = await this.getHistoricalData(ticker, 'ytd');
    const result = data.chart.result[0];
    const quotes = result.indicators.quote[0];
    
    if (!quotes.close || quotes.close.length === 0) {
      throw new DataAcquisitionError(
        DataAcquisitionErrorType.YAHOO_API_ERROR,
        `No price data available for YTD calculation: ${ticker}`,
        { ticker }
      );
    }

    // 找到第一个和最后一个有效价格
    const firstPrice = quotes.close.find(price => price !== null);
    const lastPrice = quotes.close.slice().reverse().find(price => price !== null);

    if (!firstPrice || !lastPrice) {
      throw new DataAcquisitionError(
        DataAcquisitionErrorType.YAHOO_API_ERROR,
        `Insufficient price data for YTD calculation: ${ticker}`,
        { ticker }
      );
    }

    const ytdReturn = ((lastPrice - firstPrice) / firstPrice) * 100;

    // 计算其他时间段的表现（如果数据足够）
    const oneMonthReturn = this.calculatePeriodReturn(quotes.close, 22); // ~22 trading days in a month
    const threeMonthReturn = this.calculatePeriodReturn(quotes.close, 66); // ~66 trading days in 3 months
    const oneYearReturn = ytdReturn; // 对于YTD数据，一年回报就是YTD回报

    return {
      ytdReturn,
      oneMonthReturn,
      threeMonthReturn,
      oneYearReturn,
    };
  }

  /**
   * 计算指定期间的回报率
   */
  private calculatePeriodReturn(prices: (number | null)[], days: number): number {
    if (prices.length < days) {
      return 0; // 数据不足
    }

    const endPrice = prices[prices.length - 1];
    const startPrice = prices[prices.length - 1 - days];

    if (!endPrice || !startPrice) {
      return 0;
    }

    return ((endPrice - startPrice) / startPrice) * 100;
  }

  /**
   * 获取完整的股票数据
   */
  async getStockData(ticker: string): Promise<StockData> {
    if (!isValidTicker(ticker)) {
      throw new DataAcquisitionError(
        DataAcquisitionErrorType.VALIDATION_ERROR,
        `Invalid ticker format: ${ticker}`
      );
    }

    const formattedTicker = formatTicker(ticker);

    try {
      // 并行获取价格数据和统计数据
      const [priceData, statsData, performance] = await Promise.all([
        this.getHistoricalData(formattedTicker, '1y'),
        this.getStockStats(formattedTicker),
        this.getYTDPerformance(formattedTicker),
      ]);

      const result = priceData.chart.result[0];
      const stats = statsData.quoteSummary.result[0];

      // 计算52周高低点
      const quotes = result.indicators.quote[0];
      const validPrices = quotes.high.filter(price => price !== null);
      const fiftyTwoWeekHigh = validPrices.length > 0 ? Math.max(...validPrices) : 0;
      const fiftyTwoWeekLow = validPrices.length > 0 ? Math.min(...quotes.low.filter(price => price !== null)) : 0;

      return {
        ticker: formattedTicker,
        currentPrice: result.meta.regularMarketPrice || result.meta.previousClose,
        ytdChange: performance.ytdReturn,
        ytdChangePercent: performance.ytdReturn,
        fiftyTwoWeekHigh,
        fiftyTwoWeekLow,
        marketCap: stats.summaryDetail?.marketCap?.raw || 0,
        sector: stats.assetProfile?.sector || 'Unknown',
      };

    } catch (error) {
      if (error instanceof DataAcquisitionError) {
        throw error;
      }

      throw new DataAcquisitionError(
        DataAcquisitionErrorType.YAHOO_API_ERROR,
        `Failed to get stock data for ${formattedTicker}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { ticker: formattedTicker, originalError: error }
      );
    }
  }

  /**
   * 批量获取多只股票的数据
   */
  async getBatchStockData(tickers: string[]): Promise<StockData[]> {
    const results: StockData[] = [];
    const errors: Array<{ ticker: string; error: string }> = [];

    // 限制并发请求数量以避免被限制
    const batchSize = 5;
    for (let i = 0; i < tickers.length; i += batchSize) {
      const batch = tickers.slice(i, i + batchSize);
      
      const batchPromises = batch.map(async (ticker) => {
        try {
          return await this.getStockData(ticker);
        } catch (error) {
          errors.push({
            ticker,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
          return null;
        }
      });

      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults.filter((result): result is StockData => result !== null));

      // 在批次之间添加延迟
      if (i + batchSize < tickers.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    if (errors.length > 0) {
      console.warn('Some tickers failed to fetch:', errors);
    }

    return results;
  }

  /**
   * 验证股票代码是否存在
   */
  async validateTicker(ticker: string): Promise<boolean> {
    try {
      await this.getCurrentPrice(ticker);
      return true;
    } catch (error) {
      if (error instanceof DataAcquisitionError && error.details?.permanent) {
        return false;
      }
      throw error;
    }
  }

  /**
   * 搜索股票
   */
  async searchStocks(query: string): Promise<Array<{ ticker: string; name: string; sector?: string }>> {
    // Yahoo Finance 没有直接的搜索API，这里提供一个基本实现
    // 在实际应用中，可能需要使用其他数据源或API
    
    const commonTickers = [
      'AAPL', 'MSFT', 'AMZN', 'GOOGL', 'TSLA', 'META', 'NVDA', 'NFLX',
      'BRK.B', 'JNJ', 'V', 'PG', 'UNH', 'HD', 'MA', 'DIS', 'PYPL', 'BAC',
      'ADBE', 'CRM', 'INTC', 'CMCSA', 'VZ', 'KO', 'PEP', 'T', 'ABT', 'MRK',
      'WMT', 'COST', 'CVX', 'XOM', 'ABBV', 'TMO', 'ACN', 'AVGO', 'TXN', 'LLY'
    ];

    const queryUpper = query.toUpperCase();
    const matchingTickers = commonTickers.filter(ticker => 
      ticker.includes(queryUpper) || queryUpper.includes(ticker)
    );

    const results: Array<{ ticker: string; name: string; sector?: string }> = [];

    for (const ticker of matchingTickers.slice(0, 10)) {
      try {
        const data = await this.getStockData(ticker);
        results.push({
          ticker: data.ticker,
          name: ticker, // 在实际实现中应该获取公司全名
          sector: data.sector,
        });
      } catch (error) {
        // 忽略错误，继续处理其他股票
        continue;
      }
    }

    return results;
  }
}