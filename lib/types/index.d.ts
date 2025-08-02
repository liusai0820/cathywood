export interface StockHolding {
    logo: string;
    ticker: string;
    name: string;
    companyName: string;
    category: string;
    categoryColor: string;
    percentage: string;
    ytdChange: number;
}
export interface ReportData {
    managerName: string;
    managerPhoto: string;
    mainTitle: string;
    subTitle: string;
    brandLogo: string;
    dataSource: string;
    disclaimer: string;
    holdings: StockHolding[];
    sectorColors: string[];
}
export interface GeneratorConfig {
    outputDir: string;
    imageFormat: 'png' | 'jpg';
    quality: number;
    timeout: number;
    retryCount: number;
    logging?: LoggingConfig;
}
export interface LoggingConfig {
    level: 'debug' | 'info' | 'warn' | 'error';
    enableFileLogging: boolean;
    logFilePath?: string;
    enableConsoleLogging: boolean;
    enablePerformanceLogging: boolean;
    maxLogFileSize: number;
    maxLogFiles: number;
}
export interface RetryConfig {
    maxAttempts: number;
    baseDelay: number;
    maxDelay: number;
    backoffMultiplier: number;
    retryableErrors: ErrorType[];
}
export interface LogEntry {
    timestamp: Date;
    level: 'debug' | 'info' | 'warn' | 'error';
    message: string;
    context?: string;
    details?: any;
    duration?: number;
    memoryUsage?: number;
}
export interface PerformanceMetrics {
    startTime: number;
    endTime?: number;
    duration?: number;
    memoryUsage: {
        heapUsed: number;
        heapTotal: number;
        external: number;
        rss: number;
    };
    browserMetrics?: {
        loadTime: number;
        renderTime: number;
        screenshotTime: number;
    };
    operationCounts: {
        dataValidations: number;
        assetChecks: number;
        retryAttempts: number;
        browserRestarts: number;
    };
}
export declare enum ErrorType {
    DATA_NOT_FOUND = "DATA_NOT_FOUND",
    INVALID_DATA_FORMAT = "INVALID_DATA_FORMAT",
    ASSET_NOT_FOUND = "ASSET_NOT_FOUND",
    RENDER_ERROR = "RENDER_ERROR",
    SCREENSHOT_ERROR = "SCREENSHOT_ERROR",
    BROWSER_ERROR = "BROWSER_ERROR",
    FILE_SYSTEM_ERROR = "FILE_SYSTEM_ERROR",
    NETWORK_ERROR = "NETWORK_ERROR",
    TIMEOUT_ERROR = "TIMEOUT_ERROR",
    MEMORY_ERROR = "MEMORY_ERROR",
    CONFIGURATION_ERROR = "CONFIGURATION_ERROR"
}
export declare class GeneratorError extends Error {
    type: ErrorType;
    details?: any | undefined;
    readonly timestamp: Date;
    readonly userFriendlyMessage: string;
    readonly suggestions: string[];
    readonly severity: 'low' | 'medium' | 'high' | 'critical';
    constructor(type: ErrorType, message: string, details?: any | undefined, userFriendlyMessage?: string, suggestions?: string[], severity?: 'low' | 'medium' | 'high' | 'critical');
    private generateUserFriendlyMessage;
    private generateSuggestions;
    toJSON(): {
        name: string;
        type: ErrorType;
        message: string;
        userFriendlyMessage: string;
        suggestions: string[];
        severity: "low" | "medium" | "high" | "critical";
        timestamp: string;
        details: any;
        stack: string | undefined;
    };
}
export declare function isValidStockHolding(obj: any): obj is StockHolding;
export declare function isValidReportData(obj: any): obj is ReportData;
export declare function isValidGeneratorConfig(obj: any): obj is GeneratorConfig;
export interface ValidationError {
    field: string;
    message: string;
    value?: any;
}
export declare function validateReportData(obj: any): {
    isValid: boolean;
    errors: ValidationError[];
};
export declare function validateStockHolding(obj: any): {
    isValid: boolean;
    errors: ValidationError[];
};
//# sourceMappingURL=index.d.ts.map