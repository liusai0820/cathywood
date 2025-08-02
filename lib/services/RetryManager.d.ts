import { RetryConfig } from '../types/index.js';
/**
 * Retry manager for handling automatic retries with exponential backoff
 */
export declare class RetryManager {
    private static readonly DEFAULT_CONFIG;
    private config;
    private logger;
    constructor(config?: Partial<RetryConfig>);
    /**
     * Execute operation with retry logic
     */
    executeWithRetry<T>(operation: () => Promise<T>, operationName: string, customConfig?: Partial<RetryConfig>): Promise<T>;
    /**
     * Execute multiple operations with retry, stopping on first success
     */
    executeWithFallback<T>(operations: Array<{
        operation: () => Promise<T>;
        name: string;
    }>, operationName: string): Promise<T>;
    /**
     * Create a circuit breaker for operations
     */
    createCircuitBreaker<T>(operation: () => Promise<T>, operationName: string, failureThreshold?: number, resetTimeout?: number): () => Promise<T>;
    /**
     * Get retry statistics
     */
    getRetryStats(): {
        config: RetryConfig;
        totalRetries: number;
    };
    /**
     * Update retry configuration
     */
    updateConfig(newConfig: Partial<RetryConfig>): void;
    /**
     * Check if error should be retried
     */
    private shouldRetry;
    /**
     * Calculate delay with exponential backoff and jitter
     */
    private calculateDelay;
    /**
     * Sleep for specified milliseconds
     */
    private sleep;
}
/**
 * Get global retry manager instance
 */
export declare function getRetryManager(config?: Partial<RetryConfig>): RetryManager;
/**
 * Decorator for automatic retry functionality
 */
export declare function withRetry(config?: Partial<RetryConfig>): (target: any, propertyName: string, descriptor: PropertyDescriptor) => PropertyDescriptor;
//# sourceMappingURL=RetryManager.d.ts.map