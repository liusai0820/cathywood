import { promises as fs } from 'fs';
import { dirname } from 'path';
import { GeneratorError, ErrorType } from '../types/index.js';
/**
 * Comprehensive logging service for the investment chart generator
 */
export class Logger {
    constructor(config) {
        this.logEntries = [];
        this.logFileHandle = null;
        const defaultConfig = {
            level: 'info',
            enableFileLogging: true,
            logFilePath: 'logs/generator.log',
            enableConsoleLogging: true,
            enablePerformanceLogging: true,
            maxLogFileSize: 10, // 10MB
            maxLogFiles: 5
        };
        this.config = { ...defaultConfig, ...config };
        this.performanceMetrics = {
            startTime: Date.now(),
            memoryUsage: process.memoryUsage(),
            operationCounts: {
                dataValidations: 0,
                assetChecks: 0,
                retryAttempts: 0,
                browserRestarts: 0
            }
        };
        this.initializeLogging();
    }
    /**
     * Get or create logger instance
     */
    static getInstance(config) {
        if (!Logger.instance) {
            Logger.instance = new Logger(config || {
                level: 'info',
                enableFileLogging: true,
                enableConsoleLogging: true,
                enablePerformanceLogging: true,
                maxLogFileSize: 10,
                maxLogFiles: 5
            });
        }
        return Logger.instance;
    }
    /**
     * Initialize logging system
     */
    async initializeLogging() {
        if (this.config.enableFileLogging && this.config.logFilePath) {
            try {
                // Ensure log directory exists
                const logDir = dirname(this.config.logFilePath);
                await fs.mkdir(logDir, { recursive: true });
                // Rotate logs if needed
                await this.rotateLogsIfNeeded();
                // Open log file for writing
                this.logFileHandle = await fs.open(this.config.logFilePath, 'a');
            }
            catch (error) {
                console.warn('Failed to initialize file logging:', error);
                this.config.enableFileLogging = false;
            }
        }
    }
    /**
     * Log debug message
     */
    debug(message, context, details) {
        this.log('debug', message, context, details);
    }
    /**
     * Log info message
     */
    info(message, context, details) {
        this.log('info', message, context, details);
    }
    /**
     * Log warning message
     */
    warn(message, context, details) {
        this.log('warn', message, context, details);
    }
    /**
     * Log error message
     */
    error(message, context, details) {
        this.log('error', message, context, details);
    }
    /**
     * Log error with full error object
     */
    logError(error, context) {
        const details = error instanceof GeneratorError ? {
            type: error.type,
            userFriendlyMessage: error.userFriendlyMessage,
            suggestions: error.suggestions,
            severity: error.severity,
            details: error.details,
            stack: error.stack
        } : {
            name: error.name,
            stack: error.stack
        };
        this.log('error', error.message, context, details);
    }
    /**
     * Log performance metrics
     */
    logPerformance(operation, duration, details) {
        if (!this.config.enablePerformanceLogging)
            return;
        const memoryUsage = process.memoryUsage();
        this.log('info', `Performance: ${operation}`, 'PERFORMANCE', {
            duration,
            memoryUsage,
            ...details
        });
    }
    /**
     * Start performance timing
     */
    startTiming(operation) {
        const startTime = Date.now();
        const startMemory = process.memoryUsage();
        return () => {
            const duration = Date.now() - startTime;
            const endMemory = process.memoryUsage();
            this.logPerformance(operation, duration, {
                startMemory,
                endMemory,
                memoryDelta: {
                    heapUsed: endMemory.heapUsed - startMemory.heapUsed,
                    heapTotal: endMemory.heapTotal - startMemory.heapTotal,
                    external: endMemory.external - startMemory.external,
                    rss: endMemory.rss - startMemory.rss
                }
            });
        };
    }
    /**
     * Increment operation counter
     */
    incrementCounter(operation) {
        this.performanceMetrics.operationCounts[operation]++;
    }
    /**
     * Get current performance metrics
     */
    getPerformanceMetrics() {
        return {
            ...this.performanceMetrics,
            endTime: Date.now(),
            duration: Date.now() - this.performanceMetrics.startTime,
            memoryUsage: process.memoryUsage()
        };
    }
    /**
     * Get recent log entries
     */
    getRecentLogs(count = 100) {
        return this.logEntries.slice(-count);
    }
    /**
     * Get logs by level
     */
    getLogsByLevel(level) {
        return this.logEntries.filter(entry => entry.level === level);
    }
    /**
     * Get error summary
     */
    getErrorSummary() {
        const errorLogs = this.getLogsByLevel('error');
        const errorsByType = {};
        errorLogs.forEach(log => {
            if (log.details?.type) {
                errorsByType[log.details.type] = (errorsByType[log.details.type] || 0) + 1;
            }
            else {
                errorsByType['UNKNOWN'] = (errorsByType['UNKNOWN'] || 0) + 1;
            }
        });
        return {
            totalErrors: errorLogs.length,
            errorsByType,
            recentErrors: errorLogs.slice(-10)
        };
    }
    /**
     * Export logs to file
     */
    async exportLogs(filePath) {
        try {
            const exportData = {
                exportTime: new Date().toISOString(),
                config: this.config,
                performanceMetrics: this.getPerformanceMetrics(),
                errorSummary: this.getErrorSummary(),
                logs: this.logEntries
            };
            await fs.writeFile(filePath, JSON.stringify(exportData, null, 2));
            this.info(`Logs exported to ${filePath}`, 'EXPORT');
        }
        catch (error) {
            this.error(`Failed to export logs: ${error}`, 'EXPORT');
            throw new GeneratorError(ErrorType.FILE_SYSTEM_ERROR, `Failed to export logs to ${filePath}`, { originalError: error });
        }
    }
    /**
     * Clear logs from memory
     */
    clearLogs() {
        this.logEntries = [];
        this.info('Logs cleared from memory', 'SYSTEM');
    }
    /**
     * Close logger and cleanup resources
     */
    async close() {
        try {
            if (this.logFileHandle) {
                await this.logFileHandle.close();
                this.logFileHandle = null;
            }
            // Log final performance metrics
            const finalMetrics = this.getPerformanceMetrics();
            this.info('Logger shutting down', 'SYSTEM', finalMetrics);
        }
        catch (error) {
            console.error('Error closing logger:', error);
        }
    }
    /**
     * Core logging method
     */
    log(level, message, context, details) {
        // Check if we should log this level
        if (!this.shouldLog(level))
            return;
        const entry = {
            timestamp: new Date(),
            level,
            message,
            context,
            details,
            memoryUsage: this.config.enablePerformanceLogging ? process.memoryUsage().heapUsed : undefined
        };
        // Add to memory
        this.logEntries.push(entry);
        // Keep memory usage reasonable
        if (this.logEntries.length > 1000) {
            this.logEntries = this.logEntries.slice(-500);
        }
        // Console logging
        if (this.config.enableConsoleLogging) {
            this.logToConsole(entry);
        }
        // File logging
        if (this.config.enableFileLogging && this.logFileHandle) {
            this.logToFile(entry).catch(error => {
                console.error('Failed to write to log file:', error);
            });
        }
    }
    /**
     * Check if we should log this level
     */
    shouldLog(level) {
        const levels = ['debug', 'info', 'warn', 'error'];
        const configLevelIndex = levels.indexOf(this.config.level);
        const messageLevelIndex = levels.indexOf(level);
        return messageLevelIndex >= configLevelIndex;
    }
    /**
     * Log to console with formatting
     */
    logToConsole(entry) {
        const timestamp = entry.timestamp.toISOString();
        const context = entry.context ? `[${entry.context}]` : '';
        const prefix = `${timestamp} ${entry.level.toUpperCase()} ${context}`;
        switch (entry.level) {
            case 'debug':
                console.debug(`🔍 ${prefix}`, entry.message, entry.details || '');
                break;
            case 'info':
                console.info(`ℹ️  ${prefix}`, entry.message, entry.details || '');
                break;
            case 'warn':
                console.warn(`⚠️  ${prefix}`, entry.message, entry.details || '');
                break;
            case 'error':
                console.error(`❌ ${prefix}`, entry.message, entry.details || '');
                break;
        }
    }
    /**
     * Log to file
     */
    async logToFile(entry) {
        if (!this.logFileHandle)
            return;
        try {
            const logLine = JSON.stringify(entry) + '\n';
            await this.logFileHandle.write(logLine);
        }
        catch (error) {
            console.error('Failed to write log entry to file:', error);
        }
    }
    /**
     * Rotate logs if file size exceeds limit
     */
    async rotateLogsIfNeeded() {
        if (!this.config.logFilePath)
            return;
        try {
            const stats = await fs.stat(this.config.logFilePath);
            const fileSizeMB = stats.size / (1024 * 1024);
            if (fileSizeMB > this.config.maxLogFileSize) {
                // Close current file handle
                if (this.logFileHandle) {
                    await this.logFileHandle.close();
                    this.logFileHandle = null;
                }
                // Rotate existing log files
                for (let i = this.config.maxLogFiles - 1; i > 0; i--) {
                    const oldFile = `${this.config.logFilePath}.${i}`;
                    const newFile = `${this.config.logFilePath}.${i + 1}`;
                    try {
                        await fs.rename(oldFile, newFile);
                    }
                    catch (error) {
                        // File might not exist, which is fine
                    }
                }
                // Move current log to .1
                await fs.rename(this.config.logFilePath, `${this.config.logFilePath}.1`);
                // Reopen new log file
                this.logFileHandle = await fs.open(this.config.logFilePath, 'a');
            }
        }
        catch (error) {
            // If we can't check the file, it probably doesn't exist yet
            if (error.code !== 'ENOENT') {
                console.warn('Failed to rotate logs:', error);
            }
        }
    }
}
Logger.instance = null;
/**
 * Convenience function to get logger instance
 */
export function getLogger(config) {
    return Logger.getInstance(config);
}
/**
 * Decorator for automatic performance logging
 */
export function logPerformance(operation) {
    return function (target, propertyName, descriptor) {
        const method = descriptor.value;
        const operationName = operation || `${target.constructor.name}.${propertyName}`;
        descriptor.value = async function (...args) {
            const logger = getLogger();
            const endTiming = logger.startTiming(operationName);
            try {
                const result = await method.apply(this, args);
                endTiming();
                return result;
            }
            catch (error) {
                endTiming();
                logger.logError(error, operationName);
                throw error;
            }
        };
        return descriptor;
    };
}
//# sourceMappingURL=Logger.js.map