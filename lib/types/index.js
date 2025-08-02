// Core data types for the investment chart generator
export var ErrorType;
(function (ErrorType) {
    ErrorType["DATA_NOT_FOUND"] = "DATA_NOT_FOUND";
    ErrorType["INVALID_DATA_FORMAT"] = "INVALID_DATA_FORMAT";
    ErrorType["ASSET_NOT_FOUND"] = "ASSET_NOT_FOUND";
    ErrorType["RENDER_ERROR"] = "RENDER_ERROR";
    ErrorType["SCREENSHOT_ERROR"] = "SCREENSHOT_ERROR";
    ErrorType["BROWSER_ERROR"] = "BROWSER_ERROR";
    ErrorType["FILE_SYSTEM_ERROR"] = "FILE_SYSTEM_ERROR";
    ErrorType["NETWORK_ERROR"] = "NETWORK_ERROR";
    ErrorType["TIMEOUT_ERROR"] = "TIMEOUT_ERROR";
    ErrorType["MEMORY_ERROR"] = "MEMORY_ERROR";
    ErrorType["CONFIGURATION_ERROR"] = "CONFIGURATION_ERROR";
})(ErrorType || (ErrorType = {}));
export class GeneratorError extends Error {
    constructor(type, message, details, userFriendlyMessage, suggestions, severity = 'medium') {
        super(message);
        this.type = type;
        this.details = details;
        this.name = 'GeneratorError';
        this.timestamp = new Date();
        this.userFriendlyMessage = userFriendlyMessage || this.generateUserFriendlyMessage();
        this.suggestions = suggestions || this.generateSuggestions();
        this.severity = severity;
    }
    generateUserFriendlyMessage() {
        switch (this.type) {
            case ErrorType.DATA_NOT_FOUND:
                return 'The data file could not be found or accessed. Please check that data.json exists in your project directory.';
            case ErrorType.INVALID_DATA_FORMAT:
                return 'The data format is invalid. Please check your data.json file for correct structure and required fields.';
            case ErrorType.ASSET_NOT_FOUND:
                return 'Some image assets are missing. Please ensure all referenced images exist in the assets folder.';
            case ErrorType.RENDER_ERROR:
                return 'There was a problem rendering the chart. This might be due to invalid data or missing resources.';
            case ErrorType.SCREENSHOT_ERROR:
                return 'Failed to capture the chart image. This could be due to browser issues or rendering problems.';
            case ErrorType.BROWSER_ERROR:
                return 'Browser initialization failed. Please ensure you have sufficient system resources available.';
            case ErrorType.FILE_SYSTEM_ERROR:
                return 'File system operation failed. Please check file permissions and available disk space.';
            case ErrorType.NETWORK_ERROR:
                return 'Network operation failed. Please check your internet connection if external resources are needed.';
            case ErrorType.TIMEOUT_ERROR:
                return 'Operation timed out. The process took longer than expected to complete.';
            case ErrorType.MEMORY_ERROR:
                return 'Insufficient memory to complete the operation. Please close other applications and try again.';
            case ErrorType.CONFIGURATION_ERROR:
                return 'Configuration error detected. Please check your settings and try again.';
            default:
                return 'An unexpected error occurred during chart generation.';
        }
    }
    generateSuggestions() {
        switch (this.type) {
            case ErrorType.DATA_NOT_FOUND:
                return [
                    'Ensure data.json exists in your project root directory',
                    'Check file permissions - the file should be readable',
                    'Verify the file path is correct'
                ];
            case ErrorType.INVALID_DATA_FORMAT:
                return [
                    'Validate your JSON syntax using a JSON validator',
                    'Check that all required fields are present',
                    'Ensure data types match the expected format',
                    'Review the documentation for the correct data structure'
                ];
            case ErrorType.ASSET_NOT_FOUND:
                return [
                    'Check that all image files exist in the assets/ folder',
                    'Verify file paths in your data.json are correct',
                    'Ensure image files have supported extensions (.png, .jpg, .svg)',
                    'Check file permissions for the assets directory'
                ];
            case ErrorType.RENDER_ERROR:
                return [
                    'Verify all data fields contain valid values',
                    'Check that color codes are in valid hex format',
                    'Ensure percentage values are properly formatted',
                    'Try with a smaller dataset to isolate the issue'
                ];
            case ErrorType.SCREENSHOT_ERROR:
                return [
                    'Restart the application to reset the browser',
                    'Check available system memory',
                    'Try reducing the image quality or size',
                    'Ensure the output directory is writable'
                ];
            case ErrorType.BROWSER_ERROR:
                return [
                    'Close other browser instances to free up resources',
                    'Restart your computer if the issue persists',
                    'Check that Playwright dependencies are properly installed',
                    'Try running with --no-sandbox flag if on Linux'
                ];
            case ErrorType.FILE_SYSTEM_ERROR:
                return [
                    'Check that you have write permissions to the output directory',
                    'Ensure sufficient disk space is available',
                    'Verify the output path is valid',
                    'Try running as administrator if permission issues persist'
                ];
            case ErrorType.NETWORK_ERROR:
                return [
                    'Check your internet connection',
                    'Verify firewall settings allow the application',
                    'Try again after a few minutes',
                    'Use offline mode if available'
                ];
            case ErrorType.TIMEOUT_ERROR:
                return [
                    'Try increasing the timeout value in configuration',
                    'Reduce the complexity of your data',
                    'Close other resource-intensive applications',
                    'Try running during off-peak hours'
                ];
            case ErrorType.MEMORY_ERROR:
                return [
                    'Close other applications to free up memory',
                    'Try processing smaller datasets',
                    'Restart the application',
                    'Consider upgrading system memory if this persists'
                ];
            case ErrorType.CONFIGURATION_ERROR:
                return [
                    'Check your configuration file syntax',
                    'Verify all required configuration values are set',
                    'Reset to default configuration if needed',
                    'Review the configuration documentation'
                ];
            default:
                return [
                    'Try running the command again',
                    'Check the logs for more detailed error information',
                    'Restart the application',
                    'Contact support if the issue persists'
                ];
        }
    }
    toJSON() {
        return {
            name: this.name,
            type: this.type,
            message: this.message,
            userFriendlyMessage: this.userFriendlyMessage,
            suggestions: this.suggestions,
            severity: this.severity,
            timestamp: this.timestamp.toISOString(),
            details: this.details,
            stack: this.stack
        };
    }
}
// Validation functions for type safety
export function isValidStockHolding(obj) {
    return (typeof obj === 'object' &&
        obj !== null &&
        typeof obj.logo === 'string' &&
        typeof obj.ticker === 'string' &&
        typeof obj.name === 'string' &&
        typeof obj.companyName === 'string' &&
        typeof obj.category === 'string' &&
        typeof obj.categoryColor === 'string' &&
        typeof obj.percentage === 'string' &&
        typeof obj.ytdChange === 'number' &&
        obj.logo.length > 0 &&
        obj.ticker.length > 0 &&
        obj.name.length > 0 &&
        obj.companyName.length > 0 &&
        obj.category.length > 0 &&
        obj.categoryColor.length > 0 &&
        obj.percentage.length > 0 &&
        !isNaN(obj.ytdChange));
}
export function isValidReportData(obj) {
    return (typeof obj === 'object' &&
        obj !== null &&
        typeof obj.managerName === 'string' &&
        typeof obj.managerPhoto === 'string' &&
        typeof obj.mainTitle === 'string' &&
        typeof obj.subTitle === 'string' &&
        typeof obj.brandLogo === 'string' &&
        typeof obj.dataSource === 'string' &&
        typeof obj.disclaimer === 'string' &&
        Array.isArray(obj.holdings) &&
        Array.isArray(obj.sectorColors) &&
        obj.managerName.length > 0 &&
        obj.managerPhoto.length > 0 &&
        obj.mainTitle.length > 0 &&
        obj.subTitle.length > 0 &&
        obj.brandLogo.length > 0 &&
        obj.dataSource.length > 0 &&
        obj.disclaimer.length > 0 &&
        obj.holdings.length > 0 &&
        obj.sectorColors.length > 0 &&
        obj.holdings.every(isValidStockHolding) &&
        obj.sectorColors.every((color) => typeof color === 'string' && color.length > 0));
}
export function isValidGeneratorConfig(obj) {
    return (typeof obj === 'object' &&
        obj !== null &&
        typeof obj.outputDir === 'string' &&
        (obj.imageFormat === 'png' || obj.imageFormat === 'jpg') &&
        typeof obj.quality === 'number' &&
        typeof obj.timeout === 'number' &&
        typeof obj.retryCount === 'number' &&
        obj.outputDir.length > 0 &&
        obj.quality >= 0 &&
        obj.quality <= 100 &&
        obj.timeout > 0 &&
        obj.retryCount >= 0);
}
// Comprehensive validation function that returns detailed errors
export function validateReportData(obj) {
    const errors = [];
    if (typeof obj !== 'object' || obj === null) {
        return { isValid: false, errors: [{ field: 'root', message: 'Data must be an object' }] };
    }
    // Validate required string fields
    const requiredStringFields = [
        'managerName', 'managerPhoto', 'mainTitle', 'subTitle',
        'brandLogo', 'dataSource', 'disclaimer'
    ];
    requiredStringFields.forEach(field => {
        if (typeof obj[field] !== 'string') {
            errors.push({ field, message: `${field} must be a string`, value: obj[field] });
        }
        else if (obj[field].length === 0) {
            errors.push({ field, message: `${field} cannot be empty`, value: obj[field] });
        }
    });
    // Validate holdings array
    if (!Array.isArray(obj.holdings)) {
        errors.push({ field: 'holdings', message: 'holdings must be an array', value: obj.holdings });
    }
    else if (obj.holdings.length === 0) {
        errors.push({ field: 'holdings', message: 'holdings array cannot be empty', value: obj.holdings });
    }
    else {
        obj.holdings.forEach((holding, index) => {
            if (!isValidStockHolding(holding)) {
                const holdingErrors = validateStockHolding(holding);
                holdingErrors.errors.forEach(error => {
                    errors.push({
                        field: `holdings[${index}].${error.field}`,
                        message: error.message,
                        value: error.value
                    });
                });
            }
        });
    }
    // Validate sectorColors array
    if (!Array.isArray(obj.sectorColors)) {
        errors.push({ field: 'sectorColors', message: 'sectorColors must be an array', value: obj.sectorColors });
    }
    else if (obj.sectorColors.length === 0) {
        errors.push({ field: 'sectorColors', message: 'sectorColors array cannot be empty', value: obj.sectorColors });
    }
    else {
        obj.sectorColors.forEach((color, index) => {
            if (typeof color !== 'string') {
                errors.push({
                    field: `sectorColors[${index}]`,
                    message: 'sector color must be a string',
                    value: color
                });
            }
            else if (color.length === 0) {
                errors.push({
                    field: `sectorColors[${index}]`,
                    message: 'sector color cannot be empty',
                    value: color
                });
            }
        });
    }
    return { isValid: errors.length === 0, errors };
}
export function validateStockHolding(obj) {
    const errors = [];
    if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
        return { isValid: false, errors: [{ field: 'root', message: 'Stock holding must be an object' }] };
    }
    // Validate required string fields
    const requiredStringFields = ['logo', 'ticker', 'name', 'companyName', 'category', 'categoryColor', 'percentage'];
    requiredStringFields.forEach(field => {
        if (typeof obj[field] !== 'string') {
            errors.push({ field, message: `${field} must be a string`, value: obj[field] });
        }
        else if (obj[field].length === 0) {
            errors.push({ field, message: `${field} cannot be empty`, value: obj[field] });
        }
    });
    // Validate ytdChange number field
    if (typeof obj.ytdChange !== 'number') {
        errors.push({ field: 'ytdChange', message: 'ytdChange must be a number', value: obj.ytdChange });
    }
    else if (isNaN(obj.ytdChange)) {
        errors.push({ field: 'ytdChange', message: 'ytdChange cannot be NaN', value: obj.ytdChange });
    }
    return { isValid: errors.length === 0, errors };
}
//# sourceMappingURL=index.js.map