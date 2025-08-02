/**
 * File-based Cache Service Implementation
 */

import { promises as fs } from 'fs';
import { join } from 'path';
import type { CacheService } from '../types';
import { safeJsonParse, getTimestamp, isExpired } from '../utils';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

export class FileCacheService implements CacheService {
  private cacheDir: string;

  constructor(cacheDir: string = 'cache/data-acquisition') {
    this.cacheDir = cacheDir;
  }

  private async ensureCacheDir(): Promise<void> {
    try {
      await fs.mkdir(this.cacheDir, { recursive: true });
    } catch (error) {
      // Directory might already exist, ignore error
    }
  }

  private getCacheFilePath(key: string): string {
    // 使用安全的文件名
    const safeKey = key.replace(/[^a-zA-Z0-9-_]/g, '_');
    return join(this.cacheDir, `${safeKey}.json`);
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const filePath = this.getCacheFilePath(key);
      const content = await fs.readFile(filePath, 'utf-8');
      const entry = safeJsonParse<CacheEntry<T> | null>(content, null);

      if (!entry) {
        return null;
      }

      // 检查是否过期
      if (isExpired(entry.timestamp, entry.ttl)) {
        await this.delete(key);
        return null;
      }

      return entry.data;
    } catch (error) {
      // 文件不存在或读取失败
      return null;
    }
  }

  async set<T>(key: string, value: T, ttl: number = 3600000): Promise<void> {
    try {
      await this.ensureCacheDir();
      
      const entry: CacheEntry<T> = {
        data: value,
        timestamp: getTimestamp(),
        ttl,
      };

      const filePath = this.getCacheFilePath(key);
      await fs.writeFile(filePath, JSON.stringify(entry, null, 2), 'utf-8');
    } catch (error) {
      console.error(`Failed to set cache for key ${key}:`, error);
      throw error;
    }
  }

  async delete(key: string): Promise<void> {
    try {
      const filePath = this.getCacheFilePath(key);
      await fs.unlink(filePath);
    } catch (error) {
      // 文件可能不存在，忽略错误
    }
  }

  async clear(): Promise<void> {
    try {
      const files = await fs.readdir(this.cacheDir);
      const deletePromises = files
        .filter(file => file.endsWith('.json'))
        .map(file => fs.unlink(join(this.cacheDir, file)));
      
      await Promise.all(deletePromises);
    } catch (error) {
      console.error('Failed to clear cache:', error);
    }
  }

  async isExpired(key: string): Promise<boolean> {
    try {
      const filePath = this.getCacheFilePath(key);
      const content = await fs.readFile(filePath, 'utf-8');
      const entry = safeJsonParse<CacheEntry<any> | null>(content, null);

      if (!entry) {
        return true;
      }

      return isExpired(entry.timestamp, entry.ttl);
    } catch (error) {
      return true; // 如果无法读取，认为已过期
    }
  }

  /**
   * 获取缓存统计信息
   */
  async getStats(): Promise<{
    totalFiles: number;
    totalSize: number;
    expiredFiles: number;
  }> {
    try {
      const files = await fs.readdir(this.cacheDir);
      const jsonFiles = files.filter(file => file.endsWith('.json'));
      
      let totalSize = 0;
      let expiredFiles = 0;

      for (const file of jsonFiles) {
        const filePath = join(this.cacheDir, file);
        const stats = await fs.stat(filePath);
        totalSize += stats.size;

        // 检查是否过期
        const key = file.replace('.json', '');
        if (await this.isExpired(key)) {
          expiredFiles++;
        }
      }

      return {
        totalFiles: jsonFiles.length,
        totalSize,
        expiredFiles,
      };
    } catch (error) {
      return {
        totalFiles: 0,
        totalSize: 0,
        expiredFiles: 0,
      };
    }
  }

  /**
   * 清理过期的缓存文件
   */
  async cleanupExpired(): Promise<number> {
    try {
      const files = await fs.readdir(this.cacheDir);
      const jsonFiles = files.filter(file => file.endsWith('.json'));
      
      let cleanedCount = 0;

      for (const file of jsonFiles) {
        const key = file.replace('.json', '');
        if (await this.isExpired(key)) {
          await this.delete(key);
          cleanedCount++;
        }
      }

      return cleanedCount;
    } catch (error) {
      console.error('Failed to cleanup expired cache:', error);
      return 0;
    }
  }
}