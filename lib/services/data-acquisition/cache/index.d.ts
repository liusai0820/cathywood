/**
 * Cache Service Factory
 */
import type { CacheService, DataAcquisitionConfig } from '../types';
/**
 * 创建缓存服务实例
 */
export declare function createCacheService(config: DataAcquisitionConfig['cache']): CacheService;
export { FileCacheService } from './FileCacheService';
export { MemoryCacheService } from './MemoryCacheService';
export declare const CACHE_KEYS: {
    readonly SEC_13F: "sec13f";
    readonly STOCK_DATA: "stock";
    readonly MANAGER_INFO: "manager";
    readonly FUND_INFO: "fund";
};
//# sourceMappingURL=index.d.ts.map