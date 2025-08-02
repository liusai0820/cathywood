/**
 * Data Acquisition System - Main Export
 */
export { DataAcquisitionController } from './DataAcquisitionController';
export { getDataAcquisitionConfig, validateConfig, getSectorColor, getAllSectorColors } from './config';
export type * from './types';
export { SEC13FService } from './sec/SEC13FService';
export { YahooFinanceClient } from './yahoo/YahooFinanceClient';
export { createCacheService, FileCacheService, MemoryCacheService } from './cache';
export * from './utils';
import { DataAcquisitionController } from './DataAcquisitionController';
/**
 * Get the default data acquisition controller instance
 */
export declare function getDataAcquisitionController(): DataAcquisitionController;
/**
 * Quick function to generate a report
 */
export declare function generateInvestmentReport(fundCik: string, options?: any): Promise<import("./types").EnhancedReportData>;
//# sourceMappingURL=index.d.ts.map