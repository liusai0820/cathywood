import { promises as fs } from 'fs';
import { GeneratorError, ErrorType, validateReportData } from '../types/index.js';
import { getLogger } from './Logger.js';
import { getRetryManager } from './RetryManager.js';
/**
 * DataProcessor service for reading, validating, and processing report data
 */
export class DataProcessor {
    /**
     * Load and parse data from a JSON file
     * @param filePath - Path to the JSON data file
     * @returns Promise<ReportData> - Parsed and validated report data
     * @throws GeneratorError - When file not found, invalid JSON, or validation fails
     */
    static async loadData(filePath) {
        const endTiming = this.logger.startTiming('DataProcessor.loadData');
        this.logger.info(`Loading data from ${filePath}`, 'DATA_PROCESSOR');
        this.logger.incrementCounter('dataValidations');
        try {
            try {
                // Check if file exists
                await fs.access(filePath);
                this.logger.debug(`Data file exists: ${filePath}`, 'DATA_PROCESSOR');
            }
            catch (error) {
                const generatorError = new GeneratorError(ErrorType.DATA_NOT_FOUND, `Data file not found: ${filePath}`, { filePath, originalError: error }, `The data file "${filePath}" could not be found. Please ensure the file exists and is accessible.`, [
                    'Check that the file path is correct',
                    'Ensure the file exists in the specified location',
                    'Verify file permissions allow reading',
                    'Try using an absolute path if using a relative path'
                ], 'high');
                this.logger.logError(generatorError, 'DATA_PROCESSOR');
                throw generatorError;
            }
            let rawData;
            try {
                rawData = await fs.readFile(filePath, 'utf-8');
                this.logger.debug(`Data file read successfully, size: ${rawData.length} bytes`, 'DATA_PROCESSOR');
            }
            catch (error) {
                const generatorError = new GeneratorError(ErrorType.FILE_SYSTEM_ERROR, `Failed to read data file: ${filePath}`, { filePath, originalError: error }, `Unable to read the data file "${filePath}". This could be due to permission issues or file corruption.`, [
                    'Check file permissions - ensure the file is readable',
                    'Verify the file is not corrupted or locked by another process',
                    'Try copying the file to a different location',
                    'Run the application with elevated permissions if necessary'
                ], 'high');
                this.logger.logError(generatorError, 'DATA_PROCESSOR');
                throw generatorError;
            }
            let parsedData;
            try {
                parsedData = JSON.parse(rawData);
                this.logger.debug(`JSON parsed successfully`, 'DATA_PROCESSOR', {
                    hasHoldings: Array.isArray(parsedData?.holdings),
                    holdingsCount: parsedData?.holdings?.length || 0
                });
            }
            catch (error) {
                const generatorError = new GeneratorError(ErrorType.INVALID_DATA_FORMAT, `Invalid JSON format in data file: ${filePath}`, { filePath, originalError: error, rawDataPreview: rawData.substring(0, 200) }, `The data file "${filePath}" contains invalid JSON syntax and cannot be parsed.`, [
                    'Use a JSON validator to check your file syntax',
                    'Ensure all strings are properly quoted',
                    'Check for missing commas or brackets',
                    'Verify there are no trailing commas',
                    'Use a JSON formatter to fix formatting issues'
                ], 'high');
                this.logger.logError(generatorError, 'DATA_PROCESSOR');
                throw generatorError;
            }
            // Validate the parsed data
            const validation = validateReportData(parsedData);
            if (!validation.isValid) {
                const errorSummary = this.formatValidationErrors(validation.errors);
                const generatorError = new GeneratorError(ErrorType.INVALID_DATA_FORMAT, `Data validation failed: ${validation.errors.length} errors found`, {
                    filePath,
                    validationErrors: validation.errors,
                    errorSummary
                }, `The data in "${filePath}" has ${validation.errors.length} validation errors. Please fix these issues and try again.`, [
                    'Review the validation errors listed in the details',
                    'Check the documentation for required data structure',
                    'Ensure all required fields are present and have correct types',
                    'Validate that arrays contain the expected objects',
                    'Use the provided error summary to identify specific issues'
                ], 'high');
                this.logger.logError(generatorError, 'DATA_PROCESSOR');
                this.logger.error(`Validation errors: ${errorSummary}`, 'DATA_PROCESSOR');
                throw generatorError;
            }
            // Clean and standardize the data
            const cleanedData = this.sanitizeData(parsedData);
            this.logger.info(`Data loaded successfully`, 'DATA_PROCESSOR', {
                filePath,
                managerName: cleanedData.managerName,
                holdingsCount: cleanedData.holdings.length,
                sectorColorsCount: cleanedData.sectorColors.length
            });
            endTiming();
            return cleanedData;
        }
        catch (error) {
            endTiming();
            throw error;
        }
    }
    /**
     * Validate data structure and format
     * @param data - Data object to validate
     * @returns boolean - True if data is valid
     */
    static validateData(data) {
        const validation = validateReportData(data);
        return validation.isValid;
    }
    /**
     * Clean and standardize data
     * @param data - Raw report data
     * @returns ReportData - Cleaned and standardized data
     */
    static sanitizeData(data) {
        return {
            managerName: this.sanitizeString(data.managerName),
            managerPhoto: this.sanitizePath(data.managerPhoto),
            mainTitle: this.sanitizeString(data.mainTitle),
            subTitle: this.sanitizeString(data.subTitle),
            brandLogo: this.sanitizePath(data.brandLogo),
            dataSource: this.sanitizeString(data.dataSource),
            disclaimer: this.sanitizeString(data.disclaimer),
            sectorColors: data.sectorColors.map(color => this.sanitizeColorCode(color)),
            holdings: data.holdings.map(holding => ({
                logo: this.sanitizePath(holding.logo),
                ticker: this.sanitizeTicker(holding.ticker),
                name: this.sanitizeString(holding.name),
                companyName: this.sanitizeString(holding.companyName),
                category: this.sanitizeString(holding.category),
                categoryColor: this.sanitizeColorCode(holding.categoryColor),
                percentage: this.sanitizePercentage(holding.percentage),
                ytdChange: this.sanitizeNumber(holding.ytdChange)
            }))
        };
    }
    /**
     * Load data with retry mechanism
     * @param filePath - Path to the JSON data file
     * @param maxRetries - Maximum number of retry attempts (default: 3)
     * @returns Promise<ReportData> - Parsed and validated report data
     */
    static async loadDataWithRetry(filePath, maxRetries = 3) {
        const retryManager = getRetryManager();
        return retryManager.executeWithRetry(() => this.loadData(filePath), `loadData(${filePath})`, {
            maxAttempts: maxRetries,
            retryableErrors: [ErrorType.FILE_SYSTEM_ERROR, ErrorType.NETWORK_ERROR]
        });
    }
    /**
     * Get default data structure for reference
     * @returns ReportData - Default data structure
     */
    static getDefaultData() {
        return {
            managerName: "",
            managerPhoto: "",
            mainTitle: "",
            subTitle: "",
            brandLogo: "",
            dataSource: "",
            disclaimer: "",
            sectorColors: [],
            holdings: []
        };
    }
    // Private helper methods for data sanitization
    static sanitizeString(value) {
        return value.trim().replace(/\s+/g, ' ');
    }
    static sanitizePath(value) {
        return value.trim().replace(/\\/g, '/');
    }
    static sanitizeTicker(value) {
        return value.trim().toUpperCase();
    }
    static sanitizePercentage(value) {
        const cleaned = value.trim();
        // Ensure percentage has % sign
        if (!cleaned.endsWith('%')) {
            return cleaned + '%';
        }
        return cleaned;
    }
    static sanitizeNumber(value) {
        // Round to 2 decimal places
        return Math.round(value * 100) / 100;
    }
    static sanitizeColorCode(value) {
        const cleaned = value.trim().toLowerCase();
        // Ensure color code starts with #
        if (!cleaned.startsWith('#')) {
            return '#' + cleaned;
        }
        return cleaned;
    }
    static formatValidationErrors(errors) {
        return errors.map(error => `${error.field}: ${error.message}`).join('; ');
    }
}
DataProcessor.logger = getLogger();
//# sourceMappingURL=DataProcessor.js.map