/**
 * Core End-to-End Integration Tests
 * 
 * Focused test suite for essential end-to-end functionality
 * covering the main requirements without excessive test cases.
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

describe('Core End-to-End Integration Tests', () => {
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

  describe('Complete Workflow Validation', () => {
    it('should complete full workflow with valid data within performance requirements', async () => {
      // Arrange
      const testDataSet = testData.validCompleteData as ReportData;
      writeFileSync(TEST_DATA_FILE, JSON.stringify(testDataSet, null, 2));
      
      const startTime = Date.now();
      
      // Act - Complete workflow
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
      
      // Assert - Verify results and performance
      expect(existsSync(outputPath)).toBe(true);
      expect(duration).toBeLessThan(PERFORMANCE_TIMEOUT); // Requirement 4.1
      expect(loadedData.managerName).toBe(testDataSet.managerName);
      expect(loadedData.holdings).toHaveLength(testDataSet.holdings.length);
      
      // Verify file properties
      const stats = require('fs').statSync(outputPath);
      expect(stats.size).toBeGreaterThan(0);
      expect(outputPath).toMatch(/\.png$/);
    }, PERFORMANCE_TIMEOUT + 5000);

    it('should generate consistent results across multiple runs (Requirement 1.4)', async () => {
      // Arrange
      const testDataSet = testData.minimalValidData as ReportData;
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
      
      // Assert - Both files should exist and have similar sizes
      expect(existsSync(outputPath1)).toBe(true);
      expect(existsSync(outputPath2)).toBe(true);
      
      const stats1 = require('fs').statSync(outputPath1);
      const stats2 = require('fs').statSync(outputPath2);
      
      // Files should have similar sizes (allowing for minor differences)
      const sizeDifference = Math.abs(stats1.size - stats2.size);
      expect(sizeDifference).toBeLessThan(stats1.size * 0.05); // Less than 5% difference
    }, PERFORMANCE_TIMEOUT * 2 + 5000);

    it('should generate high-quality images suitable for social media (Requirement 4.3)', async () => {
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
      
      // Image should be reasonably sized for quality (at least 50KB for 1080x1350)
      expect(stats.size).toBeGreaterThan(50 * 1024); // 50KB minimum
      
      // Should be PNG format
      expect(outputPath).toMatch(/\.png$/);
      
      // File should be readable as image (basic PNG signature check)
      const buffer = readFileSync(outputPath);
      expect(buffer[0]).toBe(0x89); // PNG signature first byte
      expect(buffer[1]).toBe(0x50); // PNG signature second byte
      expect(buffer[2]).toBe(0x4E); // PNG signature third byte
      expect(buffer[3]).toBe(0x47); // PNG signature fourth byte
    }, PERFORMANCE_TIMEOUT + 5000);
  });

  describe('Error Handling Validation', () => {
    it('should handle missing data file gracefully', async () => {
      await expect(DataProcessor.loadData('nonexistent-file.json'))
        .rejects.toThrow();
    });

    it('should handle invalid data format', async () => {
      // Arrange
      writeFileSync(TEST_DATA_FILE, 'invalid json content');
      
      // Act & Assert
      await expect(DataProcessor.loadData(TEST_DATA_FILE))
        .rejects.toThrow();
    });

    it('should handle missing assets', async () => {
      // Arrange
      const invalidData = testData.invalidData.missingAssets as ReportData;
      writeFileSync(TEST_DATA_FILE, JSON.stringify(invalidData, null, 2));
      
      // Act
      const loadedData = await DataProcessor.loadData(TEST_DATA_FILE);
      
      // Assert
      await expect(AssetManager.validateAssets(loadedData))
        .rejects.toThrow();
    });
  });

  describe('Edge Cases Validation', () => {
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
  });

  describe('Asset Management Validation', () => {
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