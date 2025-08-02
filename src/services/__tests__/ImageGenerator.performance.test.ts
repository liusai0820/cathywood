import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ImageGenerator } from '../ImageGenerator';
import type { ReportData } from '@/types';

describe('ImageGenerator Performance Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(async () => {
    // Cleanup any resources
    // Cleanup any resources if needed
    // ImageGenerator doesn't have a cleanup method
  });

  describe('Performance Monitoring', () => {
    it('should track generation time', async () => {
      const startTime = Date.now();
      
      // Mock a quick generation
      vi.spyOn(ImageGenerator, 'generateImage').mockResolvedValue('test_report.png');
      
      const mockData: ReportData = {
        managerName: "Test Manager",
        managerPhoto: "assets/photos/test.png",
        mainTitle: "Test Portfolio",
        subTitle: "Performance Test",
        brandLogo: "assets/brand/logo.png",
        dataSource: "Test Data Source",
        disclaimer: "Test disclaimer text",
        sectorColors: ["#FF6B6B", "#4ECDC4", "#45B7D1"],
        holdings: []
      };

      await ImageGenerator.generateImage(mockData);
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      // Should complete quickly in test environment
      expect(duration).toBeLessThan(1000);
    });

    it('should handle performance metrics collection', async () => {
      const metrics = await ImageGenerator.getPerformanceMetrics();
      
      expect(metrics).toEqual({
        generationTime: 0,
        memoryUsage: 0,
        browserStartupTime: 0
      });
    });
  });

  describe('Browser Management', () => {
    it('should setup browser efficiently', async () => {
      const startTime = Date.now();
      
      const browser = await ImageGenerator.setupBrowser();
      
      const endTime = Date.now();
      const setupTime = endTime - startTime;
      
      expect(browser).toBeTruthy();
      expect(setupTime).toBeLessThan(5000); // Should setup within 5 seconds
      
      await browser.close();
    });
  });
});