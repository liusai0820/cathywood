import { describe, it, expect } from 'vitest';
import { join } from 'path';
import { DataProcessor } from '../DataProcessor.js';
import { ReportData, GeneratorError, ErrorType } from '../../types/index.js';

describe('DataProcessor', () => {
  const testDataPath = join(__dirname, 'test-data.json');
  const nonExistentPath = join(__dirname, 'nonexistent.json');

  const validTestData: ReportData = {
    managerName: "Test Manager",
    managerPhoto: "assets/photos/test.png",
    mainTitle: "Test Title",
    subTitle: "Test Subtitle",
    brandLogo: "assets/brand/logo.png",
    dataSource: "Test Data Source",
    disclaimer: "Test Disclaimer",
    sectorColors: ["#ff0000", "#00ff00", "#0000ff"],
    holdings: [
      {
        logo: "assets/logos/test.svg",
        ticker: "TEST",
        name: "Test Company",
        companyName: "Test Company Inc",
        category: "Technology",
        categoryColor: "#ff0000",
        percentage: "10.50%",
        ytdChange: 15.25
      }
    ]
  };

  describe('loadData', () => {
    it('should successfully load and parse valid JSON data', async () => {
      const result = await DataProcessor.loadData(testDataPath);

      expect(result).toMatchObject({
        managerName: "Test Manager",
        managerPhoto: "assets/photos/test.png",
        mainTitle: "Test Title",
        subTitle: "Test Subtitle",
        brandLogo: "assets/brand/logo.png",
        dataSource: "Test Data Source",
        disclaimer: "Test Disclaimer",
        sectorColors: ["#ff0000", "#00ff00", "#0000ff"],
        holdings: expect.arrayContaining([
          expect.objectContaining({
            logo: "assets/logos/test.svg",
            ticker: "TEST",
            name: "Test Company",
            companyName: "Test Company Inc",
            category: "Technology",
            categoryColor: "#ff0000",
            percentage: "10.50%",
            ytdChange: 15.25
          })
        ])
      });
    });

    it('should throw DATA_NOT_FOUND error when file does not exist', async () => {
      await expect(DataProcessor.loadData(nonExistentPath)).rejects.toThrow(GeneratorError);
      await expect(DataProcessor.loadData(nonExistentPath)).rejects.toMatchObject({
        type: ErrorType.DATA_NOT_FOUND,
        message: expect.stringContaining('Data file not found')
      });
    });
  });

  describe('validateData', () => {
    it('should return true for valid data', () => {
      const result = DataProcessor.validateData(validTestData);
      expect(result).toBe(true);
    });

    it('should return false for invalid data', () => {
      const invalidData = { ...validTestData, managerName: 123 };
      const result = DataProcessor.validateData(invalidData);
      expect(result).toBe(false);
    });

    it('should return false for null data', () => {
      const result = DataProcessor.validateData(null);
      expect(result).toBe(false);
    });

    it('should return false for undefined data', () => {
      const result = DataProcessor.validateData(undefined);
      expect(result).toBe(false);
    });
  });

  describe('sanitizeData', () => {
    it('should clean and standardize string fields', () => {
      const dirtyData: ReportData = {
        ...validTestData,
        managerName: "  Test   Manager  ",
        mainTitle: "Test\n\nTitle",
        subTitle: "Test\tSubtitle"
      };

      const result = DataProcessor.sanitizeData(dirtyData);

      expect(result.managerName).toBe("Test Manager");
      expect(result.mainTitle).toBe("Test Title");
      expect(result.subTitle).toBe("Test Subtitle");
    });

    it('should normalize file paths', () => {
      const dataWithPaths: ReportData = {
        ...validTestData,
        managerPhoto: "assets\\photos\\test.png",
        brandLogo: "assets\\brand\\logo.png"
      };

      const result = DataProcessor.sanitizeData(dataWithPaths);

      expect(result.managerPhoto).toBe("assets/photos/test.png");
      expect(result.brandLogo).toBe("assets/brand/logo.png");
    });

    it('should normalize ticker symbols to uppercase', () => {
      const dataWithLowerTicker: ReportData = {
        ...validTestData,
        holdings: [{
          ...validTestData.holdings[0],
          ticker: "test"
        }]
      };

      const result = DataProcessor.sanitizeData(dataWithLowerTicker);

      expect(result.holdings[0].ticker).toBe("TEST");
    });

    it('should ensure percentage has % symbol', () => {
      const dataWithoutPercent: ReportData = {
        ...validTestData,
        holdings: [{
          ...validTestData.holdings[0],
          percentage: "10.50"
        }]
      };

      const result = DataProcessor.sanitizeData(dataWithoutPercent);

      expect(result.holdings[0].percentage).toBe("10.50%");
    });

    it('should round numbers to 2 decimal places', () => {
      const dataWithPreciseNumbers: ReportData = {
        ...validTestData,
        holdings: [{
          ...validTestData.holdings[0],
          ytdChange: 15.123456789
        }]
      };

      const result = DataProcessor.sanitizeData(dataWithPreciseNumbers);

      expect(result.holdings[0].ytdChange).toBe(15.12);
    });

    it('should ensure color codes start with #', () => {
      const dataWithoutHash: ReportData = {
        ...validTestData,
        sectorColors: ["ff0000", "00ff00"],
        holdings: [{
          ...validTestData.holdings[0],
          categoryColor: "ff0000"
        }]
      };

      const result = DataProcessor.sanitizeData(dataWithoutHash);

      expect(result.sectorColors[0]).toBe("#ff0000");
      expect(result.sectorColors[1]).toBe("#00ff00");
      expect(result.holdings[0].categoryColor).toBe("#ff0000");
    });
  });

  describe('loadDataWithRetry', () => {
    it('should succeed on first attempt', async () => {
      const result = await DataProcessor.loadDataWithRetry(testDataPath, 3);

      expect(result).toMatchObject({
        managerName: "Test Manager",
        holdings: expect.arrayContaining([
          expect.objectContaining({
            ticker: "TEST"
          })
        ])
      });
    });

    it('should not retry for file not found errors', async () => {
      await expect(DataProcessor.loadDataWithRetry(nonExistentPath, 3)).rejects.toThrow(GeneratorError);
    });
  });

  describe('getDefaultData', () => {
    it('should return valid default data structure', () => {
      const defaultData = DataProcessor.getDefaultData();

      expect(defaultData).toHaveProperty('managerName', '');
      expect(defaultData).toHaveProperty('managerPhoto', '');
      expect(defaultData).toHaveProperty('mainTitle', '');
      expect(defaultData).toHaveProperty('subTitle', '');
      expect(defaultData).toHaveProperty('brandLogo', '');
      expect(defaultData).toHaveProperty('dataSource', '');
      expect(defaultData).toHaveProperty('disclaimer', '');
      expect(defaultData).toHaveProperty('sectorColors', []);
      expect(defaultData).toHaveProperty('holdings', []);
    });
  });
});