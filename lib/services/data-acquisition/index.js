/**
 * Data Acquisition System - Main Export
 */
// Main Controller
export { DataAcquisitionController } from './DataAcquisitionController';
// Configuration
export { getDataAcquisitionConfig, validateConfig, getSectorColor, getAllSectorColors } from './config';
// Services
export { SEC13FService } from './sec/SEC13FService';
export { YahooFinanceClient } from './yahoo/YahooFinanceClient';
// Cache
export { createCacheService, FileCacheService, MemoryCacheService } from './cache';
// Utilities
export * from './utils';
// Create a default instance
import { DataAcquisitionController } from './DataAcquisitionController';
let defaultController = null;
/**
 * Get the default data acquisition controller instance
 */
export function getDataAcquisitionController() {
    if (!defaultController) {
        defaultController = new DataAcquisitionController();
    }
    return defaultController;
}
/**
 * Quick function to generate a report
 */
export async function generateInvestmentReport(fundCik, options) {
    const controller = getDataAcquisitionController();
    return await controller.generateReport(fundCik, options);
}
//# sourceMappingURL=index.js.map