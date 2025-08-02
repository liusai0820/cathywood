/**
 * Data Acquisition Controller - Main orchestrator
 */
import type { DataAcquisitionController as IDataAcquisitionController, EnhancedReportData, GenerationOptions, CachedFundData, DataAcquisitionConfig } from './types';
export declare class DataAcquisitionController implements IDataAcquisitionController {
    private config;
    private secService;
    private yahooClient;
    private cacheService;
    constructor(config?: Partial<DataAcquisitionConfig>);
    /**
     * 生成完整的投资报告数据
     */
    generateReport(fundCik: string, options?: GenerationOptions): Promise<EnhancedReportData>;
    /**
     * 更新基金数据
     */
    updateFundData(fundCik: string): Promise<void>;
    /**
     * 获取缓存的数据
     */
    getCachedData(fundCik: string): Promise<CachedFundData | null>;
    /**
     * 清除缓存
     */
    clearCache(fundCik?: string): Promise<void>;
    /**
     * 整合各种数据源的数据
     */
    private integrateData;
    /**
     * 缓存数据
     */
    private cacheData;
    /**
     * 从基金名称提取经理姓名
     */
    private extractManagerName;
    /**
     * 获取经理照片
     */
    private getManagerPhoto;
    /**
     * 缩短公司名称
     */
    private shortenCompanyName;
    /**
     * 生成副标题
     */
    private generateSubtitle;
    /**
     * 获取系统状态
     */
    getSystemStatus(): Promise<{
        isHealthy: boolean;
        services: {
            sec: boolean;
            yahoo: boolean;
            cache: boolean;
        };
        cacheStats?: any;
    }>;
}
//# sourceMappingURL=DataAcquisitionController.d.ts.map