import { chromium } from 'playwright';
import { promises as fs } from 'fs';
import path from 'path';
import { ErrorType } from '../types/index.js';
import { GeneratorError } from '../types/index.js';
import { getLogger } from './Logger.js';
import { getRetryManager } from './RetryManager.js';
export class ImageGenerator {
    /**
     * Generate an image from report data with performance optimizations
     */
    static async generateImage(data, config = {}) {
        const endTiming = this.logger.startTiming('ImageGenerator.generateImage');
        const finalConfig = { ...this.DEFAULT_CONFIG, ...config };
        const retryManager = getRetryManager();
        const generationStart = Date.now();
        this.logger.info('Starting optimized image generation', 'IMAGE_GENERATOR', {
            managerName: data.managerName,
            holdingsCount: data.holdings.length,
            config: finalConfig
        });
        // Monitor memory before generation
        this.monitorMemoryUsage();
        try {
            const result = await retryManager.executeWithRetry(async () => {
                const browser = await this.setupBrowser();
                // Use optimized context if available, otherwise create new page
                const page = this.context ?
                    await this.context.newPage() :
                    await browser.newPage();
                try {
                    const pageLoadStart = Date.now();
                    // Create the HTML content with embedded data
                    const htmlContent = await this.createHtmlContent(data);
                    this.logger.debug('HTML content created', 'IMAGE_GENERATOR');
                    // Set content and wait for it to load
                    await page.setContent(htmlContent, {
                        waitUntil: 'networkidle',
                        timeout: finalConfig.timeout
                    });
                    this.performanceMetrics.pageLoadTime = Date.now() - pageLoadStart;
                    this.logger.debug(`Page loaded in ${this.performanceMetrics.pageLoadTime}ms`, 'IMAGE_GENERATOR');
                    // Wait for React rendering to complete
                    const renderStart = Date.now();
                    try {
                        await page.waitForFunction(() => window.renderComplete === true, { timeout: finalConfig.timeout });
                    }
                    catch (error) {
                        // If timeout, check if the page at least loaded
                        const hasContent = await page.locator('.chart-container').count();
                        if (hasContent === 0) {
                            throw error; // Re-throw if no content at all
                        }
                        // Continue if we have some content, even without the complete flag
                        this.logger.warn('Render complete flag not set, but content exists', 'IMAGE_GENERATOR');
                    }
                    this.performanceMetrics.renderTime = Date.now() - renderStart;
                    this.logger.debug(`React rendered in ${this.performanceMetrics.renderTime}ms`, 'IMAGE_GENERATOR');
                    // Additional small wait for any final layout adjustments
                    await page.waitForTimeout(200);
                    // Take screenshot with performance monitoring
                    const screenshotStart = Date.now();
                    const screenshot = await this.captureScreenshot(page, finalConfig);
                    this.performanceMetrics.screenshotTime = Date.now() - screenshotStart;
                    this.logger.debug(`Screenshot captured in ${this.performanceMetrics.screenshotTime}ms`, 'IMAGE_GENERATOR');
                    // Get browser memory usage if available
                    try {
                        const browserMemory = await page.evaluate(() => {
                            return performance.memory ?
                                performance.memory.usedJSHeapSize : 0;
                        });
                        this.performanceMetrics.browserMemory = Math.round(browserMemory / 1024 / 1024); // MB
                    }
                    catch (error) {
                        // Browser memory API not available, continue without it
                    }
                    // Save the image
                    const outputPath = await this.saveImage(screenshot, finalConfig);
                    const totalTime = Date.now() - generationStart;
                    this.logger.info(`Image generated successfully in ${totalTime}ms: ${outputPath}`, 'IMAGE_GENERATOR', {
                        performanceMetrics: this.performanceMetrics
                    });
                    return outputPath;
                }
                finally {
                    await page.close();
                    // Monitor memory after page close
                    this.monitorMemoryUsage();
                }
            }, 'generateImage', {
                maxAttempts: finalConfig.retryCount + 1,
                retryableErrors: [ErrorType.BROWSER_ERROR, ErrorType.SCREENSHOT_ERROR, ErrorType.TIMEOUT_ERROR]
            });
            endTiming();
            return result;
        }
        catch (error) {
            endTiming();
            throw error;
        }
    }
    /**
     * Setup and return browser instance with optimized configuration
     */
    static async setupBrowser() {
        const startTime = Date.now();
        // Check if browser is still connected and healthy
        if (this.browser && this.browser.isConnected()) {
            try {
                // Test browser health by creating a quick page
                const testPage = await this.browser.newPage();
                await testPage.close();
                this.logger.debug('Reusing existing browser instance', 'IMAGE_GENERATOR');
                return this.browser;
            }
            catch (error) {
                this.logger.warn('Existing browser unhealthy, restarting', 'IMAGE_GENERATOR', { error });
                await this.closeBrowser();
            }
        }
        this.logger.info('Starting optimized browser...', 'IMAGE_GENERATOR');
        this.logger.incrementCounter('browserRestarts');
        try {
            // Memory and performance optimized browser args
            this.browser = await chromium.launch({
                headless: true,
                args: [
                    // Security and sandbox
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    // Memory optimization
                    '--disable-dev-shm-usage',
                    '--memory-pressure-off',
                    '--max_old_space_size=2048',
                    '--disable-background-timer-throttling',
                    '--disable-backgrounding-occluded-windows',
                    '--disable-renderer-backgrounding',
                    // Performance optimization
                    '--disable-gpu',
                    '--disable-gpu-sandbox',
                    '--disable-software-rasterizer',
                    '--disable-background-networking',
                    '--disable-default-apps',
                    '--disable-extensions',
                    '--disable-sync',
                    '--disable-translate',
                    '--hide-scrollbars',
                    '--mute-audio',
                    '--no-first-run',
                    '--no-default-browser-check',
                    // Resource optimization
                    '--disable-ipc-flooding-protection',
                    '--disable-hang-monitor',
                    '--disable-prompt-on-repost',
                    '--disable-domain-reliability',
                    '--disable-component-extensions-with-background-pages',
                    // Font optimization
                    '--disable-font-subpixel-positioning',
                    '--disable-features=TranslateUI,BlinkGenPropertyTrees'
                ]
            });
            // Create optimized browser context
            this.context = await this.browser.newContext({
                viewport: { width: 1080, height: 1350 },
                deviceScaleFactor: 1,
                hasTouch: false,
                isMobile: false,
                javaScriptEnabled: true,
                acceptDownloads: false,
                ignoreHTTPSErrors: true,
                bypassCSP: true
            });
            this.performanceMetrics.browserStartTime = Date.now() - startTime;
            this.logger.info(`Browser started successfully in ${this.performanceMetrics.browserStartTime}ms`, 'IMAGE_GENERATOR');
            // Monitor memory usage
            this.monitorMemoryUsage();
            return this.browser;
        }
        catch (error) {
            const generatorError = new GeneratorError(ErrorType.BROWSER_ERROR, `Failed to start browser: ${error instanceof Error ? error.message : String(error)}`, { originalError: error }, 'Unable to start the browser for image generation. This could be due to missing dependencies or system resource constraints.', [
                'Ensure Playwright dependencies are installed correctly',
                'Check available system memory and close other applications',
                'Try running with different browser arguments',
                'Restart your system if the issue persists'
            ], 'high');
            this.logger.logError(generatorError, 'IMAGE_GENERATOR');
            throw generatorError;
        }
    }
    /**
     * Capture screenshot from page
     */
    static async captureScreenshot(page, config) {
        const endTiming = this.logger.startTiming('ImageGenerator.captureScreenshot');
        try {
            // Find the chart container element
            const chartContainer = await page.locator('.chart-container').first();
            if (!(await chartContainer.count())) {
                const error = new GeneratorError(ErrorType.RENDER_ERROR, 'Chart container not found in rendered page', { pageUrl: page.url() }, 'The chart container element was not found in the rendered page. This indicates a rendering issue.', [
                    'Check that your data contains all required fields',
                    'Verify that the React components are rendering correctly',
                    'Ensure all CSS and JavaScript resources are loading',
                    'Try with simpler test data to isolate the issue'
                ], 'high');
                this.logger.logError(error, 'IMAGE_GENERATOR');
                throw error;
            }
            this.logger.debug('Chart container found, taking screenshot', 'IMAGE_GENERATOR');
            // Take screenshot of the specific element
            const screenshot = await chartContainer.screenshot({
                type: config.imageFormat === 'jpg' ? 'jpeg' : config.imageFormat,
                quality: config.imageFormat === 'jpg' ? config.quality : undefined,
                timeout: config.timeout
            });
            this.logger.debug(`Screenshot captured, size: ${screenshot.length} bytes`, 'IMAGE_GENERATOR');
            endTiming();
            return screenshot;
        }
        catch (error) {
            const generatorError = new GeneratorError(ErrorType.SCREENSHOT_ERROR, 'Failed to capture screenshot', { originalError: error }, 'Unable to capture the chart screenshot. This could be due to rendering issues or browser problems.', [
                'Check that the page is fully loaded before screenshot',
                'Verify browser has sufficient memory',
                'Try reducing image quality or size',
                'Restart the browser and try again'
            ], 'high');
            this.logger.logError(generatorError, 'IMAGE_GENERATOR');
            endTiming();
            throw generatorError;
        }
    }
    /**
     * Save image buffer to file
     */
    static async saveImage(imageBuffer, config) {
        const endTiming = this.logger.startTiming('ImageGenerator.saveImage');
        try {
            // Ensure output directory exists
            await fs.mkdir(config.outputDir, { recursive: true });
            this.logger.debug(`Output directory ensured: ${config.outputDir}`, 'IMAGE_GENERATOR');
            // Generate filename with current date
            const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
            const filename = `report_${date}.${config.imageFormat}`;
            const outputPath = path.join(config.outputDir, filename);
            // Write file
            await fs.writeFile(outputPath, imageBuffer);
            this.logger.info(`Image saved: ${outputPath} (${imageBuffer.length} bytes)`, 'IMAGE_GENERATOR');
            endTiming();
            return outputPath;
        }
        catch (error) {
            const generatorError = new GeneratorError(ErrorType.FILE_SYSTEM_ERROR, 'Failed to save image file', { originalError: error, outputDir: config.outputDir, imageSize: imageBuffer.length }, `Unable to save the generated image to "${config.outputDir}". This could be due to permission issues or insufficient disk space.`, [
                'Check that you have write permissions to the output directory',
                'Ensure sufficient disk space is available',
                'Verify the output directory path is valid',
                'Try running with elevated permissions if necessary'
            ], 'high');
            this.logger.logError(generatorError, 'IMAGE_GENERATOR');
            throw generatorError;
        }
    }
    /**
     * Monitor memory usage and log metrics
     */
    static monitorMemoryUsage() {
        const memUsage = process.memoryUsage();
        this.performanceMetrics.memoryUsage = {
            heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024), // MB
            heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024), // MB
            external: Math.round(memUsage.external / 1024 / 1024), // MB
            rss: Math.round(memUsage.rss / 1024 / 1024) // MB
        };
        this.logger.debug('Memory usage updated', 'IMAGE_GENERATOR', {
            memoryUsage: this.performanceMetrics.memoryUsage
        });
        // Warn if memory usage is high
        if (this.performanceMetrics.memoryUsage.heapUsed > 512) {
            this.logger.warn('High memory usage detected', 'IMAGE_GENERATOR', {
                heapUsedMB: this.performanceMetrics.memoryUsage.heapUsed
            });
        }
    }
    /**
     * Create HTML content with embedded React app and performance optimizations
     */
    static async createHtmlContent(_data) {
        return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=1080, initial-scale=1.0">
    <title>Investment Chart</title>
    
    <!-- Preload critical resources -->
    <link rel="preload" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" as="style">
    <link rel="preload" href="https://unpkg.com/react@18/umd/react.production.min.js" as="script">
    <link rel="preload" href="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js" as="script">
    
    <!-- Load CSS first for faster rendering -->
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
    <script src="https://cdn.tailwindcss.com"></script>
    
    <!-- Optimized inline styles -->
    <style>
        body { 
            margin: 0; 
            padding: 0; 
            font-family: 'Inter', system-ui, sans-serif;
            background: white;
            font-display: swap;
        }
        .chart-container {
            width: 1080px;
            height: 1350px;
            background: white;
            position: relative;
            contain: layout style paint;
        }
        .category-tag {
            display: inline-block;
            padding: 4px 8px;
            font-size: 12px;
            font-weight: 500;
            color: white;
            border-radius: 4px;
            will-change: auto;
        }
        .change-positive { 
            color: #10b981; 
            font-weight: 600; 
        }
        .change-negative { 
            color: #ef4444; 
            font-weight: 600; 
        }
        .sector-background {
            position: absolute;
            inset: 0;
            border-radius: 50%;
            will-change: auto;
        }
        /* Performance optimizations */
        * {
            box-sizing: border-box;
        }
        .stock-item {
            contain: layout style;
            transform: translateZ(0);
        }
        .manager-profile {
            contain: layout style;
            transform: translateZ(0);
        }
    </style>
</head>
<body>
    <div id="root"></div>
    
    <!-- Load React after DOM is ready -->
    <script src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
    <script src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
    
    <script>
        // Performance monitoring
        const perfStart = performance.now();
        
        const { useState, useEffect, memo, useMemo } = React;
        
        // Memoized components for better performance
        const StockListItem = memo(({ logoUrl, ticker, name, companyName, category, categoryColor, percentage, ytdChange }) => {
            const changeClass = ytdChange >= 0 ? 'change-positive' : 'change-negative';
            const changeSymbol = ytdChange >= 0 ? '+' : '';
            
            return React.createElement('div', {
                className: 'stock-item flex items-center justify-between py-3 px-4 border-b border-gray-100 last:border-b-0'
            }, [
                React.createElement('div', { className: 'flex items-center space-x-4', key: 'left' }, [
                    React.createElement('div', { className: 'w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center', key: 'logo' },
                        React.createElement('span', { className: 'text-sm font-bold text-gray-600' }, ticker.substring(0, 2))
                    ),
                    React.createElement('div', { key: 'info' }, [
                        React.createElement('div', { className: 'flex items-center space-x-2', key: 'name-row' }, [
                            React.createElement('span', { className: 'font-semibold text-gray-900', key: 'ticker' }, ticker),
                            React.createElement('span', { className: 'text-gray-600', key: 'name' }, name),
                            React.createElement('span', { 
                                className: 'category-tag', 
                                style: { backgroundColor: categoryColor },
                                key: 'category'
                            }, category)
                        ]),
                        React.createElement('div', { className: 'text-sm text-gray-500', key: 'company' }, companyName)
                    ])
                ]),
                React.createElement('div', { className: 'text-right', key: 'right' }, [
                    React.createElement('div', { className: 'text-lg font-bold text-gray-900', key: 'percentage' }, percentage),
                    React.createElement('div', { className: changeClass, key: 'change' }, 
                        changeSymbol + ytdChange.toFixed(2) + '%'
                    )
                ])
            ]);
        });
        
        const ManagerProfile = memo(({ name, photoUrl, sectorColors }) => {
            const gradientStyle = useMemo(() => ({
                background: \`conic-gradient(from 0deg, \${sectorColors.join(', ')})\`
            }), [sectorColors]);
            
            return React.createElement('div', { className: 'manager-profile relative' }, [
                React.createElement('div', { 
                    className: 'w-48 h-48 rounded-full mx-auto mb-4 relative overflow-hidden',
                    key: 'photo-container'
                }, [
                    React.createElement('div', { 
                        className: 'sector-background',
                        style: gradientStyle,
                        key: 'background'
                    }),
                    React.createElement('div', { 
                        className: 'absolute inset-2 bg-gray-200 rounded-full flex items-center justify-center',
                        key: 'photo'
                    },
                        React.createElement('span', { className: 'text-2xl font-bold text-gray-600' }, name.substring(0, 2))
                    )
                ]),
                React.createElement('h3', { 
                    className: 'text-xl font-bold text-center text-gray-900',
                    key: 'name'
                }, name)
            ]);
        });
        
        const BrandFooter = memo(({ brandLogo, dataSource, disclaimer }) => {
            return React.createElement('div', { className: 'mt-8 pt-6 border-t border-gray-200' }, [
                React.createElement('div', { className: 'flex items-center justify-between mb-4', key: 'header' }, [
                    React.createElement('div', { className: 'w-16 h-8 bg-gray-200 rounded flex items-center justify-center', key: 'logo' },
                        React.createElement('span', { className: 'text-xs font-bold text-gray-600' }, 'LOGO')
                    ),
                    React.createElement('div', { className: 'text-sm text-gray-600', key: 'source' }, dataSource)
                ]),
                React.createElement('div', { className: 'text-xs text-gray-500 leading-relaxed', key: 'disclaimer' }, disclaimer)
            ]);
        });
        
        const ReportImage = memo(({ data }) => {
            return React.createElement('div', { className: 'chart-container' },
                React.createElement('div', { className: 'p-8 h-full flex flex-col' }, [
                    React.createElement('div', { className: 'mb-8', key: 'header' }, [
                        React.createElement('h1', { className: 'text-4xl font-bold text-gray-900 mb-2', key: 'title' }, data.mainTitle),
                        React.createElement('h2', { className: 'text-2xl font-semibold text-orange-500', key: 'subtitle' }, data.subTitle)
                    ]),
                    React.createElement('div', { className: 'flex-1 flex', key: 'content' }, [
                        React.createElement('div', { className: 'w-1/3 pr-8', key: 'left' },
                            React.createElement(ManagerProfile, {
                                name: data.managerName,
                                photoUrl: data.managerPhoto,
                                sectorColors: data.sectorColors
                            })
                        ),
                        React.createElement('div', { className: 'w-2/3', key: 'right' },
                            React.createElement('div', { className: 'space-y-4' },
                                data.holdings.map((holding, index) =>
                                    React.createElement(StockListItem, {
                                        key: holding.ticker,
                                        logoUrl: holding.logo,
                                        ticker: holding.ticker,
                                        name: holding.name,
                                        companyName: holding.companyName,
                                        category: holding.category,
                                        categoryColor: holding.categoryColor,
                                        percentage: holding.percentage,
                                        ytdChange: holding.ytdChange
                                    })
                                )
                            )
                        )
                    ]),
                    React.createElement(BrandFooter, {
                        key: 'footer',
                        brandLogo: data.brandLogo,
                        dataSource: data.dataSource,
                        disclaimer: data.disclaimer
                    })
                ])
            );
        });
        
        // Performance-optimized App component
        const App = () => {
            const [renderTime, setRenderTime] = useState(0);
            
            useEffect(() => {
                const renderEnd = performance.now();
                setRenderTime(renderEnd - perfStart);
                
                // Signal that rendering is complete
                window.renderComplete = true;
                window.renderTime = renderEnd - perfStart;
                
                // Fallback: set complete flag after a short delay if not already set
                setTimeout(() => {
                    if (!window.renderComplete) {
                        window.renderComplete = true;
                    }
                }, 100);
            }, []);
            
            return React.createElement(ReportImage, { data: window.chartData });
        };
        
        // Additional fallback: set renderComplete after DOM is ready
        document.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => {
                if (!window.renderComplete) {
                    console.log('Setting renderComplete as fallback');
                    window.renderComplete = true;
                }
            }, 2000); // 2 second fallback
        });
        
        // Wait for data to be injected and render
        function waitForDataAndRender() {
            if (window.chartData) {
                try {
                    ReactDOM.render(React.createElement(App), document.getElementById('root'));
                } catch (error) {
                    console.error('Render error:', error);
                    window.renderComplete = true; // Set to true even on error to prevent timeout
                }
            } else {
                setTimeout(waitForDataAndRender, 10);
            }
        }
        
        // Start the rendering process
        waitForDataAndRender();
    </script>
</body>
</html>`;
    }
    /**
     * Close browser instance and cleanup resources
     */
    static async closeBrowser() {
        try {
            if (this.context) {
                await this.context.close();
                this.context = null;
                this.logger.debug('Browser context closed', 'IMAGE_GENERATOR');
            }
            if (this.browser) {
                await this.browser.close();
                this.browser = null;
                this.logger.info('Browser closed successfully', 'IMAGE_GENERATOR');
            }
            // Clear resource cache
            this.resourceCache = {
                htmlTemplate: null,
                cssContent: null,
                lastCacheTime: 0
            };
        }
        catch (error) {
            this.logger.warn('Error closing browser', 'IMAGE_GENERATOR', { error });
        }
    }
    /**
     * Get comprehensive performance metrics
     */
    static getPerformanceMetrics() {
        return { ...this.performanceMetrics };
    }
    /**
     * Clear resource cache manually
     */
    static clearCache() {
        this.resourceCache = {
            htmlTemplate: null,
            cssContent: null,
            lastCacheTime: 0
        };
        this.logger.info('Resource cache cleared', 'IMAGE_GENERATOR');
    }
    /**
     * Force garbage collection if available
     */
    static forceGarbageCollection() {
        if (global.gc) {
            global.gc();
            this.logger.debug('Forced garbage collection', 'IMAGE_GENERATOR');
            this.monitorMemoryUsage();
        }
        else {
            this.logger.debug('Garbage collection not available', 'IMAGE_GENERATOR');
        }
    }
    /**
     * Optimize memory usage by cleaning up resources
     */
    static async optimizeMemory() {
        // Clear cache if memory usage is high
        if (this.performanceMetrics.memoryUsage.heapUsed > 256) {
            this.clearCache();
        }
        // Force garbage collection if available
        this.forceGarbageCollection();
        // If memory is still high, restart browser
        if (this.performanceMetrics.memoryUsage.heapUsed > 512) {
            this.logger.warn('High memory usage detected, restarting browser', 'IMAGE_GENERATOR');
            await this.closeBrowser();
        }
    }
    /**
     * Get memory usage statistics
     */
    static getMemoryStats() {
        return {
            current: this.performanceMetrics.memoryUsage,
            browserMemory: this.performanceMetrics.browserMemory,
            cacheStatus: {
                htmlCached: this.resourceCache.htmlTemplate !== null,
                cacheAge: Date.now() - this.resourceCache.lastCacheTime
            }
        };
    }
}
ImageGenerator.browser = null;
ImageGenerator.context = null;
ImageGenerator.logger = getLogger();
ImageGenerator.resourceCache = {
    htmlTemplate: null,
    cssContent: null,
    lastCacheTime: 0
};
// private static readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes
ImageGenerator.DEFAULT_CONFIG = {
    outputDir: 'output',
    imageFormat: 'png',
    quality: 90,
    timeout: 10000, // 10 seconds
    retryCount: 3
};
ImageGenerator.performanceMetrics = {
    browserStartTime: 0,
    pageLoadTime: 0,
    renderTime: 0,
    screenshotTime: 0,
    memoryUsage: {
        heapUsed: 0,
        heapTotal: 0,
        external: 0,
        rss: 0
    }
};
//# sourceMappingURL=ImageGenerator.js.map