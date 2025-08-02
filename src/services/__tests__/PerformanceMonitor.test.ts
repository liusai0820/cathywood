/**
 * Tests for PerformanceMonitor service
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { getPerformanceMonitor } from '../PerformanceMonitor.js';

describe('PerformanceMonitor', () => {
  let performanceMonitor: ReturnType<typeof getPerformanceMonitor>;

  beforeEach(() => {
    performanceMonitor = getPerformanceMonitor();
    performanceMonitor.clear();
  });

  describe('takeSnapshot', () => {
    it('should take a performance snapshot', () => {
      const snapshot = performanceMonitor.takeSnapshot();
      
      expect(snapshot).toHaveProperty('timestamp');
      expect(snapshot).toHaveProperty('memoryUsage');
      expect(snapshot.memoryUsage).toHaveProperty('heapUsed');
      expect(snapshot.memoryUsage).toHaveProperty('heapTotal');
      expect(snapshot.memoryUsage).toHaveProperty('external');
      expect(snapshot.memoryUsage).toHaveProperty('rss');
    });

    it('should include additional metrics when provided', () => {
      const additionalMetrics = {
        generationTime: 5000,
        browserStartTime: 2000,
        renderTime: 1500
      };

      const snapshot = performanceMonitor.takeSnapshot(additionalMetrics);
      
      expect(snapshot.generationTime).toBe(5000);
      expect(snapshot.browserStartTime).toBe(2000);
      expect(snapshot.renderTime).toBe(1500);
    });

    it('should limit the number of snapshots stored', () => {
      // Take more than the max snapshots (100)
      for (let i = 0; i < 105; i++) {
        performanceMonitor.takeSnapshot();
      }

      const stats = performanceMonitor.getStats();
      expect(stats.totalSnapshots).toBe(100);
    });
  });

  describe('getStats', () => {
    it('should return empty stats when no snapshots exist', () => {
      const stats = performanceMonitor.getStats();
      
      expect(stats.totalSnapshots).toBe(0);
      expect(stats.averageMemoryMB).toBe(0);
      expect(stats.averageGenerationTime).toBe(0);
      expect(stats.memoryTrend).toBe('stable');
      expect(stats.recommendations).toBeInstanceOf(Array);
    });

    it('should calculate average memory usage correctly', () => {
      // Take a few snapshots
      performanceMonitor.takeSnapshot();
      performanceMonitor.takeSnapshot();
      performanceMonitor.takeSnapshot();

      const stats = performanceMonitor.getStats();
      
      expect(stats.totalSnapshots).toBe(3);
      expect(stats.averageMemoryMB).toBeGreaterThan(0);
    });

    it('should calculate average generation time correctly', () => {
      performanceMonitor.takeSnapshot({ generationTime: 3000 });
      performanceMonitor.takeSnapshot({ generationTime: 4000 });
      performanceMonitor.takeSnapshot({ generationTime: 5000 });

      const stats = performanceMonitor.getStats();
      
      expect(stats.averageGenerationTime).toBe(4000);
    });

    it('should detect increasing memory trend', () => {
      // Simulate increasing memory usage
      const baseMemory = process.memoryUsage().heapUsed;
      
      for (let i = 0; i < 10; i++) {
        // Mock increasing memory usage
        const mockSnapshot = {
          timestamp: Date.now(),
          memoryUsage: {
            ...process.memoryUsage(),
            heapUsed: baseMemory + (i * 10000000) // Increase by 10MB each time
          }
        };
        
        performanceMonitor['snapshots'].push(mockSnapshot);
      }

      const stats = performanceMonitor.getStats();
      expect(stats.memoryTrend).toBe('increasing');
    });
  });

  describe('getTrend', () => {
    it('should return memory trend data', () => {
      performanceMonitor.takeSnapshot();
      performanceMonitor.takeSnapshot();
      performanceMonitor.takeSnapshot();

      const memoryTrend = performanceMonitor.getTrend('memory', 3);
      
      expect(memoryTrend).toBeInstanceOf(Array);
      expect(memoryTrend).toHaveLength(3);
      expect(memoryTrend.every(val => typeof val === 'number')).toBe(true);
    });

    it('should return generation time trend data', () => {
      performanceMonitor.takeSnapshot({ generationTime: 3000 });
      performanceMonitor.takeSnapshot({ generationTime: 4000 });
      performanceMonitor.takeSnapshot({ generationTime: 5000 });

      const timeTrend = performanceMonitor.getTrend('generationTime', 3);
      
      expect(timeTrend).toEqual([3000, 4000, 5000]);
    });
  });

  describe('clear', () => {
    it('should clear all snapshots', () => {
      performanceMonitor.takeSnapshot();
      performanceMonitor.takeSnapshot();
      
      expect(performanceMonitor.getStats().totalSnapshots).toBe(2);
      
      performanceMonitor.clear();
      
      expect(performanceMonitor.getStats().totalSnapshots).toBe(0);
    });
  });

  describe('exportData', () => {
    it('should export performance data', () => {
      performanceMonitor.takeSnapshot({ generationTime: 5000 });
      
      const exportedData = performanceMonitor.exportData();
      
      expect(exportedData).toHaveProperty('snapshots');
      expect(exportedData).toHaveProperty('stats');
      expect(exportedData).toHaveProperty('thresholds');
      expect(exportedData.snapshots).toHaveLength(1);
      expect(exportedData.stats.totalSnapshots).toBe(1);
    });
  });

  describe('recommendations', () => {
    it('should provide recommendations for high memory usage', () => {
      // Mock high memory usage
      const highMemorySnapshot = {
        timestamp: Date.now(),
        memoryUsage: {
          ...process.memoryUsage(),
          heapUsed: 600 * 1024 * 1024 // 600MB
        }
      };
      
      performanceMonitor['snapshots'].push(highMemorySnapshot);

      const stats = performanceMonitor.getStats();
      
      expect(stats.recommendations.some(rec => 
        rec.includes('browser instance') || rec.includes('cache')
      )).toBe(true);
    });

    it('should provide recommendations for slow generation', () => {
      performanceMonitor.takeSnapshot({ generationTime: 15000 }); // 15 seconds

      const stats = performanceMonitor.getStats();
      
      expect(stats.recommendations.some(rec => 
        rec.includes('slow') || rec.includes('optimizing')
      )).toBe(true);
    });

    it('should indicate good performance when thresholds are met', () => {
      performanceMonitor.takeSnapshot({ generationTime: 3000 }); // 3 seconds

      const stats = performanceMonitor.getStats();
      
      expect(stats.recommendations.some(rec => 
        rec.includes('acceptable thresholds')
      )).toBe(true);
    });
  });
});