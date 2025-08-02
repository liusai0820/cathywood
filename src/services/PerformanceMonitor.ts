/**
 * Performance monitoring service for the investment chart generator
 * Tracks memory usage, generation times, and provides optimization recommendations
 */

import { getLogger } from './Logger.js';

interface PerformanceSnapshot {
  timestamp: number;
  memoryUsage: NodeJS.MemoryUsage;
  generationTime?: number;
  browserStartTime?: number;
  renderTime?: number;
  screenshotTime?: number;
}

interface PerformanceThresholds {
  maxMemoryMB: number;
  maxGenerationTimeMs: number;
  maxBrowserStartTimeMs: number;
  maxRenderTimeMs: number;
}

export class PerformanceMonitor {
  private static instance: PerformanceMonitor | null = null;
  private logger = getLogger();
  private snapshots: PerformanceSnapshot[] = [];
  private readonly maxSnapshots = 100;
  private readonly thresholds: PerformanceThresholds = {
    maxMemoryMB: 512,
    maxGenerationTimeMs: 10000,
    maxBrowserStartTimeMs: 3000,
    maxRenderTimeMs: 2000
  };

  private constructor() {}

  static getInstance(): PerformanceMonitor {
    if (!this.instance) {
      this.instance = new PerformanceMonitor();
    }
    return this.instance;
  }

  /**
   * Take a performance snapshot
   */
  takeSnapshot(additionalMetrics?: Partial<PerformanceSnapshot>): PerformanceSnapshot {
    const snapshot: PerformanceSnapshot = {
      timestamp: Date.now(),
      memoryUsage: process.memoryUsage(),
      ...additionalMetrics
    };

    this.snapshots.push(snapshot);

    // Keep only the most recent snapshots
    if (this.snapshots.length > this.maxSnapshots) {
      this.snapshots = this.snapshots.slice(-this.maxSnapshots);
    }

    this.logger.debug('Performance snapshot taken', 'PERFORMANCE_MONITOR', {
      memoryMB: Math.round(snapshot.memoryUsage.heapUsed / 1024 / 1024),
      generationTime: snapshot.generationTime,
      browserStartTime: snapshot.browserStartTime,
      renderTime: snapshot.renderTime,
      screenshotTime: snapshot.screenshotTime
    });

    // Check for performance issues
    this.checkPerformanceThresholds(snapshot);

    return snapshot;
  }

  /**
   * Check if current performance metrics exceed thresholds
   */
  private checkPerformanceThresholds(snapshot: PerformanceSnapshot): void {
    const memoryMB = Math.round(snapshot.memoryUsage.heapUsed / 1024 / 1024);
    const warnings: string[] = [];

    if (memoryMB > this.thresholds.maxMemoryMB) {
      warnings.push(`High memory usage: ${memoryMB}MB (threshold: ${this.thresholds.maxMemoryMB}MB)`);
    }

    if (snapshot.generationTime && snapshot.generationTime > this.thresholds.maxGenerationTimeMs) {
      warnings.push(`Slow generation: ${snapshot.generationTime}ms (threshold: ${this.thresholds.maxGenerationTimeMs}ms)`);
    }

    if (snapshot.browserStartTime && snapshot.browserStartTime > this.thresholds.maxBrowserStartTimeMs) {
      warnings.push(`Slow browser start: ${snapshot.browserStartTime}ms (threshold: ${this.thresholds.maxBrowserStartTimeMs}ms)`);
    }

    if (snapshot.renderTime && snapshot.renderTime > this.thresholds.maxRenderTimeMs) {
      warnings.push(`Slow render: ${snapshot.renderTime}ms (threshold: ${this.thresholds.maxRenderTimeMs}ms)`);
    }

    if (warnings.length > 0) {
      this.logger.warn('Performance threshold exceeded', 'PERFORMANCE_MONITOR', {
        warnings,
        snapshot: {
          memoryMB,
          generationTime: snapshot.generationTime,
          browserStartTime: snapshot.browserStartTime,
          renderTime: snapshot.renderTime
        }
      });
    }
  }

  /**
   * Get performance statistics
   */
  getStats(): {
    totalSnapshots: number;
    averageMemoryMB: number;
    averageGenerationTime: number;
    memoryTrend: 'increasing' | 'decreasing' | 'stable';
    recommendations: string[];
  } {
    if (this.snapshots.length === 0) {
      return {
        totalSnapshots: 0,
        averageMemoryMB: 0,
        averageGenerationTime: 0,
        memoryTrend: 'stable',
        recommendations: []
      };
    }

    const recentSnapshots = this.snapshots.slice(-10);
    const averageMemoryMB = Math.round(
      recentSnapshots.reduce((sum, s) => sum + s.memoryUsage.heapUsed, 0) / 
      recentSnapshots.length / 1024 / 1024
    );

    const generationTimes = recentSnapshots
      .filter(s => s.generationTime)
      .map(s => s.generationTime!);
    const averageGenerationTime = generationTimes.length > 0 ?
      Math.round(generationTimes.reduce((sum, t) => sum + t, 0) / generationTimes.length) : 0;

    // Calculate memory trend
    let memoryTrend: 'increasing' | 'decreasing' | 'stable' = 'stable';
    if (recentSnapshots.length >= 5) {
      const firstHalf = recentSnapshots.slice(0, Math.floor(recentSnapshots.length / 2));
      const secondHalf = recentSnapshots.slice(Math.floor(recentSnapshots.length / 2));
      
      const firstHalfAvg = firstHalf.reduce((sum, s) => sum + s.memoryUsage.heapUsed, 0) / firstHalf.length;
      const secondHalfAvg = secondHalf.reduce((sum, s) => sum + s.memoryUsage.heapUsed, 0) / secondHalf.length;
      
      const difference = (secondHalfAvg - firstHalfAvg) / firstHalfAvg;
      if (difference > 0.1) {
        memoryTrend = 'increasing';
      } else if (difference < -0.1) {
        memoryTrend = 'decreasing';
      }
    }

    // Generate recommendations
    const recommendations = this.generateRecommendations(averageMemoryMB, averageGenerationTime, memoryTrend);

    return {
      totalSnapshots: this.snapshots.length,
      averageMemoryMB,
      averageGenerationTime,
      memoryTrend,
      recommendations
    };
  }

  /**
   * Generate performance optimization recommendations
   */
  private generateRecommendations(
    averageMemoryMB: number, 
    averageGenerationTime: number, 
    memoryTrend: 'increasing' | 'decreasing' | 'stable'
  ): string[] {
    const recommendations: string[] = [];

    if (averageMemoryMB > this.thresholds.maxMemoryMB) {
      recommendations.push('Consider restarting the browser instance to free memory');
      recommendations.push('Clear resource cache more frequently');
    }

    if (memoryTrend === 'increasing') {
      recommendations.push('Memory usage is increasing - monitor for memory leaks');
      recommendations.push('Consider implementing more aggressive garbage collection');
    }

    if (averageGenerationTime > this.thresholds.maxGenerationTimeMs) {
      recommendations.push('Generation time is slow - consider optimizing React components');
      recommendations.push('Check if browser reuse is working properly');
    }

    if (averageMemoryMB > 256 && averageGenerationTime > 5000) {
      recommendations.push('Both memory and time are high - consider system resource optimization');
    }

    if (recommendations.length === 0) {
      recommendations.push('Performance is within acceptable thresholds');
    }

    return recommendations;
  }

  /**
   * Get recent performance trend
   */
  getTrend(metric: 'memory' | 'generationTime', samples: number = 10): number[] {
    const recentSnapshots = this.snapshots.slice(-samples);
    
    if (metric === 'memory') {
      return recentSnapshots.map(s => Math.round(s.memoryUsage.heapUsed / 1024 / 1024));
    } else {
      return recentSnapshots
        .filter(s => s.generationTime)
        .map(s => s.generationTime!);
    }
  }

  /**
   * Clear all performance data
   */
  clear(): void {
    this.snapshots = [];
    this.logger.info('Performance monitor data cleared', 'PERFORMANCE_MONITOR');
  }

  /**
   * Export performance data for analysis
   */
  exportData(): {
    snapshots: PerformanceSnapshot[];
    stats: {
      totalSnapshots: number;
      averageMemoryMB: number;
      averageGenerationTime: number;
      memoryTrend: 'increasing' | 'decreasing' | 'stable';
      recommendations: string[];
    };
    thresholds: PerformanceThresholds;
  } {
    return {
      snapshots: [...this.snapshots],
      stats: this.getStats(),
      thresholds: { ...this.thresholds }
    };
  }
}

// Export singleton instance
export const getPerformanceMonitor = (): PerformanceMonitor => {
  return PerformanceMonitor.getInstance();
};