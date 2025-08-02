import { Browser, Page } from 'playwright';
import type { ReportData, GeneratorConfig } from '../types/index.js';
interface PerformanceMetrics {
    browserStartTime: number;
    pageLoadTime: number;
    renderTime: number;
    screenshotTime: number;
    memoryUsage: {
        heapUsed: number;
        heapTotal: number;
        external: number;
        rss: number;
    };
    browserMemory?: number;
}
export declare class ImageGenerator {
    private static browser;
    private static context;
    private static logger;
    private static resourceCache;
    private static readonly DEFAULT_CONFIG;
    private static performanceMetrics;
    /**
     * Generate an image from report data with performance optimizations
     */
    static generateImage(data: ReportData, config?: Partial<GeneratorConfig>): Promise<string>;
    /**
     * Setup and return browser instance with optimized configuration
     */
    static setupBrowser(): Promise<Browser>;
    /**
     * Capture screenshot from page
     */
    static captureScreenshot(page: Page, config: GeneratorConfig): Promise<Buffer>;
    /**
     * Save image buffer to file
     */
    private static saveImage;
    /**
     * Monitor memory usage and log metrics
     */
    private static monitorMemoryUsage;
    /**
     * Create HTML content with embedded React app and performance optimizations
     */
    private static createHtmlContent;
    /**
     * Close browser instance and cleanup resources
     */
    static closeBrowser(): Promise<void>;
    /**
     * Get comprehensive performance metrics
     */
    static getPerformanceMetrics(): PerformanceMetrics;
    /**
     * Clear resource cache manually
     */
    static clearCache(): void;
    /**
     * Force garbage collection if available
     */
    static forceGarbageCollection(): void;
    /**
     * Optimize memory usage by cleaning up resources
     */
    static optimizeMemory(): Promise<void>;
    /**
     * Get memory usage statistics
     */
    static getMemoryStats(): {
        current: {
            heapUsed: number;
            heapTotal: number;
            external: number;
            rss: number;
        };
        browserMemory?: number;
        cacheStatus: {
            htmlCached: boolean;
            cacheAge: number;
        };
    };
}
export {};
//# sourceMappingURL=ImageGenerator.d.ts.map