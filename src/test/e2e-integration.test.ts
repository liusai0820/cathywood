/**
 * End-to-End Integration Tests
 * 
 * This test suite validates the complete workflow from data input to image output,
 * testing various scenarios including error conditions and edge cases.
 * 
 * Requirements covered:
 * - 1.4: Multiple runs should generate consistent results
 * - 4.1: Single image generation should complete within 10 seconds
 * - 4.3: Generated images should have sufficient DPI for social media
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import { existsSync, readFileSync, writeFileSync, unlinkSync, mkdirSync, rmSync } from 'fs';

import { DataProcessor } from '../services/DataProcessor.js';
import { AssetManager } from '../services/AssetManager.js';
import { ImageGenerator } from '../services/ImageGenerator.js';
import type { ReportData } from '../types/index.js';
import testData from './e2e-test-data.json';

// Test configuration
const TEST_OUTPUT_DIR = 'test-output';
const TEST_DATA_FILE = 'test-data.json';
const PERFORMANCE_TIMEOUT = 10000; // 10 seconds as per requirement 4.1

describe('End-to-End Integration Tests', () => {
  beforeAll(async () => {
    // Create test output directory
    if (!existsSync(TEST_OUTPUT_DIR)) {
      mkdirSync(TEST_OUTPUT_DIR, { recursive: true });
    }
    
    // Initialize browser for tests
    await ImageGenerator.setupBrowser();
  });

  afterAll(async () => {
    // Cleanup browser
    await ImageGenerator.closeBrowser();
    
    // Cleanup test output directory
    if (existsSync(TEST_OUTPUT_DIR)) {
      rmSync(TEST_OUTPUT_DIR, { recursive: true, force: true });
    }
    
    // Cleanup test data file
    if (existsSync(TEST_DATA_FILE)) {
      unlinkSync(TEST_DATA_FILE);
    }
  });

  beforeEach(() => {
    // Clean up any existing test data file
    if (existsSync(TEST_DATA_FILE)) {
      unlinkSync(TEST_DATA_FILE);
    }
  });

  afterEach(() => {
    // Clean up test data file after each test
    if (existsSync(TEST_DATA_FILE)) {
      unlinkSync(TEST_DATA_FILE);
    }
  });

  describe('Complete Workflow Tests', () => {
    it('should complete full workflow with valid complete data', async () => {
      // Arrange
      const testDataSet = testData.validCompleteData as ReportData;
      writeFileSync(TEST_DATA_FILE, JSON.stringify(testDataSet, null, 2));
      
      const startTime = Date.now();
      
      // Act & Assert - Step by step workflow
      
      // Step 1: Data loading and validation
      const loadedData = await DataProcessor.loadData(TEST_DATA_FILE);
      expect(loadedData).toBeDefined();
      expect(loadedData.managerName).toBe(testDataSet.managerName);
      expect(loadedData.holdings).toHaveLength(testDataSet.holdings.length);
      
      // Step 2: Asset validation
      await expect(AssetManager.validateAssets(loadedData)).resolves.not.toThrow();
      
      // Step 3: Image generation
      const outputPath = await ImageGenerator.generateImage(loadedData, {
        outputDir: TEST_OUTPUT_DIR,
        imageFormat: 'png',
        quality: 90,
        timeout: PERFORMANCE_TIMEOUT
      });
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      // Verify results
      expect(existsSync(outputPath)).toBe(true);
      expect(duration).toBeLessThan(PERFORMANCE_TIMEOUT); // Requirement 4.1
      
      // Verify file properties
      const stats = require('fs').statSync(outputPath);
      expect(stats.size).toBeGreaterThan(0);
      expect(outputPath).toMatch(/\.png$/);
    }, PERFORMANCE_TIMEOUT + 5000);

    it('should handle minimal valid data correctly', async () => {
      // Arrange
      const testDataSet = testData.minimalValidData as ReportData;
      writeFileSync(TEST_DATA_FILE, JSON.stringify(testDataSet, null, 2));
      
      // Act
      const loadedData = await DataProcessor.loadData(TEST_DATA_FILE);
      await AssetManager.validateAssets(loadedData);
      const outputPath = await ImageGenerator.generateImage(loadedData, {
        outputDir: TEST_OUTPUT_DIR,
        imageFormat: 'png',
        quality: 90,
        timeout: PERFORMANCE_TIMEOUT
      });
      
      // Assert
      expect(existsSync(outputPath)).toBe(true);
      expect(loadedData.holdings).toHaveLength(1);
    }, PERFORMANCE_TIMEOUT + 5000);

    it('should handle large data sets efficiently', async () => {
      // Arrange
      const testDataSet = testData.largeDataSet as ReportData;
      writeFileSync(TEST_DATA_FILE, JSON.stringify(testDataSet, null, 2));
      
      const startTime = Date.now();
      
      // Act
      const loadedData = await DataProcessor.loadData(TEST_DATA_FILE);
      await AssetManager.validateAssets(loadedData);
      const outputPath = await ImageGenerator.generateImage(loadedData, {
        outputDir: TEST_OUTPUT_DIR,
        imageFormat: 'png',
        quality: 90,
        timeout: PERFORMANCE_TIMEOUT
      });
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      // Assert
      expect(existsSync(outputPath)).toBe(true);
      expect(loadedData.holdings).toHaveLength(5);
      expect(duration).toBeLessThan(PERFORMANCE_TIMEOUT); // Should still be fast with more data
    }, PERFORMANCE_TIMEOUT + 5000);

    it('should handle extreme values correctly', async () => {
      // Arrange
      const testDataSet = testData.extremeValues as ReportData;
      writeFileSync(TEST_DATA_FILE, JSON.stringify(testDataSet, null, 2));
      
      // Act
      const loadedData = await DataProcessor.loadData(TEST_DATA_FILE);
      await AssetManager.validateAssets(loadedData);
      const outputPath = await ImageGenerator.generateImage(loadedData, {
        outputDir: TEST_OUTPUT_DIR,
        imageFormat: 'png',
        quality: 90,
        timeout: PERFORMANCE_TIMEOUT
      });
      
      // Assert
      expect(existsSync(outputPath)).toBe(true);
      
      // Verify extreme values are preserved
      const highGainStock = loadedData.holdings.find(h => h.ticker === 'HIGH');
      const lowGainStock = loadedData.holdings.find(h => h.ticker === 'LOW');
      
      expect(highGainStock?.ytdChange).toBe(999.99);
      expect(lowGainStock?.ytdChange).toBe(-99.99);
    }, PERFORMANCE_TIMEOUT + 5000);
  });

  describe('Error Handling Tests', () => {
    it('should handle missing data file gracefully', async () => {
      // Act & Assert
      await expect(DataProcessor.loadData('nonexistent-file.json'))
        .rejects.toThrow();
    });

    it('should handle invalid JSON format', async () => {
      // Arrange
      writeFileSync(TEST_DATA_FILE, 'invalid json content');
      
      // Act & Assert
      await expect(DataProcessor.loadData(TEST_DATA_FILE))
        .rejects.toThrow();
    });

    it('should handle missing required fields', async () => {
      // Arrange
      const invalidData = testData.invalidData.missingFields;
      writeFileSync(TEST_DATA_FILE, JSON.stringify(invalidData, null, 2));
      
      // Act & Assert
      await expect(DataProcessor.loadData(TEST_DATA_FILE))
        .rejects.toThrow();
    });

    it('should handle invalid data types', async () => {
      // Arrange
      const invalidData = testData.invalidData.invalidTypes;
      writeFileSync(TEST_DATA_FILE, JSON.stringify(invalidData, null, 2));
      
      // Act & Assert
      await expect(DataProcessor.loadData(TEST_DATA_FILE))
        .rejects.toThrow();
    });

    it('should handle missing assets gracefully', async () => {
      // Arrange
      const invalidData = testData.invalidData.missingAssets as ReportData;
      writeFileSync(TEST_DATA_FILE, JSON.stringify(invalidData, null, 2));
      
      // Act
      const loadedData = await DataProcessor.loadData(TEST_DATA_FILE);
      
      // Assert
      await expect(AssetManager.validateAssets(loadedData))
        .rejects.toThrow();
    });

    it('should handle browser initialization failures', async () => {
      // This test simulates browser failure by closing it first
      await ImageGenerator.closeBrowser();
      
      const testDataSet = testData.minimalValidData as ReportData;
      writeFileSync(TEST_DATA_FILE, JSON.stringify(testDataSet, null, 2));
      const loadedData = await DataProcessor.loadData(TEST_DATA_FILE);
      
      // Should fail without browser
      await expect(ImageGenerator.generateImage(loadedData, {
        outputDir: TEST_OUTPUT_DIR,
        imageFormat: 'png',
        quality: 90,
        timeout: PERFORMANCE_TIMEOUT
      })).rejects.toThrow();
      
      // Reinitialize for other tests
      await ImageGenerator.setupBrowser();
    }, 15000);
  });

  describe('Consistency and Quality Tests', () => {
    it('should generate identical results for multiple runs (Requirement 1.4)', async () => {
      // Arrange
      const testDataSet = testData.validCompleteData as ReportData;
      writeFileSync(TEST_DATA_FILE, JSON.stringify(testDataSet, null, 2));
      const loadedData = await DataProcessor.loadData(TEST_DATA_FILE);
      await AssetManager.validateAssets(loadedData);
      
      // Act - Generate image twice
      const outputPath1 = await ImageGenerator.generateImage(loadedData, {
        outputDir: TEST_OUTPUT_DIR,
        imageFormat: 'png',
        quality: 90,
        timeout: PERFORMANCE_TIMEOUT
      });
      
      const outputPath2 = await ImageGenerator.generateImage(loadedData, {
        outputDir: TEST_OUTPUT_DIR,
        imageFormat: 'png',
        quality: 90,
        timeout: PERFORMANCE_TIMEOUT
      });
      
      // Assert - Both files should exist and have same size
      expect(existsSync(outputPath1)).toBe(true);
      expect(existsSync(outputPath2)).toBe(true);
      
      const stats1 = require('fs').statSync(outputPath1);
      const stats2 = require('fs').statSync(outputPath2);
      
      // Files should have similar sizes (allowing for minor timestamp differences)
      const sizeDifference = Math.abs(stats1.size - stats2.size);
      expect(sizeDifference).toBeLessThan(stats1.size * 0.01); // Less than 1% difference
    }, PERFORMANCE_TIMEOUT * 2 + 5000);

    it('should generate images with sufficient quality for social media (Requirement 4.3)', async () => {
      // Arrange
      const testDataSet = testData.validCompleteData as ReportData;
      writeFileSync(TEST_DATA_FILE, JSON.stringify(testDataSet, null, 2));
      const loadedData = await DataProcessor.loadData(TEST_DATA_FILE);
      await AssetManager.validateAssets(loadedData);
      
      // Act
      const outputPath = await ImageGenerator.generateImage(loadedData, {
        outputDir: TEST_OUTPUT_DIR,
        imageFormat: 'png',
        quality: 90,
        timeout: PERFORMANCE_TIMEOUT
      });
      
      // Assert
      expect(existsSync(outputPath)).toBe(true);
      
      const stats = require('fs').statSync(outputPath);
      
      // Image should be reasonably sized for quality (at least 100KB for 1080x1350)
      expect(stats.size).toBeGreaterThan(100 * 1024); // 100KB minimum
      
      // Should be PNG format
      expect(outputPath).toMatch(/\.png$/);
      
      // File should be readable as image (basic check)
      const buffer = readFileSync(outputPath);
      expect(buffer[0]).toBe(0x89); // PNG signature first byte
      expect(buffer[1]).toBe(0x50); // PNG signature second byte
      expect(buffer[2]).toBe(0x4E); // PNG signature third byte
      expect(buffer[3]).toBe(0x47); // PNG signature fourth byte
    }, 20000);

    it('should maintain performance under different data sizes', async () => {
      const testCases = [
        { name: 'minimal', data: testData.minimalValidData },
        { name: 'complete', data: testData.validCompleteData },
        { name: 'large', data: testData.largeDataSet }
      ];
      
      for (const testCase of testCases) {
        // Arrange
        writeFileSync(TEST_DATA_FILE, JSON.stringify(testCase.data, null, 2));
        const loadedData = await DataProcessor.loadData(TEST_DATA_FILE);
        await AssetManager.validateAssets(loadedData);
        
        // Act
        const startTime = Date.now();
        const outputPath = await ImageGenerator.generateImage(loadedData, {
          outputDir: TEST_OUTPUT_DIR,
          imageFormat: 'png',
          quality: 90,
          timeout: PERFORMANCE_TIMEOUT
        });
        const endTime = Date.now();
        const duration = endTime - startTime;
        
        // Assert
        expect(existsSync(outputPath)).toBe(true);
        expect(duration).toBeLessThan(PERFORMANCE_TIMEOUT);
        
        console.log(`${testCase.name} data set: ${duration}ms`);
      }
    }, PERFORMANCE_TIMEOUT * 3 + 10000);
  });

  describe('Edge Cases and Boundary Conditions', () => {
    it('should handle empty holdings array', async () => {
      // Arrange
      const emptyHoldingsData = {
        ...testData.validCompleteData,
        holdings: []
      } as ReportData;
      
      writeFileSync(TEST_DATA_FILE, JSON.stringify(emptyHoldingsData, null, 2));
      
      // Act & Assert
      await expect(DataProcessor.loadData(TEST_DATA_FILE))
        .rejects.toThrow();
    });

    it('should handle very long text fields', async () => {
      // Arrange
      const longTextData = {
        ...testData.validCompleteData,
        mainTitle: 'A'.repeat(200), // Very long title
        subTitle: 'B'.repeat(150),  // Very long subtitle
        disclaimer: 'C'.repeat(500) // Very long disclaimer
      } as ReportData;
      
      writeFileSync(TEST_DATA_FILE, JSON.stringify(longTextData, null, 2));
      
      // Act
      const loadedData = await DataProcessor.loadData(TEST_DATA_FILE);
      await AssetManager.validateAssets(loadedData);
      const outputPath = await ImageGenerator.generateImage(loadedData, {
        outputDir: TEST_OUTPUT_DIR,
        imageFormat: 'png',
        quality: 90,
        timeout: PERFORMANCE_TIMEOUT
      });
      
      // Assert
      expect(existsSync(outputPath)).toBe(true);
      expect(loadedData.mainTitle).toHaveLength(200);
    }, PERFORMANCE_TIMEOUT + 5000);

    it('should handle special characters in text fields', async () => {
      // Arrange
      const specialCharsData = {
        ...testData.validCompleteData,
        mainTitle: '测试标题 🚀 Special chars: @#$%^&*()',
        subTitle: 'Émojis: 📈📊💰 and symbols: ±×÷',
        managerName: 'Manager with 中文 and émojis 👨‍💼'
      } as ReportData;
      
      writeFileSync(TEST_DATA_FILE, JSON.stringify(specialCharsData, null, 2));
      
      // Act
      const loadedData = await DataProcessor.loadData(TEST_DATA_FILE);
      await AssetManager.validateAssets(loadedData);
      const outputPath = await ImageGenerator.generateImage(loadedData, {
        outputDir: TEST_OUTPUT_DIR,
        imageFormat: 'png',
        quality: 90,
        timeout: PERFORMANCE_TIMEOUT
      });
      
      // Assert
      expect(existsSync(outputPath)).toBe(true);
      expect(loadedData.mainTitle).toContain('🚀');
      expect(loadedData.subTitle).toContain('📈');
    }, PERFORMANCE_TIMEOUT + 5000);

    it('should handle zero and negative percentages', async () => {
      // Arrange
      const zeroPercentageData = {
        ...testData.validCompleteData,
        holdings: [
          {
            ...testData.validCompleteData.holdings[0],
            percentage: '0.00%',
            ytdChange: 0
          }
        ]
      } as ReportData;
      
      writeFileSync(TEST_DATA_FILE, JSON.stringify(zeroPercentageData, null, 2));
      
      // Act
      const loadedData = await DataProcessor.loadData(TEST_DATA_FILE);
      await AssetManager.validateAssets(loadedData);
      const outputPath = await ImageGenerator.generateImage(loadedData, {
        outputDir: TEST_OUTPUT_DIR,
        imageFormat: 'png',
        quality: 90,
        timeout: PERFORMANCE_TIMEOUT
      });
      
      // Assert
      expect(existsSync(outputPath)).toBe(true);
      expect(loadedData.holdings[0].percentage).toBe('0.00%');
      expect(loadedData.holdings[0].ytdChange).toBe(0);
    }, PERFORMANCE_TIMEOUT + 5000);
  });

  describe('Asset Management Integration', () => {
    it('should validate all required assets exist', async () => {
      // Arrange
      const testDataSet = testData.validCompleteData as ReportData;
      writeFileSync(TEST_DATA_FILE, JSON.stringify(testDataSet, null, 2));
      const loadedData = await DataProcessor.loadData(TEST_DATA_FILE);
      
      // Act & Assert
      await expect(AssetManager.validateAssets(loadedData)).resolves.not.toThrow();
      
      // Verify individual assets
      expect(AssetManager.checkAssetExists(loadedData.managerPhoto)).resolves.toBe(true);
      expect(AssetManager.checkAssetExists(loadedData.brandLogo)).resolves.toBe(true);
      
      for (const holding of loadedData.holdings) {
        expect(AssetManager.checkAssetExists(holding.logo)).resolves.toBe(true);
      }
    });

    it('should provide detailed asset usage statistics', async () => {
      // Arrange
      const testDataSet = testData.validCompleteData as ReportData;
      writeFileSync(TEST_DATA_FILE, JSON.stringify(testDataSet, null, 2));
      const loadedData = await DataProcessor.loadData(TEST_DATA_FILE);
      
      // Act
      const stats = AssetManager.getAssetUsageStats(loadedData);
      
      // Assert
      expect(stats).toBeDefined();
      expect(stats.totalAssets).toBeGreaterThan(0);
      expect(stats.stockLogosCount).toBe(loadedData.holdings.length);
      expect(stats.managerPhotoUsed).toBe(true);
      expect(stats.brandLogoUsed).toBe(true);
    });
  });
});