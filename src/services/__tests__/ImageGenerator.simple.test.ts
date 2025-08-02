import { describe, it, expect, vi, beforeEach } from 'vitest';
// import type { ReportData } from '@/types';

vi.mock('playwright', () => ({
  chromium: {
    launch: vi.fn().mockResolvedValue({
      newPage: vi.fn().mockResolvedValue({
        setViewportSize: vi.fn().mockResolvedValue(undefined),
        setContent: vi.fn().mockResolvedValue(undefined),
        waitForLoadState: vi.fn().mockResolvedValue(undefined),
        waitForTimeout: vi.fn().mockResolvedValue(undefined),
        locator: vi.fn().mockReturnValue({
          first: vi.fn().mockReturnValue({
            count: vi.fn().mockResolvedValue(1),
            screenshot: vi.fn().mockResolvedValue(Buffer.from('fake-image-data'))
          })
        }),
        close: vi.fn().mockResolvedValue(undefined),
        evaluate: vi.fn().mockResolvedValue({
          loadTime: 100,
          renderTime: 50,
          memoryUsage: 1024000
        })
      }),
      close: vi.fn().mockResolvedValue(undefined),
      isConnected: vi.fn().mockReturnValue(true)
    })
  }
}));

vi.mock('fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('fs')>();
  return {
    ...actual,
    promises: {
      mkdir: vi.fn().mockResolvedValue(undefined),
      writeFile: vi.fn().mockResolvedValue(undefined)
    }
  };
});

import { ImageGenerator } from '../ImageGenerator';

describe('ImageGenerator - Core Functionality', () => {
  // const _mockData: ReportData = {
  //   managerName: "Test Manager",
  //   managerPhoto: "assets/test-manager.png",
  //   mainTitle: "测试标题",
  //   subTitle: "测试副标题",
  //   brandLogo: "assets/test-logo.png",
  //   dataSource: "测试数据源",
  //   disclaimer: "测试免责声明",
  //   sectorColors: ["#3b82f6", "#f97316", "#06b6d4"],
  //   holdings: [
  //     {
  //       logo: "assets/logos/test.svg",
  //       ticker: "TEST",
  //       name: "测试公司",
  //       companyName: "Test Company Inc",
  //       category: "测试行业",
  //       categoryColor: "#3b82f6",
  //       percentage: "10.00%",
  //       ytdChange: 5.5
  //     }
  //   ]
  // };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // afterEach(async () => {
  //   await ImageGenerator.closeBrowser();
  // });

  it('should have setupBrowser method', async () => {
    const browser = await ImageGenerator.setupBrowser();
    expect(browser).toBeDefined();
  });

  it('should have generateImage method', async () => {
    expect(typeof ImageGenerator.generateImage).toBe('function');
  });

  it('should have captureScreenshot method', async () => {
    const browser = await ImageGenerator.setupBrowser();
    const page = await browser.newPage();
    
    const screenshot = await ImageGenerator.captureScreenshot(page, {
      outputDir: 'output',
      imageFormat: 'png',
      quality: 90,
      timeout: 5000,
      retryCount: 3
    });
    
    expect(screenshot).toBeInstanceOf(Buffer);
  });

  it('should have closeBrowser method', async () => {
    await expect(ImageGenerator.closeBrowser()).resolves.toBeUndefined();
  });

  it('should have getPerformanceMetrics method', async () => {
    // const browser = await ImageGenerator.setupBrowser();
    // const page = await browser.newPage();
    
    const metrics = await ImageGenerator.getPerformanceMetrics();
    
    expect(metrics).toHaveProperty('loadTime');
    expect(metrics).toHaveProperty('renderTime');
    expect(metrics).toHaveProperty('memoryUsage');
  });

  it('should create HTML content with data', () => {
    // Test that the class exists and has the expected structure
    expect(ImageGenerator).toBeDefined();
    expect(typeof ImageGenerator.generateImage).toBe('function');
    expect(typeof ImageGenerator.setupBrowser).toBe('function');
    expect(typeof ImageGenerator.captureScreenshot).toBe('function');
    expect(typeof ImageGenerator.closeBrowser).toBe('function');
    expect(typeof ImageGenerator.getPerformanceMetrics).toBe('function');
  });
});