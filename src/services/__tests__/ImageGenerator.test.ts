import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { ReportData, GeneratorConfig } from '@/types';
import { GeneratorError } from '@/types';

// Mock Playwright
vi.mock('playwright', () => ({
  chromium: {
    launch: vi.fn()
  }
}));

// Mock fs
vi.mock('fs', () => ({
  promises: {
    mkdir: vi.fn(),
    writeFile: vi.fn()
  }
}));

// Import after mocks
import { ImageGenerator } from '../ImageGenerator';
import { chromium } from 'playwright';
import { promises as fs } from 'fs';

describe('ImageGenerator', () => {
  // Get references to mocked functions
  const mockChromiumLaunch = vi.mocked(chromium.launch);
  const mockFsMkdir = vi.mocked(fs.mkdir);
  const mockFsWriteFile = vi.mocked(fs.writeFile);

  // Create mock objects
  const mockPage = {
    setViewportSize: vi.fn(),
    setContent: vi.fn(),
    waitForLoadState: vi.fn(),
    waitForTimeout: vi.fn(),
    locator: vi.fn(() => ({
      first: vi.fn(() => ({
        count: vi.fn(() => Promise.resolve(1)),
        screenshot: vi.fn(() => Promise.resolve(Buffer.from('fake-image-data')))
      }))
    })),
    close: vi.fn(),
    evaluate: vi.fn(() => Promise.resolve({
      loadTime: 100,
      renderTime: 50,
      memoryUsage: 1024000
    }))
  };

  const mockBrowser = {
    newPage: vi.fn(() => Promise.resolve(mockPage)),
    close: vi.fn(),
    isConnected: vi.fn(() => true)
  };

  const mockData: ReportData = {
    managerName: "Test Manager",
    managerPhoto: "assets/test-manager.png",
    mainTitle: "测试标题",
    subTitle: "测试副标题",
    brandLogo: "assets/test-logo.png",
    dataSource: "测试数据源",
    disclaimer: "测试免责声明",
    sectorColors: ["#3b82f6", "#f97316", "#06b6d4"],
    holdings: [
      {
        logo: "assets/logos/test.svg",
        ticker: "TEST",
        name: "测试公司",
        companyName: "Test Company Inc",
        category: "测试行业",
        categoryColor: "#3b82f6",
        percentage: "10.00%",
        ytdChange: 5.5
      },
      {
        logo: "assets/logos/test2.svg",
        ticker: "TEST2",
        name: "测试公司2",
        companyName: "Test Company 2 Inc",
        category: "测试行业2",
        categoryColor: "#f97316",
        percentage: "8.50%",
        ytdChange: -3.2
      }
    ]
  };

  const mockConfig: GeneratorConfig = {
    outputDir: 'test-output',
    imageFormat: 'png',
    quality: 90,
    timeout: 5000,
    retryCount: 2
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Setup default mock behavior
    mockChromiumLaunch.mockResolvedValue(mockBrowser as any);
  });

  afterEach(async () => {
    // Clean up browser instance
    await ImageGenerator.closeBrowser();
  });

  describe('setupBrowser', () => {
    it('should launch browser with correct configuration', async () => {
      const browser = await ImageGenerator.setupBrowser();

      expect(mockChromiumLaunch).toHaveBeenCalledWith({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--no-first-run',
          '--no-default-browser-check',
          '--disable-default-apps',
          '--disable-extensions'
        ]
      });
      expect(browser).toBe(mockBrowser);
    });

    it('should reuse existing browser if connected', async () => {
      // First call
      await ImageGenerator.setupBrowser();
      expect(mockChromiumLaunch).toHaveBeenCalledTimes(1);

      // Second call should reuse browser
      await ImageGenerator.setupBrowser();
      expect(mockChromiumLaunch).toHaveBeenCalledTimes(1);
    });

    it('should create new browser if existing one is not connected', async () => {
      // First call
      await ImageGenerator.setupBrowser();
      expect(mockChromiumLaunch).toHaveBeenCalledTimes(1);

      // Mock browser as disconnected
      mockBrowser.isConnected.mockReturnValue(false);

      // Second call should create new browser
      await ImageGenerator.setupBrowser();
      expect(mockChromiumLaunch).toHaveBeenCalledTimes(2);
    });
  });

  describe('captureScreenshot', () => {
    it('should capture screenshot successfully', async () => {
      const browser = await ImageGenerator.setupBrowser();
      const page = await browser.newPage();
      
      const screenshot = await ImageGenerator.captureScreenshot(page, mockConfig);

      expect(mockPage.locator).toHaveBeenCalledWith('.chart-container');
      expect(screenshot).toEqual(Buffer.from('fake-image-data'));
    });

    it('should throw error if chart container not found', async () => {
      const browser = await ImageGenerator.setupBrowser();
      const page = await browser.newPage();
      
      // Mock no chart container found
      mockPage.locator.mockReturnValue({
        first: vi.fn(() => ({
          count: vi.fn(() => Promise.resolve(0)),
          screenshot: vi.fn(() => Promise.resolve(Buffer.from('fake-image-data')))
        }))
      });

      await expect(ImageGenerator.captureScreenshot(page, mockConfig))
        .rejects.toThrow(GeneratorError);
    });

    it('should handle screenshot errors', async () => {
      const browser = await ImageGenerator.setupBrowser();
      const page = await browser.newPage();
      
      // Mock screenshot error
      mockPage.locator.mockReturnValue({
        first: vi.fn(() => ({
          count: vi.fn(() => Promise.resolve(1)),
          screenshot: vi.fn(() => Promise.reject(new Error('Screenshot failed')))
        }))
      });

      await expect(ImageGenerator.captureScreenshot(page, mockConfig))
        .rejects.toThrow(GeneratorError);
    });
  });

  describe('generateImage', () => {
    beforeEach(() => {
      // Reset mocks to successful state
      mockPage.setViewportSize.mockResolvedValue(undefined);
      mockPage.setContent.mockResolvedValue(undefined);
      mockPage.waitForLoadState.mockResolvedValue(undefined);
      mockPage.waitForTimeout.mockResolvedValue(undefined);
      mockPage.locator.mockReturnValue({
        first: vi.fn(() => ({
          count: vi.fn(() => Promise.resolve(1)),
          screenshot: vi.fn(() => Promise.resolve(Buffer.from('fake-image-data')))
        }))
      });
      mockPage.close.mockResolvedValue(undefined);
      
      mockFsMkdir.mockResolvedValue(undefined);
      mockFsWriteFile.mockResolvedValue(undefined);
    });

    it('should generate image successfully with default config', async () => {
      const outputPath = await ImageGenerator.generateImage(mockData);

      expect(mockPage.setViewportSize).toHaveBeenCalledWith({ width: 1080, height: 1350 });
      expect(mockPage.setContent).toHaveBeenCalled();
      expect(mockPage.waitForLoadState).toHaveBeenCalledWith('networkidle');
      expect(mockPage.waitForTimeout).toHaveBeenCalledWith(1000);
      expect(mockFsMkdir).toHaveBeenCalledWith('output', { recursive: true });
      expect(mockFsWriteFile).toHaveBeenCalled();
      expect(outputPath).toMatch(/^output\/report_\d{4}-\d{2}-\d{2}\.png$/);
    });

    it('should generate image successfully with custom config', async () => {
      const customConfig: Partial<GeneratorConfig> = {
        outputDir: 'custom-output',
        imageFormat: 'jpg',
        quality: 80
      };

      const outputPath = await ImageGenerator.generateImage(mockData, customConfig);

      expect(mockFsMkdir).toHaveBeenCalledWith('custom-output', { recursive: true });
      expect(outputPath).toMatch(/^custom-output\/report_\d{4}-\d{2}-\d{2}\.jpg$/);
    });

    it('should retry on failure and succeed', async () => {
      let attemptCount = 0;
      mockPage.setContent.mockImplementation(() => {
        attemptCount++;
        if (attemptCount === 1) {
          return Promise.reject(new Error('First attempt failed'));
        }
        return Promise.resolve();
      });

      const outputPath = await ImageGenerator.generateImage(mockData, { retryCount: 2 });

      expect(mockPage.setContent).toHaveBeenCalledTimes(2);
      expect(outputPath).toMatch(/^output\/report_\d{4}-\d{2}-\d{2}\.png$/);
    });

    it('should fail after exhausting all retries', async () => {
      mockPage.setContent.mockRejectedValue(new Error('Persistent failure'));

      await expect(ImageGenerator.generateImage(mockData, { retryCount: 1 }))
        .rejects.toThrow(GeneratorError);

      expect(mockPage.setContent).toHaveBeenCalledTimes(2); // Initial + 1 retry
    });

    it('should handle file system errors', async () => {
      mockFsWriteFile.mockRejectedValue(new Error('Write failed'));

      await expect(ImageGenerator.generateImage(mockData))
        .rejects.toThrow(GeneratorError);
    });

    it('should close page even if generation fails', async () => {
      mockPage.setContent.mockRejectedValue(new Error('Content failed'));

      await expect(ImageGenerator.generateImage(mockData, { retryCount: 0 }))
        .rejects.toThrow(GeneratorError);

      expect(mockPage.close).toHaveBeenCalled();
    });
  });

  describe('closeBrowser', () => {
    it('should close browser if it exists', async () => {
      await ImageGenerator.setupBrowser();
      await ImageGenerator.closeBrowser();

      expect(mockBrowser.close).toHaveBeenCalled();
    });

    it('should handle case when browser does not exist', async () => {
      // Should not throw error
      await expect(ImageGenerator.closeBrowser()).resolves.toBeUndefined();
    });
  });

  describe('getPerformanceMetrics', () => {
    it('should return performance metrics', async () => {
      // const browser = await ImageGenerator.setupBrowser();
      // const page = await browser.newPage();

      const metrics = await ImageGenerator.getPerformanceMetrics();

      expect(metrics).toEqual({
        loadTime: 100,
        renderTime: 50,
        memoryUsage: 1024000
      });
    });

    it('should handle errors gracefully', async () => {
      // const browser = await ImageGenerator.setupBrowser();
      // const page = await browser.newPage();
      
      mockPage.evaluate.mockRejectedValue(new Error('Metrics failed'));

      const metrics = await ImageGenerator.getPerformanceMetrics();

      expect(metrics).toEqual({
        loadTime: 0,
        renderTime: 0,
        memoryUsage: 0
      });
    });
  });

  describe('HTML content generation', () => {
    it('should generate valid HTML content', async () => {
      // This tests the private method indirectly through generateImage
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      await ImageGenerator.generateImage(mockData);

      // Verify that setContent was called with HTML containing our data
      expect(mockPage.setContent).toHaveBeenCalled();
      const htmlContent = mockPage.setContent.mock.calls[0][0];
      
      expect(htmlContent).toContain('<!DOCTYPE html>');
      expect(htmlContent).toContain(mockData.mainTitle);
      expect(htmlContent).toContain(mockData.subTitle);
      expect(htmlContent).toContain(mockData.managerName);
      expect(htmlContent).toContain('TEST');
      expect(htmlContent).toContain('测试公司');
      
      consoleSpy.mockRestore();
    });

    it('should handle special characters in data', async () => {
      const dataWithSpecialChars: ReportData = {
        ...mockData,
        mainTitle: 'Title with "quotes" and <tags>',
        disclaimer: 'Disclaimer with & ampersand'
      };

      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      await ImageGenerator.generateImage(dataWithSpecialChars);

      expect(mockPage.setContent).toHaveBeenCalled();
      const htmlContent = mockPage.setContent.mock.calls[0][0];
      
      // Should contain escaped JSON
      expect(htmlContent).toContain('Title with \\"quotes\\" and <tags>');
      expect(htmlContent).toContain('Disclaimer with & ampersand');
      
      consoleSpy.mockRestore();
    });
  });

  describe('filename generation', () => {
    it('should generate filename with current date', async () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      const outputPath = await ImageGenerator.generateImage(mockData);
      
      const today = new Date().toISOString().split('T')[0];
      expect(outputPath).toBe(`output/report_${today}.png`);
      
      consoleSpy.mockRestore();
    });

    it('should use correct file extension based on format', async () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      const outputPath = await ImageGenerator.generateImage(mockData, { imageFormat: 'jpg' });
      
      const today = new Date().toISOString().split('T')[0];
      expect(outputPath).toBe(`output/report_${today}.jpg`);
      
      consoleSpy.mockRestore();
    });
  });

  describe('timeout handling', () => {
    it('should respect timeout configuration', async () => {
      const customTimeout = 3000;
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      await ImageGenerator.generateImage(mockData, { timeout: customTimeout });

      expect(mockPage.setContent).toHaveBeenCalledWith(
        expect.any(String),
        { waitUntil: 'networkidle', timeout: customTimeout }
      );
      
      consoleSpy.mockRestore();
    });
  });
});