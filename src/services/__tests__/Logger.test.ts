import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { promises as fs } from 'fs';
import { Logger, getLogger } from '../Logger.js';
import { GeneratorError, ErrorType } from '../../types/index.js';

// Mock fs
vi.mock('fs', async (importOriginal) => {
  const actual = await importOriginal() as any;
  return {
    ...actual,
    promises: {
      mkdir: vi.fn(),
      open: vi.fn(),
      stat: vi.fn(),
      rename: vi.fn(),
      writeFile: vi.fn()
    }
  };
});

describe('Logger', () => {
  let logger: Logger;
  const mockFileHandle = {
    write: vi.fn(),
    close: vi.fn()
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (fs.open as any).mockResolvedValue(mockFileHandle);
    (fs.mkdir as any).mockResolvedValue(undefined);
    (fs.stat as any).mockRejectedValue({ code: 'ENOENT' });
    
    logger = getLogger({
      level: 'debug',
      enableFileLogging: true,
      enableConsoleLogging: false,
      enablePerformanceLogging: true,
      maxLogFileSize: 1,
      maxLogFiles: 3
    });
  });

  afterEach(async () => {
    await logger.close();
  });

  describe('Basic Logging', () => {
    it('should log messages at different levels', () => {
      logger.debug('Debug message');
      logger.info('Info message');
      logger.warn('Warning message');
      logger.error('Error message');

      const logs = logger.getRecentLogs();
      expect(logs).toHaveLength(4);
      expect(logs[0].level).toBe('debug');
      expect(logs[1].level).toBe('info');
      expect(logs[2].level).toBe('warn');
      expect(logs[3].level).toBe('error');
    });

    it('should respect log level filtering', () => {
      const warnLogger = getLogger({
        level: 'warn',
        enableFileLogging: false,
        enableConsoleLogging: false,
        enablePerformanceLogging: false,
        maxLogFileSize: 10 * 1024 * 1024,
        maxLogFiles: 5
      });

      warnLogger.debug('Debug message');
      warnLogger.info('Info message');
      warnLogger.warn('Warning message');
      warnLogger.error('Error message');

      const logs = warnLogger.getRecentLogs();
      expect(logs).toHaveLength(2);
      expect(logs[0].level).toBe('warn');
      expect(logs[1].level).toBe('error');
    });

    it('should log with context and details', () => {
      logger.info('Test message', 'TEST_CONTEXT', { key: 'value' });

      const logs = logger.getRecentLogs();
      expect(logs[0].context).toBe('TEST_CONTEXT');
      expect(logs[0].details).toEqual({ key: 'value' });
    });
  });

  describe('Error Logging', () => {
    it('should log GeneratorError with full details', () => {
      const error = new GeneratorError(
        ErrorType.DATA_NOT_FOUND,
        'Test error message',
        { testDetail: 'value' },
        'User friendly message',
        ['Suggestion 1', 'Suggestion 2'],
        'high'
      );

      logger.logError(error, 'TEST_CONTEXT');

      const logs = logger.getRecentLogs();
      expect(logs[0].level).toBe('error');
      expect(logs[0].message).toBe('Test error message');
      expect(logs[0].context).toBe('TEST_CONTEXT');
      expect(logs[0].details.type).toBe(ErrorType.DATA_NOT_FOUND);
      expect(logs[0].details.userFriendlyMessage).toBe('User friendly message');
      expect(logs[0].details.suggestions).toEqual(['Suggestion 1', 'Suggestion 2']);
      expect(logs[0].details.severity).toBe('high');
    });

    it('should log regular Error objects', () => {
      const error = new Error('Regular error');
      logger.logError(error, 'TEST_CONTEXT');

      const logs = logger.getRecentLogs();
      expect(logs[0].level).toBe('error');
      expect(logs[0].message).toBe('Regular error');
      expect(logs[0].details.name).toBe('Error');
    });
  });

  describe('Performance Logging', () => {
    it('should log performance metrics', () => {
      logger.logPerformance('test-operation', 1500, { extra: 'data' });

      const logs = logger.getRecentLogs();
      expect(logs[0].level).toBe('info');
      expect(logs[0].message).toBe('Performance: test-operation');
      expect(logs[0].context).toBe('PERFORMANCE');
      expect(logs[0].details.duration).toBe(1500);
      expect(logs[0].details.extra).toBe('data');
    });

    it('should provide timing function', () => {
      const endTiming = logger.startTiming('test-operation');
      
      // Simulate some work
      setTimeout(() => {
        endTiming();
      }, 10);

      // Check that timing was logged
      setTimeout(() => {
        const logs = logger.getRecentLogs();
        const perfLog = logs.find(log => log.context === 'PERFORMANCE');
        expect(perfLog).toBeDefined();
        expect(perfLog?.details.duration).toBeGreaterThan(0);
      }, 20);
    });
  });

  describe('Counter Management', () => {
    it('should increment operation counters', () => {
      logger.incrementCounter('dataValidations');
      logger.incrementCounter('assetChecks');
      logger.incrementCounter('dataValidations');

      const metrics = logger.getPerformanceMetrics();
      expect(metrics.operationCounts.dataValidations).toBe(2);
      expect(metrics.operationCounts.assetChecks).toBe(1);
    });
  });

  describe('Log Management', () => {
    it('should get logs by level', () => {
      logger.debug('Debug message');
      logger.info('Info message');
      logger.warn('Warning message');
      logger.error('Error message');

      const errorLogs = logger.getLogsByLevel('error');
      expect(errorLogs).toHaveLength(1);
      expect(errorLogs[0].message).toBe('Error message');

      const infoLogs = logger.getLogsByLevel('info');
      expect(infoLogs).toHaveLength(1);
      expect(infoLogs[0].message).toBe('Info message');
    });

    it('should provide error summary', () => {
      const error1 = new GeneratorError(ErrorType.DATA_NOT_FOUND, 'Error 1');
      const error2 = new GeneratorError(ErrorType.ASSET_NOT_FOUND, 'Error 2');
      const error3 = new GeneratorError(ErrorType.DATA_NOT_FOUND, 'Error 3');

      logger.logError(error1);
      logger.logError(error2);
      logger.logError(error3);

      const summary = logger.getErrorSummary();
      expect(summary.totalErrors).toBe(3);
      expect(summary.errorsByType[ErrorType.DATA_NOT_FOUND]).toBe(2);
      expect(summary.errorsByType[ErrorType.ASSET_NOT_FOUND]).toBe(1);
      expect(summary.recentErrors).toHaveLength(3);
    });

    it('should clear logs from memory', () => {
      logger.info('Test message 1');
      logger.info('Test message 2');
      
      expect(logger.getRecentLogs()).toHaveLength(2);
      
      logger.clearLogs();
      
      const logs = logger.getRecentLogs();
      expect(logs).toHaveLength(1); // Only the "Logs cleared" message
      expect(logs[0].message).toBe('Logs cleared from memory');
    });
  });

  describe('File Operations', () => {
    it('should export logs to file', async () => {
      logger.info('Test message');
      
      await logger.exportLogs('test-export.json');
      
      expect(fs.writeFile).toHaveBeenCalledWith(
        'test-export.json',
        expect.stringContaining('"logs"')
      );
    });

    it('should handle export errors gracefully', async () => {
      (fs.writeFile as any).mockRejectedValue(new Error('Write failed'));
      
      await expect(logger.exportLogs('invalid-path.json')).rejects.toThrow();
    });
  });

  describe('Performance Metrics', () => {
    it('should track performance metrics', () => {
      const startTime = Date.now();
      
      logger.incrementCounter('dataValidations');
      logger.incrementCounter('assetChecks');
      
      const metrics = logger.getPerformanceMetrics();
      
      expect(metrics.startTime).toBeLessThanOrEqual(startTime);
      expect(metrics.endTime).toBeGreaterThan(startTime);
      expect(metrics.duration).toBeGreaterThan(0);
      expect(metrics.memoryUsage).toBeDefined();
      expect(metrics.operationCounts.dataValidations).toBe(1);
      expect(metrics.operationCounts.assetChecks).toBe(1);
    });
  });
});