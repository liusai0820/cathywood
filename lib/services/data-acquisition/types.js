/**
 * Data Acquisition System Type Definitions
 */
// 缓存策略
export const CACHE_TTL = {
    SEC_13F_DATA: 90 * 24 * 60 * 60 * 1000, // 90天
    STOCK_PRICES: 60 * 60 * 1000, // 1小时
    MANAGER_INFO: 30 * 24 * 60 * 60 * 1000, // 30天
    FUND_METADATA: 7 * 24 * 60 * 60 * 1000, // 7天
};
// ============================================================================
// Error Types
// ============================================================================
export var DataAcquisitionErrorType;
(function (DataAcquisitionErrorType) {
    DataAcquisitionErrorType["SEC_API_ERROR"] = "SEC_API_ERROR";
    DataAcquisitionErrorType["YAHOO_API_ERROR"] = "YAHOO_API_ERROR";
    DataAcquisitionErrorType["DATA_PARSING_ERROR"] = "DATA_PARSING_ERROR";
    DataAcquisitionErrorType["CACHE_ERROR"] = "CACHE_ERROR";
    DataAcquisitionErrorType["VALIDATION_ERROR"] = "VALIDATION_ERROR";
    DataAcquisitionErrorType["RATE_LIMIT_ERROR"] = "RATE_LIMIT_ERROR";
})(DataAcquisitionErrorType || (DataAcquisitionErrorType = {}));
export class DataAcquisitionError extends Error {
    constructor(type, message, details) {
        super(message);
        this.type = type;
        this.details = details;
        this.name = 'DataAcquisitionError';
    }
}
export const RETRY_CONFIGS = {
    SEC_API: { maxRetries: 3, baseDelay: 1000, maxDelay: 10000, backoffFactor: 2 },
    YAHOO_API: { maxRetries: 5, baseDelay: 500, maxDelay: 5000, backoffFactor: 1.5 },
    CACHE: { maxRetries: 2, baseDelay: 100, maxDelay: 1000, backoffFactor: 2 }
};
//# sourceMappingURL=types.js.map