/**
 * File-based Cache Service Implementation
 */
import type { CacheService } from '../types';
export declare class FileCacheService implements CacheService {
    private cacheDir;
    constructor(cacheDir?: string);
    private ensureCacheDir;
    private getCacheFilePath;
    get<T>(key: string): Promise<T | null>;
    set<T>(key: string, value: T, ttl?: number): Promise<void>;
    delete(key: string): Promise<void>;
    clear(): Promise<void>;
    isExpired(key: string): Promise<boolean>;
    /**
     * 获取缓存统计信息
     */
    getStats(): Promise<{
        totalFiles: number;
        totalSize: number;
        expiredFiles: number;
    }>;
    /**
     * 清理过期的缓存文件
     */
    cleanupExpired(): Promise<number>;
}
//# sourceMappingURL=FileCacheService.d.ts.map