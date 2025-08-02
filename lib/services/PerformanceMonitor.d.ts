/**
 * Performance monitoring service for the investment chart generator
 * Tracks memory usage, generation times, and provides optimization recommendations
 */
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
export declare class PerformanceMonitor {
    private static instance;
    private logger;
    private snapshots;
    private readonly maxSnapshots;
    private readonly thresholds;
    private constructor();
    static getInstance(): PerformanceMonitor;
    /**
     * Take a performance snapshot
     */
    takeSnapshot(additionalMetrics?: Partial<PerformanceSnapshot>): PerformanceSnapshot;
    /**
     * Check if current performance metrics exceed thresholds
     */
    private checkPerformanceThresholds;
    /**
     * Get performance statistics
     */
    getStats(): {
        totalSnapshots: number;
        averageMemoryMB: number;
        averageGenerationTime: number;
        memoryTrend: 'increasing' | 'decreasing' | 'stable';
        recommendations: string[];
    };
    /**
     * Generate performance optimization recommendations
     */
    private generateRecommendations;
    /**
     * Get recent performance trend
     */
    getTrend(metric: 'memory' | 'generationTime', samples?: number): number[];
    /**
     * Clear all performance data
     */
    clear(): void;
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
    };
}
export declare const getPerformanceMonitor: () => PerformanceMonitor;
export {};
//# sourceMappingURL=PerformanceMonitor.d.ts.map