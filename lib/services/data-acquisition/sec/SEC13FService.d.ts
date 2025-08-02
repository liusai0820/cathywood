/**
 * SEC 13F Data Service
 */
import type { SEC13FService as ISEC13FService, SEC13FData, Holding, FundInfo, DataAcquisitionConfig } from '../types';
export declare class SEC13FService implements ISEC13FService {
    private client;
    constructor(config: DataAcquisitionConfig['sec']);
    /**
     * 获取最新的13F报告数据
     */
    getLatest13F(cik: string): Promise<SEC13FData>;
    /**
     * 解析持仓数据（从原始13F内容）
     */
    parseHoldings(filingData: string): Promise<Holding[]>;
    /**
     * 获取基金基本信息
     */
    getFundInfo(cik: string): Promise<FundInfo>;
    /**
     * 搜索基金
     */
    searchFunds(query: string): Promise<Array<{
        cik: string;
        name: string;
        ticker?: string;
    }>>;
    /**
     * 获取13F报告历史
     */
    get13FHistory(cik: string, limit?: number): Promise<Array<{
        reportDate: string;
        filingDate: string;
        totalValue: number;
        holdingsCount: number;
    }>>;
    /**
     * 验证CIK是否有13F报告
     */
    has13FFilings(cik: string): Promise<boolean>;
    /**
     * 获取前N大持仓
     */
    getTopHoldings(cik: string, limit?: number): Promise<Holding[]>;
    /**
     * 获取13F数据摘要
     */
    get13FSummary(cik: string): Promise<{
        fundName: string;
        reportDate: string;
        totalValue: number;
        holdingsCount: number;
        topHoldings: Array<{
            ticker: string;
            companyName: string;
            percentage: number;
        }>;
    }>;
    /**
     * 批量获取多个基金的13F数据
     */
    getBatch13F(ciks: string[]): Promise<Array<{
        cik: string;
        data?: SEC13FData;
        error?: string;
    }>>;
}
//# sourceMappingURL=SEC13FService.d.ts.map