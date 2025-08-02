/**
 * Memory-based Cache Service Implementation
 */
import { getTimestamp, isExpired } from '../utils';
export class MemoryCacheService {
    constructor(cleanupIntervalMs = 5 * 60 * 1000) {
        this.cache = new Map();
        this.cleanupInterval = null;
        // 定期清理过期缓存
        this.cleanupInterval = setInterval(() => {
            this.cleanupExpired();
        }, cleanupIntervalMs);
    }
    async get(key) {
        const entry = this.cache.get(key);
        if (!entry) {
            return null;
        }
        // 检查是否过期
        if (isExpired(entry.timestamp, entry.ttl)) {
            this.cache.delete(key);
            return null;
        }
        return entry.data;
    }
    async set(key, value, ttl = 3600000) {
        const entry = {
            data: value,
            timestamp: getTimestamp(),
            ttl,
        };
        this.cache.set(key, entry);
    }
    async delete(key) {
        this.cache.delete(key);
    }
    async clear() {
        this.cache.clear();
    }
    async isExpired(key) {
        const entry = this.cache.get(key);
        if (!entry) {
            return true;
        }
        return isExpired(entry.timestamp, entry.ttl);
    }
    /**
     * 获取缓存统计信息
     */
    getStats() {
        let expiredEntries = 0;
        let memoryUsage = 0;
        for (const [, entry] of this.cache.entries()) {
            if (isExpired(entry.timestamp, entry.ttl)) {
                expiredEntries++;
            }
            // 估算内存使用量（粗略计算）
            memoryUsage += JSON.stringify(entry).length * 2; // UTF-16 encoding
        }
        return {
            totalEntries: this.cache.size,
            memoryUsage,
            expiredEntries,
        };
    }
    /**
     * 清理过期的缓存条目
     */
    cleanupExpired() {
        let cleanedCount = 0;
        const keysToDelete = [];
        for (const [key, entry] of this.cache.entries()) {
            if (isExpired(entry.timestamp, entry.ttl)) {
                keysToDelete.push(key);
            }
        }
        for (const key of keysToDelete) {
            this.cache.delete(key);
            cleanedCount++;
        }
        return cleanedCount;
    }
    /**
     * 获取所有缓存键
     */
    getKeys() {
        return Array.from(this.cache.keys());
    }
    /**
     * 检查缓存是否包含指定键
     */
    has(key) {
        return this.cache.has(key);
    }
    /**
     * 获取缓存大小
     */
    size() {
        return this.cache.size;
    }
    /**
     * 销毁缓存服务
     */
    destroy() {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
            this.cleanupInterval = null;
        }
        this.cache.clear();
    }
    /**
     * 设置最大缓存条目数（LRU策略）
     */
    setMaxSize(maxSize) {
        if (this.cache.size <= maxSize) {
            return;
        }
        // 删除最旧的条目
        const entries = Array.from(this.cache.entries());
        entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
        const toDelete = entries.slice(0, this.cache.size - maxSize);
        for (const [key] of toDelete) {
            this.cache.delete(key);
        }
    }
    /**
     * 获取缓存条目的详细信息
     */
    getEntryInfo(key) {
        const entry = this.cache.get(key);
        if (!entry) {
            return { exists: false };
        }
        return {
            exists: true,
            timestamp: entry.timestamp,
            ttl: entry.ttl,
            isExpired: isExpired(entry.timestamp, entry.ttl),
            size: JSON.stringify(entry.data).length * 2,
        };
    }
}
//# sourceMappingURL=MemoryCacheService.js.map