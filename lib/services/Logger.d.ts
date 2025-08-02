import { LoggingConfig, LogEntry, PerformanceMetrics, GeneratorError } from '../types/index.js';
/**
 * Comprehensive logging service for the investment chart generator
 */
export declare class Logger {
    private static instance;
    private config;
    private logEntries;
    private performanceMetrics;
    private logFileHandle;
    private constructor();
    /**
     * Get or create logger instance
     */
    static getInstance(config?: LoggingConfig): Logger;
    /**
     * Initialize logging system
     */
    private initializeLogging;
    /**
     * Log debug message
     */
    debug(message: string, context?: string, details?: any): void;
    /**
     * Log info message
     */
    info(message: string, context?: string, details?: any): void;
    /**
     * Log warning message
     */
    warn(message: string, context?: string, details?: any): void;
    /**
     * Log error message
     */
    error(message: string, context?: string, details?: any): void;
    /**
     * Log error with full error object
     */
    logError(error: Error | GeneratorError, context?: string): void;
    /**
     * Log performance metrics
     */
    logPerformance(operation: string, duration: number, details?: any): void;
    /**
     * Start performance timing
     */
    startTiming(operation: string): () => void;
    /**
     * Increment operation counter
     */
    incrementCounter(operation: keyof PerformanceMetrics['operationCounts']): void;
    /**
     * Get current performance metrics
     */
    getPerformanceMetrics(): PerformanceMetrics;
    /**
     * Get recent log entries
     */
    getRecentLogs(count?: number): LogEntry[];
    /**
     * Get logs by level
     */
    getLogsByLevel(level: LogEntry['level']): LogEntry[];
    /**
     * Get error summary
     */
    getErrorSummary(): {
        totalErrors: number;
        errorsByType: Record<string, number>;
        recentErrors: LogEntry[];
    };
    /**
     * Export logs to file
     */
    exportLogs(filePath: string): Promise<void>;
    /**
     * Clear logs from memory
     */
    clearLogs(): void;
    /**
     * Close logger and cleanup resources
     */
    close(): Promise<void>;
    /**
     * Core logging method
     */
    private log;
    /**
     * Check if we should log this level
     */
    private shouldLog;
    /**
     * Log to console with formatting
     */
    private logToConsole;
    /**
     * Log to file
     */
    private logToFile;
    /**
     * Rotate logs if file size exceeds limit
     */
    private rotateLogsIfNeeded;
}
/**
 * Convenience function to get logger instance
 */
export declare function getLogger(config?: LoggingConfig): Logger;
/**
 * Decorator for automatic performance logging
 */
export declare function logPerformance(operation?: string): (target: any, propertyName: string, descriptor: PropertyDescriptor) => PropertyDescriptor;
//# sourceMappingURL=Logger.d.ts.map