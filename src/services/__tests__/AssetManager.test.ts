import { describe, it, expect } from 'vitest';
import { join, resolve } from 'path';

import { AssetManager, AssetUsageStats } from '../AssetManager.js';
import { ReportData, GeneratorError } from '../../types/index.js';

describe('AssetManager', () => {
  const mockReportData: ReportData = {
    managerName: 'Test Manager',
    managerPhoto: 'photos/manager.png',
    mainTitle: 'Test Title',
    subTitle: 'Test Subtitle',
    brandLogo: 'logos/brand.svg',
    dataSource: 'Test Source',
    disclaimer: 'Test Disclaimer',
    sectorColors: ['#ff0000', '#00ff00'],
    holdings: [
      {
        logo: 'logos/stock1.png',
        ticker: 'AAPL',
        name: 'Apple Inc.',
        companyName: 'Apple Inc.',
        category: 'Technology',
        categoryColor: '#007AFF',
        percentage: '10.5%',
        ytdChange: 15.2
      },
      {
        logo: 'logos/stock2.jpg',
        ticker: 'GOOGL',
        name: 'Alphabet Inc.',
        companyName: 'Alphabet Inc.',
        category: 'Technology',
        categoryColor: '#34A853',
        percentage: '8.3%',
        ytdChange: -5.1
      }
    ]
  };

  describe('resolveAssetPath', () => {
    it('should resolve relative paths correctly', () => {
      const relativePath = 'logos/test.png';
      const resolved = AssetManager.resolveAssetPath(relativePath);
      
      expect(resolved).toBe(resolve(join('assets', 'logos/test.png')));
    });

    it('should handle paths starting with assets/', () => {
      const assetPath = 'assets/logos/test.png';
      const resolved = AssetManager.resolveAssetPath(assetPath);
      
      expect(resolved).toBe(resolve(join('assets', 'logos/test.png')));
    });

    it('should handle paths starting with ./', () => {
      const assetPath = './logos/test.png';
      const resolved = AssetManager.resolveAssetPath(assetPath);
      
      expect(resolved).toBe(resolve(join('assets', 'logos/test.png')));
    });

    it('should handle paths starting with ./assets/', () => {
      const assetPath = './assets/logos/test.png';
      const resolved = AssetManager.resolveAssetPath(assetPath);
      
      expect(resolved).toBe(resolve(join('assets', 'logos/test.png')));
    });

    it('should throw error for empty path', () => {
      expect(() => AssetManager.resolveAssetPath('')).toThrow(GeneratorError);
      expect(() => AssetManager.resolveAssetPath('')).toThrow('Asset path cannot be empty or invalid');
    });

    it('should throw error for null path', () => {
      expect(() => AssetManager.resolveAssetPath(null as any)).toThrow(GeneratorError);
    });

    it('should throw error for paths with parent directory references', () => {
      expect(() => AssetManager.resolveAssetPath('../test.png')).toThrow(GeneratorError);
      expect(() => AssetManager.resolveAssetPath('logos/../../../test.png')).toThrow(GeneratorError);
    });

    it('should throw error for absolute paths outside assets directory', () => {
      const outsidePath = resolve('/tmp/test.png');
      expect(() => AssetManager.resolveAssetPath(outsidePath)).toThrow(GeneratorError);
    });

    it('should accept absolute paths within assets directory', () => {
      const assetsPath = resolve('assets');
      const validAbsolutePath = join(assetsPath, 'test.png');
      const resolved = AssetManager.resolveAssetPath(validAbsolutePath);
      
      expect(resolved).toBe(validAbsolutePath);
    });
  });

  describe('extractAssetPaths', () => {
    it('should extract all asset paths from report data', () => {
      const paths = AssetManager.extractAssetPaths(mockReportData);
      
      expect(paths).toEqual([
        'photos/manager.png',
        'logos/brand.svg',
        'logos/stock1.png',
        'logos/stock2.jpg'
      ]);
    });

    it('should handle missing optional assets', () => {
      const dataWithMissingAssets: ReportData = {
        ...mockReportData,
        managerPhoto: '',
        brandLogo: '',
        holdings: [
          {
            ...mockReportData.holdings[0],
            logo: ''
          }
        ]
      };
      
      const paths = AssetManager.extractAssetPaths(dataWithMissingAssets);
      
      expect(paths).toEqual([]);
    });

    it('should remove duplicate paths', () => {
      const dataWithDuplicates: ReportData = {
        ...mockReportData,
        holdings: [
          {
            ...mockReportData.holdings[0],
            logo: 'logos/same.png'
          },
          {
            ...mockReportData.holdings[1],
            logo: 'logos/same.png'
          }
        ]
      };
      
      const paths = AssetManager.extractAssetPaths(dataWithDuplicates);
      
      expect(paths).toContain('logos/same.png');
      expect(paths.filter(p => p === 'logos/same.png')).toHaveLength(1);
    });
  });

  describe('getStandardizedPath', () => {
    it('should return standardized path relative to assets directory', () => {
      const standardized = AssetManager.getStandardizedPath('logos/test.png');
      
      expect(standardized).toBe('logos/test.png');
    });

    it('should handle paths with backslashes', () => {
      const standardized = AssetManager.getStandardizedPath('logos\\test.png');
      
      expect(standardized).toBe('logos/test.png');
    });
  });

  describe('getAssetUsageStats', () => {
    it('should return comprehensive asset usage statistics', () => {
      const stats: AssetUsageStats = AssetManager.getAssetUsageStats(mockReportData);
      
      expect(stats.totalAssets).toBe(4);
      expect(stats.uniqueAssets).toBe(4);
      expect(stats.duplicateAssets).toHaveLength(0);
      expect(stats.managerPhotoUsed).toBe(true);
      expect(stats.brandLogoUsed).toBe(true);
      expect(stats.stockLogosCount).toBe(2);
      expect(stats.extensionBreakdown).toEqual({
        '.png': 2,
        '.svg': 1,
        '.jpg': 1
      });
    });

    it('should detect duplicate assets', () => {
      const dataWithDuplicates: ReportData = {
        ...mockReportData,
        managerPhoto: 'logos/stock1.png', // Same as first holding logo
      };
      
      const stats: AssetUsageStats = AssetManager.getAssetUsageStats(dataWithDuplicates);
      
      expect(stats.totalAssets).toBe(3); // Total unique paths extracted
      expect(stats.uniqueAssets).toBe(3);
      expect(stats.duplicateAssets).toContain('logos/stock1.png');
    });

    it('should handle missing assets in statistics', () => {
      const dataWithMissingAssets: ReportData = {
        ...mockReportData,
        managerPhoto: '',
        brandLogo: '',
        holdings: [
          {
            ...mockReportData.holdings[0],
            logo: ''
          }
        ]
      };
      
      const stats: AssetUsageStats = AssetManager.getAssetUsageStats(dataWithMissingAssets);
      
      expect(stats.totalAssets).toBe(0);
      expect(stats.uniqueAssets).toBe(0);
      expect(stats.managerPhotoUsed).toBe(false);
      expect(stats.brandLogoUsed).toBe(false);
      expect(stats.stockLogosCount).toBe(0);
    });
  });

  describe('edge cases and error handling', () => {
    it('should handle empty holdings array', () => {
      const emptyData: ReportData = {
        ...mockReportData,
        holdings: []
      };
      
      const paths = AssetManager.extractAssetPaths(emptyData);
      
      expect(paths).toEqual(['photos/manager.png', 'logos/brand.svg']);
    });

    it('should handle very long asset paths', () => {
      const longPath = 'a'.repeat(200) + '/test.png';
      
      expect(() => AssetManager.resolveAssetPath(longPath)).not.toThrow();
    });

    it('should handle special characters in asset paths', () => {
      const specialPath = 'logos/test-file_name (1).png';
      const resolved = AssetManager.resolveAssetPath(specialPath);
      
      expect(resolved).toContain('test-file_name (1).png');
    });
  });

  describe('path validation', () => {
    it('should validate supported image extensions', () => {
      const supportedExtensions = ['.png', '.jpg', '.jpeg', '.svg', '.webp'];
      
      supportedExtensions.forEach(ext => {
        const path = `test${ext}`;
        expect(() => AssetManager.resolveAssetPath(path)).not.toThrow();
      });
    });

    it('should handle mixed case extensions', () => {
      const mixedCasePath = 'logos/test.PNG';
      expect(() => AssetManager.resolveAssetPath(mixedCasePath)).not.toThrow();
    });

    it('should handle paths with multiple dots', () => {
      const multiDotPath = 'logos/test.file.name.png';
      const resolved = AssetManager.resolveAssetPath(multiDotPath);
      expect(resolved).toContain('test.file.name.png');
    });
  });

  describe('security validation', () => {
    it('should prevent directory traversal attacks', () => {
      const maliciousPaths = [
        '../../../etc/passwd',
        '..\\..\\windows\\system32',
        'logos/../../../secret.txt',
        './../../outside.png'
      ];

      maliciousPaths.forEach(path => {
        expect(() => AssetManager.resolveAssetPath(path)).toThrow(GeneratorError);
      });
    });

    it('should ensure resolved paths stay within assets directory', () => {
      const validPaths = [
        'logos/test.png',
        'photos/manager.jpg',
        'icons/brand.svg',
        'subfolder/nested/deep.png'
      ];

      const assetsAbsolutePath = resolve('assets');

      validPaths.forEach(path => {
        const resolved = AssetManager.resolveAssetPath(path);
        expect(resolved.startsWith(assetsAbsolutePath)).toBe(true);
      });
    });
  });
});