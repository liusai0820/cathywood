import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RetryManager, getRetryManager } from '../RetryManager.js';
import { GeneratorError, ErrorType } from '../../types/index.js';

describe('RetryManager', () => {
  let retryManager: RetryManager;

  beforeEach(() => {
    retryManager = new RetryManager({
      maxAttempts: 3,
      baseDelay: 100,
      maxDelay: 1000,
      backoffMultiplier: 2,
      retryableErrors: [ErrorType.NETWORK_ERROR, ErrorType.TIMEOUT_ERROR]
    });
  });

  describe('executeWithRetry', () => {
    it('should succeed on first attempt', async () => {
      const operation = vi.fn().mockResolvedValue('success');
      
      const result = await retryManager.executeWithRetry(operation, 'test-operation');
      
      expect(result).toBe('success');
      expect(operation).toHaveBeenCalledTimes(1);
    });

    it('should retry on retryable errors', async () => {
      const operation = vi.fn()
        .mockRejectedValueOnce(new GeneratorError(ErrorType.NETWORK_ERROR, 'Network failed'))
        .mockRejectedValueOnce(new GeneratorError(ErrorType.TIMEOUT_ERROR, 'Timeout'))
        .mockResolvedValue('success');
      
      const result = await retryManager.executeWithRetry(operation, 'test-operation');
      
      expect(result).toBe('success');
      expect(operation).toHaveBeenCalledTimes(3);
    });

    it('should not retry on non-retryable errors', async () => {
      const operation = vi.fn()
        .mockRejectedValue(new GeneratorError(ErrorType.INVALID_DATA_FORMAT, 'Invalid data'));
      
      await expect(retryManager.executeWithRetry(operation, 'test-operation'))
        .rejects.toThrow('Invalid data');
      
      expect(operation).toHaveBeenCalledTimes(1);
    });

    it('should fail after max attempts', async () => {
      const operation = vi.fn()
        .mockRejectedValue(new GeneratorError(ErrorType.NETWORK_ERROR, 'Network failed'));
      
      await expect(retryManager.executeWithRetry(operation, 'test-operation'))
        .rejects.toThrow('Operation failed after 3 attempts');
      
      expect(operation).toHaveBeenCalledTimes(3);
    });

    it('should retry regular errors with retryable patterns', async () => {
      const operation = vi.fn()
        .mockRejectedValueOnce(new Error('Connection timeout'))
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValue('success');
      
      const result = await retryManager.executeWithRetry(operation, 'test-operation');
      
      expect(result).toBe('success');
      expect(operation).toHaveBeenCalledTimes(3);
    });

    it('should use custom config for specific operations', async () => {
      const operation = vi.fn()
        .mockRejectedValue(new GeneratorError(ErrorType.NETWORK_ERROR, 'Network failed'));
      
      await expect(retryManager.executeWithRetry(
        operation, 
        'test-operation',
        { maxAttempts: 1 }
      )).rejects.toThrow('Operation failed after 1 attempts');
      
      expect(operation).toHaveBeenCalledTimes(1);
    });
  });

  describe('executeWithFallback', () => {
    it('should succeed with first operation', async () => {
      const operations = [
        { operation: vi.fn().mockResolvedValue('success1'), name: 'op1' },
        { operation: vi.fn().mockResolvedValue('success2'), name: 'op2' }
      ];
      
      const result = await retryManager.executeWithFallback(operations, 'test-fallback');
      
      expect(result).toBe('success1');
      expect(operations[0].operation).toHaveBeenCalled();
      expect(operations[1].operation).not.toHaveBeenCalled();
    });

    it('should fallback to second operation', async () => {
      const operations = [
        { operation: vi.fn().mockRejectedValue(new Error('Failed')), name: 'op1' },
        { operation: vi.fn().mockResolvedValue('success2'), name: 'op2' }
      ];
      
      const result = await retryManager.executeWithFallback(operations, 'test-fallback');
      
      expect(result).toBe('success2');
      expect(operations[0].operation).toHaveBeenCalled();
      expect(operations[1].operation).toHaveBeenCalled();
    });

    it('should fail when all fallbacks fail', async () => {
      const operations = [
        { operation: vi.fn().mockRejectedValue(new Error('Failed1')), name: 'op1' },
        { operation: vi.fn().mockRejectedValue(new Error('Failed2')), name: 'op2' }
      ];
      
      await expect(retryManager.executeWithFallback(operations, 'test-fallback'))
        .rejects.toThrow('All fallback operations failed');
      
      expect(operations[0].operation).toHaveBeenCalled();
      expect(operations[1].operation).toHaveBeenCalled();
    });
  });

  describe('createCircuitBreaker', () => {
    it('should allow operations when circuit is closed', async () => {
      const operation = vi.fn().mockResolvedValue('success');
      const circuitBreaker = retryManager.createCircuitBreaker(operation, 'test-cb', 2, 1000);
      
      const result = await circuitBreaker();
      
      expect(result).toBe('success');
      expect(operation).toHaveBeenCalledTimes(1);
    });

    it('should open circuit after failure threshold', async () => {
      const operation = vi.fn().mockRejectedValue(new Error('Failed'));
      const circuitBreaker = retryManager.createCircuitBreaker(operation, 'test-cb', 2, 1000);
      
      // First two failures should be attempted
      await expect(circuitBreaker()).rejects.toThrow();
      await expect(circuitBreaker()).rejects.toThrow();
      
      // Third call should fail fast due to open circuit
      await expect(circuitBreaker()).rejects.toThrow('Circuit breaker is OPEN');
      
      // Operation should only be called twice (not three times)
      expect(operation).toHaveBeenCalledTimes(2);
    });

    it('should reset circuit after timeout', async () => {
      const operation = vi.fn()
        .mockRejectedValueOnce(new Error('Failed'))
        .mockRejectedValueOnce(new Error('Failed'))
        .mockResolvedValue('success');
      
      const circuitBreaker = retryManager.createCircuitBreaker(operation, 'test-cb', 2, 50);
      
      // Trigger circuit open
      await expect(circuitBreaker()).rejects.toThrow();
      await expect(circuitBreaker()).rejects.toThrow();
      
      // Wait for reset timeout
      await new Promise(resolve => setTimeout(resolve, 60));
      
      // Should succeed after reset
      const result = await circuitBreaker();
      expect(result).toBe('success');
    });
  });

  describe('Configuration', () => {
    it('should update configuration', () => {
      const newConfig = {
        maxAttempts: 5,
        baseDelay: 200
      };
      
      retryManager.updateConfig(newConfig);
      const stats = retryManager.getRetryStats();
      
      expect(stats.config.maxAttempts).toBe(5);
      expect(stats.config.baseDelay).toBe(200);
    });

    it('should provide retry statistics', () => {
      const stats = retryManager.getRetryStats();
      
      expect(stats.config).toBeDefined();
      expect(stats.totalRetries).toBeDefined();
      expect(typeof stats.totalRetries).toBe('number');
    });
  });

  describe('Global Instance', () => {
    it('should provide global retry manager', () => {
      const manager1 = getRetryManager();
      const manager2 = getRetryManager();
      
      expect(manager1).toBe(manager2);
    });

    it('should accept config for global instance', () => {
      const manager = getRetryManager({ maxAttempts: 10 });
      const stats = manager.getRetryStats();
      
      expect(stats.config.maxAttempts).toBe(10);
    });
  });

  describe('Delay Calculation', () => {
    it('should calculate exponential backoff with jitter', async () => {
      const delays: number[] = [];
      const operation = vi.fn().mockImplementation(() => {
        return Promise.reject(new GeneratorError(ErrorType.NETWORK_ERROR, 'Failed'));
      });

      // Mock setTimeout to capture delays
      const originalSetTimeout = global.setTimeout;
      (global.setTimeout as any) = vi.fn().mockImplementation((callback, delay) => {
        delays.push(delay);
        return originalSetTimeout(callback, 0);
      });

      try {
        await retryManager.executeWithRetry(operation, 'test-operation');
      } catch (error) {
        // Expected to fail
      }

      global.setTimeout = originalSetTimeout;

      // Should have delays for retries (excluding the first attempt)
      expect(delays.length).toBeGreaterThan(0);
      
      // Delays should generally increase (with jitter, they might not be strictly increasing)
      expect(delays[0]).toBeGreaterThan(0);
      if (delays.length > 1) {
        expect(delays[delays.length - 1]).toBeGreaterThan(delays[0]);
      }
    });
  });
});