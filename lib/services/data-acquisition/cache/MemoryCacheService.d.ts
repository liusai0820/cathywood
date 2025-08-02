/**
 * Memory-based Cache Service Implementation
 */
import type { CacheService } from '../types';
export declare class MemoryCacheService implements CacheService {
    private cache;
    private cleanupInterval;
    constructor(cleanupIntervalMs?: number);
    get<T>(key: string): Promise<T | null>;
    set<T>(key: string, value: T, ttl?: number): Promise<void>;
    delete(key: string): Promise<void>;
    clear(): Promise<void>;
    isExpired(key: string): Promise<boolean>;
    /**
     * 获取缓存统计信息
     */
    getStats(): {
        totalEntries: number;
        memoryUsage: number;
        expiredEntries: number;
    };
    /**
     * 清理过期的缓存条目
     */
    cleanupExpired(): number;
    /**
     * 获取所有缓存键
     */
    getKeys(): string[];
    /**
     * 检查缓存是否包含指定键
     */
    has(key: string): boolean;
    /**
     * 获取缓存大小
     */
    size(): number;
    /**
     * 销毁缓存服务
     */
    destroy(): void;
    /**
     * 设置最大缓存条目数（LRU策略）
     */
    setMaxSize(maxSize: number): void;
    /**
     * 获取缓存条目的详细信息
     */
    getEntryInfo(key: string): {
        exists: boolean;
        timestamp?: number;
        ttl?: number;
        isExpired?: boolean;
        size?: number;
    };
}
//# sourceMappingURL=MemoryCacheService.d.ts.map