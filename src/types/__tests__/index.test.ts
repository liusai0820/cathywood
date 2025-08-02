import { describe, it, expect } from 'vitest';
import {
  StockHolding,
  ReportData,
  GeneratorConfig,
  ErrorType,
  GeneratorError,
  isValidStockHolding,
  isValidReportData,
  isValidGeneratorConfig,
  validateReportData,
  validateStockHolding,
  ValidationError,
} from '../index';

describe('Data Types and Interfaces', () => {
  describe('StockHolding Interface', () => {
    const validStockHolding: StockHolding = {
      logo: 'assets/logos/aapl.svg',
      ticker: 'AAPL',
      name: '苹果公司',
      companyName: 'Apple Inc.',
      category: '科技',
      categoryColor: '#007AFF',
      percentage: '15.50%',
      ytdChange: 12.5
    };

    it('should validate a valid stock holding', () => {
      expect(isValidStockHolding(validStockHolding)).toBe(true);
    });

    it('should reject stock holding with missing fields', () => {
      const invalidHolding = { ...validStockHolding };
      delete (invalidHolding as any).ticker;
      expect(isValidStockHolding(invalidHolding)).toBe(false);
    });

    it('should reject stock holding with empty string fields', () => {
      const invalidHolding = { ...validStockHolding, ticker: '' };
      expect(isValidStockHolding(invalidHolding)).toBe(false);
    });

    it('should reject stock holding with invalid ytdChange', () => {
      const invalidHolding = { ...validStockHolding, ytdChange: 'invalid' as any };
      expect(isValidStockHolding(invalidHolding)).toBe(false);
    });

    it('should reject stock holding with NaN ytdChange', () => {
      const invalidHolding = { ...validStockHolding, ytdChange: NaN };
      expect(isValidStockHolding(invalidHolding)).toBe(false);
    });
  });

  describe('ReportData Interface', () => {
    const validReportData: ReportData = {
      managerName: '张三',
      managerPhoto: 'assets/photos/manager.jpg',
      mainTitle: '投资组合分析',
      subTitle: '2024年第一季度',
      brandLogo: 'assets/brand/logo.svg',
      dataSource: 'Bloomberg Terminal',
      disclaimer: '本报告仅供参考，不构成投资建议',
      holdings: [
        {
          logo: 'assets/logos/aapl.svg',
          ticker: 'AAPL',
          name: '苹果公司',
          companyName: 'Apple Inc.',
          category: '科技',
          categoryColor: '#007AFF',
          percentage: '15.50%',
          ytdChange: 12.5
        }
      ],
      sectorColors: ['#007AFF', '#FF3B30', '#34C759']
    };

    it('should validate a valid report data', () => {
      expect(isValidReportData(validReportData)).toBe(true);
    });

    it('should reject report data with missing required fields', () => {
      const invalidData = { ...validReportData };
      delete (invalidData as any).managerName;
      expect(isValidReportData(invalidData)).toBe(false);
    });

    it('should reject report data with empty holdings array', () => {
      const invalidData = { ...validReportData, holdings: [] };
      expect(isValidReportData(invalidData)).toBe(false);
    });

    it('should reject report data with empty sectorColors array', () => {
      const invalidData = { ...validReportData, sectorColors: [] };
      expect(isValidReportData(invalidData)).toBe(false);
    });

    it('should reject report data with invalid holdings', () => {
      const invalidData = {
        ...validReportData,
        holdings: [{ ticker: 'AAPL' }] // Missing required fields
      };
      expect(isValidReportData(invalidData)).toBe(false);
    });
  });

  describe('GeneratorConfig Interface', () => {
    const validConfig: GeneratorConfig = {
      outputDir: 'output',
      imageFormat: 'png',
      quality: 90,
      timeout: 30000,
      retryCount: 3
    };

    it('should validate a valid generator config', () => {
      expect(isValidGeneratorConfig(validConfig)).toBe(true);
    });

    it('should reject config with invalid image format', () => {
      const invalidConfig = { ...validConfig, imageFormat: 'gif' as any };
      expect(isValidGeneratorConfig(invalidConfig)).toBe(false);
    });

    it('should reject config with invalid quality range', () => {
      const invalidConfig = { ...validConfig, quality: 150 };
      expect(isValidGeneratorConfig(invalidConfig)).toBe(false);
    });

    it('should reject config with negative timeout', () => {
      const invalidConfig = { ...validConfig, timeout: -1000 };
      expect(isValidGeneratorConfig(invalidConfig)).toBe(false);
    });

    it('should reject config with negative retry count', () => {
      const invalidConfig = { ...validConfig, retryCount: -1 };
      expect(isValidGeneratorConfig(invalidConfig)).toBe(false);
    });
  });

  describe('GeneratorError Class', () => {
    it('should create error with correct properties', () => {
      const error = new GeneratorError(
        ErrorType.DATA_NOT_FOUND,
        'Test error message',
        { field: 'test' }
      );

      expect(error.type).toBe(ErrorType.DATA_NOT_FOUND);
      expect(error.message).toBe('Test error message');
      expect(error.details).toEqual({ field: 'test' });
      expect(error.name).toBe('GeneratorError');
    });

    it('should work without details', () => {
      const error = new GeneratorError(ErrorType.RENDER_ERROR, 'Render failed');
      expect(error.details).toBeUndefined();
    });
  });

  describe('Detailed Validation Functions', () => {
    describe('validateReportData', () => {
      const validData: ReportData = {
        managerName: '张三',
        managerPhoto: 'assets/photos/manager.jpg',
        mainTitle: '投资组合分析',
        subTitle: '2024年第一季度',
        brandLogo: 'assets/brand/logo.svg',
        dataSource: 'Bloomberg Terminal',
        disclaimer: '本报告仅供参考，不构成投资建议',
        holdings: [
          {
            logo: 'assets/logos/aapl.svg',
            ticker: 'AAPL',
            name: '苹果公司',
            companyName: 'Apple Inc.',
            category: '科技',
            categoryColor: '#007AFF',
            percentage: '15.50%',
            ytdChange: 12.5
          }
        ],
        sectorColors: ['#007AFF', '#FF3B30']
      };

      it('should return valid result for correct data', () => {
        const result = validateReportData(validData);
        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('should return detailed errors for invalid data', () => {
        const invalidData = {
          managerName: '',
          managerPhoto: 123,
          holdings: [],
          sectorColors: ['', 'valid-color']
        };

        const result = validateReportData(invalidData);
        expect(result.isValid).toBe(false);
        expect(result.errors.length).toBeGreaterThan(0);
        
        // Check for specific error types
        const errorFields = result.errors.map(e => e.field);
        expect(errorFields).toContain('managerName');
        expect(errorFields).toContain('managerPhoto');
        expect(errorFields).toContain('holdings');
        expect(errorFields).toContain('sectorColors[0]');
      });

      it('should validate nested holdings with detailed errors', () => {
        const dataWithInvalidHolding = {
          ...validData,
          holdings: [
            {
              ticker: 'AAPL',
              name: '',
              ytdChange: 'invalid'
            }
          ]
        };

        const result = validateReportData(dataWithInvalidHolding);
        expect(result.isValid).toBe(false);
        
        const holdingErrors = result.errors.filter(e => e.field.startsWith('holdings[0]'));
        expect(holdingErrors.length).toBeGreaterThan(0);
      });

      it('should reject null or non-object input', () => {
        const result1 = validateReportData(null);
        expect(result1.isValid).toBe(false);
        expect(result1.errors[0].field).toBe('root');

        const result2 = validateReportData('string');
        expect(result2.isValid).toBe(false);
        expect(result2.errors[0].field).toBe('root');
      });
    });

    describe('validateStockHolding', () => {
      const validHolding: StockHolding = {
        logo: 'assets/logos/aapl.svg',
        ticker: 'AAPL',
        name: '苹果公司',
        companyName: 'Apple Inc.',
        category: '科技',
        categoryColor: '#007AFF',
        percentage: '15.50%',
        ytdChange: 12.5
      };

      it('should return valid result for correct holding', () => {
        const result = validateStockHolding(validHolding);
        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('should return detailed errors for invalid holding', () => {
        const invalidHolding = {
          ticker: '',
          name: 123,
          ytdChange: 'not-a-number'
        };

        const result = validateStockHolding(invalidHolding);
        expect(result.isValid).toBe(false);
        expect(result.errors.length).toBeGreaterThan(0);

        const errorFields = result.errors.map(e => e.field);
        expect(errorFields).toContain('ticker');
        expect(errorFields).toContain('name');
        expect(errorFields).toContain('ytdChange');
      });

      it('should handle NaN ytdChange', () => {
        const holdingWithNaN = { ...validHolding, ytdChange: NaN };
        const result = validateStockHolding(holdingWithNaN);
        expect(result.isValid).toBe(false);
        
        const ytdError = result.errors.find(e => e.field === 'ytdChange');
        expect(ytdError?.message).toContain('NaN');
      });

      it('should reject null or non-object input', () => {
        const result1 = validateStockHolding(null);
        expect(result1.isValid).toBe(false);
        expect(result1.errors[0].field).toBe('root');

        const result2 = validateStockHolding([]);
        expect(result2.isValid).toBe(false);
        expect(result2.errors[0].field).toBe('root');
      });
    });
  });

  describe('ErrorType Enum', () => {
    it('should have all required error types', () => {
      expect(ErrorType.DATA_NOT_FOUND).toBe('DATA_NOT_FOUND');
      expect(ErrorType.INVALID_DATA_FORMAT).toBe('INVALID_DATA_FORMAT');
      expect(ErrorType.ASSET_NOT_FOUND).toBe('ASSET_NOT_FOUND');
      expect(ErrorType.RENDER_ERROR).toBe('RENDER_ERROR');
      expect(ErrorType.SCREENSHOT_ERROR).toBe('SCREENSHOT_ERROR');
    });
  });

  describe('ValidationError Interface', () => {
    it('should have correct structure', () => {
      const error: ValidationError = {
        field: 'testField',
        message: 'Test error message'
      };
      expect(error.field).toBe('testField');
      expect(error.message).toBe('Test error message');
    });
  });

  describe('Type Safety Edge Cases', () => {
    it('should handle undefined and null values correctly', () => {
      expect(isValidStockHolding(undefined)).toBe(false);
      expect(isValidStockHolding(null)).toBe(false);
      expect(isValidReportData(undefined)).toBe(false);
      expect(isValidReportData(null)).toBe(false);
    });

    it('should handle arrays and primitives correctly', () => {
      expect(isValidStockHolding([])).toBe(false);
      expect(isValidStockHolding('string')).toBe(false);
      expect(isValidStockHolding(123)).toBe(false);
      expect(isValidReportData([])).toBe(false);
      expect(isValidReportData('string')).toBe(false);
      expect(isValidReportData(123)).toBe(false);
    });

    it('should validate all required fields are present', () => {
      const partialHolding = {
        ticker: 'AAPL',
        name: '苹果公司'
        // Missing other required fields
      };
      expect(isValidStockHolding(partialHolding)).toBe(false);

      const partialData = {
        managerName: '张三',
        holdings: []
        // Missing other required fields
      };
      expect(isValidReportData(partialData)).toBe(false);
    });
  });
});