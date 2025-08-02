import { ErrorType, GeneratorError } from '../types/index.js';
import { getLogger } from './Logger.js';
/**
 * Retry manager for handling automatic retries with exponential backoff
 */
export class RetryManager {
    constructor(config) {
        this.logger = getLogger();
        this.config = { ...RetryManager.DEFAULT_CONFIG, ...config };
    }
    /**
     * Execute operation with retry logic
     */
    async executeWithRetry(operation, operationName, customConfig) {
        const config = { ...this.config, ...customConfig };
        let lastError;
        let attempt = 0;
        this.logger.info(`Starting operation with retry: ${operationName}`, 'RETRY', {
            maxAttempts: config.maxAttempts,
            baseDelay: config.baseDelay
        });
        while (attempt < config.maxAttempts) {
            attempt++;
            try {
                this.logger.debug(`Attempt ${attempt}/${config.maxAttempts} for ${operationName}`, 'RETRY');
                const result = await operation();
                if (attempt > 1) {
                    this.logger.info(`Operation succeeded on attempt ${attempt}: ${operationName}`, 'RETRY');
                }
                return result;
            }
            catch (error) {
                lastError = error;
                this.logger.incrementCounter('retryAttempts');
                this.logger.warn(`Attempt ${attempt}/${config.maxAttempts} failed for ${operationName}: ${lastError.message}`, 'RETRY', {
                    errorType: lastError instanceof GeneratorError ? lastError.type : 'UNKNOWN',
                    attempt,
                    willRetry: attempt < config.maxAttempts && this.shouldRetry(lastError, config)
                });
                // Check if we should retry this error
                if (!this.shouldRetry(lastError, config)) {
                    this.logger.error(`Non-retryable error for ${operationName}, aborting`, 'RETRY');
                    throw lastError;
                }
                // If this was the last attempt, throw the error
                if (attempt >= config.maxAttempts) {
                    break;
                }
                // Calculate delay for next attempt
                const delay = this.calculateDelay(attempt, config);
                this.logger.info(`Waiting ${delay}ms before retry ${attempt + 1}`, 'RETRY');
                await this.sleep(delay);
            }
        }
        // All attempts failed
        const finalError = new GeneratorError(lastError instanceof GeneratorError ? lastError.type : ErrorType.RENDER_ERROR, `Operation failed after ${config.maxAttempts} attempts: ${operationName}`, {
            originalError: lastError,
            attempts: config.maxAttempts,
            operationName
        }, `The operation "${operationName}" failed after ${config.maxAttempts} attempts. Please check the logs for more details.`, [
            'Check your internet connection and system resources',
            'Try reducing the complexity of your request',
            'Restart the application and try again',
            'Contact support if the issue persists'
        ], 'high');
        this.logger.logError(finalError, 'RETRY');
        throw finalError;
    }
    /**
     * Execute multiple operations with retry, stopping on first success
     */
    async executeWithFallback(operations, operationName) {
        let lastError;
        this.logger.info(`Starting fallback operations: ${operationName}`, 'RETRY', {
            operationCount: operations.length
        });
        for (let i = 0; i < operations.length; i++) {
            const { operation, name } = operations[i];
            try {
                this.logger.debug(`Trying fallback ${i + 1}/${operations.length}: ${name}`, 'RETRY');
                const result = await this.executeWithRetry(operation, name, { maxAttempts: 2 });
                this.logger.info(`Fallback operation succeeded: ${name}`, 'RETRY');
                return result;
            }
            catch (error) {
                lastError = error;
                this.logger.warn(`Fallback operation failed: ${name}`, 'RETRY', { error: lastError.message });
                // Continue to next fallback
                continue;
            }
        }
        // All fallbacks failed
        const finalError = new GeneratorError(lastError instanceof GeneratorError ? lastError.type : ErrorType.RENDER_ERROR, `All fallback operations failed for: ${operationName}`, {
            originalError: lastError,
            operationCount: operations.length,
            operationName
        }, `All fallback methods for "${operationName}" have failed. The system has exhausted all available options.`, [
            'Check system resources and dependencies',
            'Verify your configuration is correct',
            'Try with simpler data or settings',
            'Restart the application completely'
        ], 'critical');
        this.logger.logError(finalError, 'RETRY');
        throw finalError;
    }
    /**
     * Create a circuit breaker for operations
     */
    createCircuitBreaker(operation, operationName, failureThreshold = 5, resetTimeout = 60000 // 1 minute
    ) {
        let failureCount = 0;
        let lastFailureTime = 0;
        let state = 'CLOSED';
        return async () => {
            const now = Date.now();
            // Check if we should reset the circuit breaker
            if (state === 'OPEN' && now - lastFailureTime > resetTimeout) {
                state = 'HALF_OPEN';
                this.logger.info(`Circuit breaker half-open for ${operationName}`, 'CIRCUIT_BREAKER');
            }
            // If circuit is open, fail fast
            if (state === 'OPEN') {
                const error = new GeneratorError(ErrorType.CONFIGURATION_ERROR, `Circuit breaker is OPEN for ${operationName}`, { failureCount, lastFailureTime, resetTimeout }, `The operation "${operationName}" is temporarily disabled due to repeated failures.`, [
                    `Wait ${Math.ceil((resetTimeout - (now - lastFailureTime)) / 1000)} seconds before trying again`,
                    'Check system health and resolve underlying issues',
                    'Restart the application to reset the circuit breaker'
                ], 'medium');
                this.logger.logError(error, 'CIRCUIT_BREAKER');
                throw error;
            }
            try {
                const result = await this.executeWithRetry(operation, operationName);
                // Success - reset failure count
                if (failureCount > 0) {
                    this.logger.info(`Circuit breaker reset for ${operationName}`, 'CIRCUIT_BREAKER');
                    failureCount = 0;
                    state = 'CLOSED';
                }
                return result;
            }
            catch (error) {
                failureCount++;
                lastFailureTime = now;
                this.logger.warn(`Circuit breaker failure ${failureCount}/${failureThreshold} for ${operationName}`, 'CIRCUIT_BREAKER');
                // Check if we should open the circuit
                if (failureCount >= failureThreshold) {
                    state = 'OPEN';
                    this.logger.error(`Circuit breaker OPEN for ${operationName}`, 'CIRCUIT_BREAKER');
                }
                throw error;
            }
        };
    }
    /**
     * Get retry statistics
     */
    getRetryStats() {
        return {
            config: this.config,
            totalRetries: this.logger.getPerformanceMetrics().operationCounts.retryAttempts
        };
    }
    /**
     * Update retry configuration
     */
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        this.logger.info('Retry configuration updated', 'RETRY', this.config);
    }
    /**
     * Check if error should be retried
     */
    shouldRetry(error, config) {
        if (error instanceof GeneratorError) {
            return config.retryableErrors.includes(error.type);
        }
        // For non-GeneratorError, check common retryable patterns
        const retryablePatterns = [
            /timeout/i,
            /network/i,
            /connection/i,
            /ECONNRESET/i,
            /ENOTFOUND/i,
            /ETIMEDOUT/i
        ];
        return retryablePatterns.some(pattern => pattern.test(error.message));
    }
    /**
     * Calculate delay with exponential backoff and jitter
     */
    calculateDelay(attempt, config) {
        const exponentialDelay = config.baseDelay * Math.pow(config.backoffMultiplier, attempt - 1);
        const cappedDelay = Math.min(exponentialDelay, config.maxDelay);
        // Add jitter (±25% of the delay)
        const jitter = cappedDelay * 0.25 * (Math.random() * 2 - 1);
        const finalDelay = Math.max(0, cappedDelay + jitter);
        return Math.round(finalDelay);
    }
    /**
     * Sleep for specified milliseconds
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
RetryManager.DEFAULT_CONFIG = {
    maxAttempts: 3,
    baseDelay: 1000, // 1 second
    maxDelay: 10000, // 10 seconds
    backoffMultiplier: 2,
    retryableErrors: [
        ErrorType.NETWORK_ERROR,
        ErrorType.TIMEOUT_ERROR,
        ErrorType.BROWSER_ERROR,
        ErrorType.SCREENSHOT_ERROR,
        ErrorType.RENDER_ERROR
    ]
};
/**
 * Global retry manager instance
 */
let globalRetryManager = null;
/**
 * Get global retry manager instance
 */
export function getRetryManager(config) {
    if (!globalRetryManager) {
        globalRetryManager = new RetryManager(config);
    }
    return globalRetryManager;
}
/**
 * Decorator for automatic retry functionality
 */
export function withRetry(config) {
    return function (target, propertyName, descriptor) {
        const method = descriptor.value;
        const operationName = `${target.constructor.name}.${propertyName}`;
        descriptor.value = async function (...args) {
            const retryManager = getRetryManager(config);
            return retryManager.executeWithRetry(() => method.apply(this, args), operationName);
        };
        return descriptor;
    };
}
//# sourceMappingURL=RetryManager.js.map