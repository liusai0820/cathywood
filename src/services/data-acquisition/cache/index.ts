/**
 * Cache Service Factory
 */

import type { CacheService, DataAcquisitionConfig } from '../types';
import { FileCacheService } from './FileCacheService';
import { MemoryCacheService } from './MemoryCacheService';

/**
 * 创建缓存服务实例
 */
export function createCacheService(config: DataAcquisitionConfig['cache']): CacheService {
  switch (config.type) {
    case 'file':
      return new FileCacheService();
    
    case 'memory':
      return new MemoryCacheService();
    
    case 'redis':
      // TODO: 实现 Redis 缓存服务
      console.warn('Redis cache not implemented yet, falling back to file cache');
      return new FileCacheService();
    
    default:
      throw new Error(`Unsupported cache type: ${config.type}`);
  }
}

// 导出缓存服务类
export { FileCacheService } from './FileCacheService';
export { MemoryCacheService } from './MemoryCacheService';

// 缓存键前缀常量
export const CACHE_KEYS = {
  SEC_13F: 'sec13f',
  STOCK_DATA: 'stock',
  MANAGER_INFO: 'manager',
  FUND_INFO: 'fund',
} as const;