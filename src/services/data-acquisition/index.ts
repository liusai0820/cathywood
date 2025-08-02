/**
 * Data Acquisition System - Main Export
 */

// Main Controller
export { DataAcquisitionController } from './DataAcquisitionController';

// Configuration
export { getDataAcquisitionConfig, validateConfig, getSectorColor, getAllSectorColors } from './config';

// Types
export type * from './types';

// Services
export { SEC13FService } from './sec/SEC13FService';
export { YahooFinanceClient } from './yahoo/YahooFinanceClient';

// Cache
export { createCacheService, FileCacheService, MemoryCacheService } from './cache';

// Utilities
export * from './utils';

// Create a default instance
import { DataAcquisitionController } from './DataAcquisitionController';

let defaultController: DataAcquisitionController | null = null;

/**
 * Get the default data acquisition controller instance
 */
export function getDataAcquisitionController(): DataAcquisitionController {
  if (!defaultController) {
    defaultController = new DataAcquisitionController();
  }
  return defaultController;
}

/**
 * Quick function to generate a report
 */
export async function generateInvestmentReport(fundCik: string, options?: any) {
  const controller = getDataAcquisitionController();
  return await controller.generateReport(fundCik, options);
}