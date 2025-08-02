/**
 * Data Acquisition Controller - Main orchestrator
 */
import { DataAcquisitionError, DataAcquisitionErrorType, CACHE_TTL } from './types';
import { SEC13FService } from './sec/SEC13FService';
import { YahooFinanceClient } from './yahoo/YahooFinanceClient';
import { createCacheService, CACHE_KEYS } from './cache';
import { getDataAcquisitionConfig } from './config';
import { generateCacheKey, formatCik, isValidCik } from './utils';
import { getSectorColor, getAllSectorColors } from './config';
export class DataAcquisitionController {
    constructor(config) {
        this.config = { ...getDataAcquisitionConfig(), ...config };
        this.secService = new SEC13FService(this.config.sec);
        this.yahooClient = new YahooFinanceClient(this.config.yahoo);
        this.cacheService = createCacheService(this.config.cache);
    }
    /**
     * 生成完整的投资报告数据
     */
    async generateReport(fundCik, options = {}) {
        if (!isValidCik(fundCik)) {
            throw new DataAcquisitionError(DataAcquisitionErrorType.VALIDATION_ERROR, `Invalid CIK format: ${fundCik}`);
        }
        const formattedCik = formatCik(fundCik);
        const { topHoldings = 10, forceRefresh = false, includeManagerPhoto = true } = options;
        try {
            // 检查缓存
            if (!forceRefresh) {
                const cached = await this.getCachedData(formattedCik);
                if (cached) {
                    console.log(`Using cached data for CIK: ${formattedCik}`);
                    return cached.data;
                }
            }
            console.log(`Generating fresh report for CIK: ${formattedCik}`);
            // 1. 获取SEC 13F数据
            console.log('Fetching SEC 13F data...');
            const sec13fData = await this.secService.getLatest13F(formattedCik);
            // 限制持仓数量
            const limitedHoldings = sec13fData.holdings.slice(0, topHoldings);
            sec13fData.holdings = limitedHoldings;
            // 2. 获取股票表现数据
            console.log('Fetching stock performance data...');
            const tickers = limitedHoldings.map(holding => holding.ticker).filter(ticker => ticker);
            const stockData = await this.yahooClient.getBatchStockData(tickers);
            // 3. 获取基金经理信息（简化实现）
            console.log('Fetching manager info...');
            const managerInfo = {
                name: this.extractManagerName(sec13fData.fundName),
                title: 'Portfolio Manager',
                company: sec13fData.fundName,
                photoUrl: includeManagerPhoto ? await this.getManagerPhoto(sec13fData.fundName) : undefined,
            };
            // 4. 整合数据
            console.log('Integrating data...');
            const enhancedData = await this.integrateData(sec13fData, stockData, managerInfo);
            // 5. 缓存结果
            await this.cacheData(formattedCik, enhancedData);
            console.log(`Report generated successfully for CIK: ${formattedCik}`);
            return enhancedData;
        }
        catch (error) {
            if (error instanceof DataAcquisitionError) {
                throw error;
            }
            throw new DataAcquisitionError(DataAcquisitionErrorType.SEC_API_ERROR, `Failed to generate report for CIK ${formattedCik}: ${error instanceof Error ? error.message : 'Unknown error'}`, { cik: formattedCik, originalError: error });
        }
    }
    /**
     * 更新基金数据
     */
    async updateFundData(fundCik) {
        await this.generateReport(fundCik, { forceRefresh: true });
    }
    /**
     * 获取缓存的数据
     */
    async getCachedData(fundCik) {
        const cacheKey = generateCacheKey(CACHE_KEYS.SEC_13F, fundCik);
        return await this.cacheService.get(cacheKey);
    }
    /**
     * 清除缓存
     */
    async clearCache(fundCik) {
        if (fundCik) {
            const cacheKey = generateCacheKey(CACHE_KEYS.SEC_13F, fundCik);
            await this.cacheService.delete(cacheKey);
        }
        else {
            await this.cacheService.clear();
        }
    }
    /**
     * 整合各种数据源的数据
     */
    async integrateData(sec13fData, stockData, managerInfo) {
        // 创建股票数据映射
        const stockDataMap = new Map(stockData.map(stock => [stock.ticker, stock]));
        // 处理持仓数据
        const enhancedHoldings = sec13fData.holdings.map((holding) => {
            const stock = stockDataMap.get(holding.ticker);
            const sector = stock?.sector || 'Other';
            return {
                // SEC 13F 数据
                cusip: holding.cusip,
                shares: holding.shares,
                marketValue: holding.marketValue,
                // Yahoo Finance 数据
                sector,
                marketCap: stock?.marketCap || 0,
                fiftyTwoWeekHigh: stock?.fiftyTwoWeekHigh || 0,
                fiftyTwoWeekLow: stock?.fiftyTwoWeekLow || 0,
                // 原有 ReportData 字段
                logo: `assets/logos/${holding.ticker.toLowerCase()}.svg`,
                ticker: holding.ticker,
                name: this.shortenCompanyName(holding.companyName),
                companyName: holding.companyName,
                category: sector,
                categoryColor: getSectorColor(sector),
                percentage: `${holding.percentage.toFixed(2)}%`,
                ytdChange: stock?.ytdChange || 0,
            };
        });
        // 生成报告数据
        const now = new Date().toISOString();
        return {
            // 原有 ReportData 字段
            managerName: managerInfo.name,
            managerPhoto: managerInfo.photoUrl || 'assets/photos/default.png',
            mainTitle: `${managerInfo.name}十大持倉股大公開！`,
            subTitle: this.generateSubtitle(enhancedHoldings),
            brandLogo: 'assets/brand/logo.png',
            dataSource: `數據來源：SEC 13F報告 ${sec13fData.reportDate}，股價數據 ${now.split('T')[0]}`,
            disclaimer: '數據來源：SEC EDGAR、Yahoo Finance。本圖表僅供參考，不構成投資建議。市場有風險，投資需謹慎。',
            sectorColors: getAllSectorColors(),
            holdings: enhancedHoldings,
            // 新增字段
            fundCik: sec13fData.cik,
            filingDate: sec13fData.filingDate,
            reportDate: sec13fData.reportDate,
            totalAUM: sec13fData.totalValue,
            dataFreshness: {
                sec13f: sec13fData.filingDate,
                stockPrices: now,
                managerInfo: now,
            },
        };
    }
    /**
     * 缓存数据
     */
    async cacheData(fundCik, data) {
        const cacheKey = generateCacheKey(CACHE_KEYS.SEC_13F, fundCik);
        const cachedData = {
            fundCik,
            data,
            timestamp: Date.now(),
            expiresAt: Date.now() + CACHE_TTL.SEC_13F_DATA,
        };
        await this.cacheService.set(cacheKey, cachedData, CACHE_TTL.SEC_13F_DATA);
    }
    /**
     * 从基金名称提取经理姓名
     */
    extractManagerName(fundName) {
        // 简化的经理名称提取逻辑
        const knownManagers = {
            'ARK': 'Cathie Wood',
            'Berkshire': 'Warren Buffett',
            'Tesla': 'Elon Musk',
            'Vanguard': 'Vanguard Team',
            'BlackRock': 'BlackRock Team',
            'Fidelity': 'Fidelity Team',
        };
        for (const [key, manager] of Object.entries(knownManagers)) {
            if (fundName.toUpperCase().includes(key.toUpperCase())) {
                return manager;
            }
        }
        return fundName.split(' ')[0] + ' Team';
    }
    /**
     * 获取经理照片
     */
    async getManagerPhoto(fundName) {
        // 简化实现，返回默认照片路径
        const photoMap = {
            'ARK': 'assets/photos/cathie.png',
            'Berkshire': 'assets/photos/buffett.png',
        };
        for (const [key, photo] of Object.entries(photoMap)) {
            if (fundName.toUpperCase().includes(key.toUpperCase())) {
                return photo;
            }
        }
        return undefined;
    }
    /**
     * 缩短公司名称
     */
    shortenCompanyName(name) {
        // 移除常见的公司后缀
        return name
            .replace(/\b(Inc|Corp|Ltd|LLC|LP|Co)\b\.?/gi, '')
            .replace(/\s+/g, ' ')
            .trim()
            .substring(0, 20); // 限制长度
    }
    /**
     * 生成副标题
     */
    generateSubtitle(holdings) {
        if (holdings.length === 0)
            return '投資組合分析';
        // 找到涨幅最大的股票
        const bestPerformer = holdings.reduce((best, current) => current.ytdChange > best.ytdChange ? current : best);
        if (bestPerformer.ytdChange > 0) {
            return `最勁年內已升逾${Math.abs(bestPerformer.ytdChange).toFixed(0)}%`;
        }
        else {
            return '年內投資組合表現分析';
        }
    }
    /**
     * 获取系统状态
     */
    async getSystemStatus() {
        const status = {
            isHealthy: true,
            services: {
                sec: false,
                yahoo: false,
                cache: false,
            },
            cacheStats: undefined,
        };
        try {
            // 测试SEC服务
            await this.secService.searchFunds('test');
            status.services.sec = true;
        }
        catch (error) {
            status.isHealthy = false;
        }
        try {
            // 测试Yahoo服务
            await this.yahooClient.validateTicker('AAPL');
            status.services.yahoo = true;
        }
        catch (error) {
            status.isHealthy = false;
        }
        try {
            // 测试缓存服务
            await this.cacheService.set('test', 'test', 1000);
            await this.cacheService.get('test');
            await this.cacheService.delete('test');
            status.services.cache = true;
            // 获取缓存统计
            if ('getStats' in this.cacheService) {
                status.cacheStats = await this.cacheService.getStats();
            }
        }
        catch (error) {
            status.isHealthy = false;
        }
        return status;
    }
}
//# sourceMappingURL=DataAcquisitionController.js.map