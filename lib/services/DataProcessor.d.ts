import { ReportData } from '../types/index.js';
/**
 * DataProcessor service for reading, validating, and processing report data
 */
export declare class DataProcessor {
    private static logger;
    /**
     * Load and parse data from a JSON file
     * @param filePath - Path to the JSON data file
     * @returns Promise<ReportData> - Parsed and validated report data
     * @throws GeneratorError - When file not found, invalid JSON, or validation fails
     */
    static loadData(filePath: string): Promise<ReportData>;
    /**
     * Validate data structure and format
     * @param data - Data object to validate
     * @returns boolean - True if data is valid
     */
    static validateData(data: any): boolean;
    /**
     * Clean and standardize data
     * @param data - Raw report data
     * @returns ReportData - Cleaned and standardized data
     */
    static sanitizeData(data: ReportData): ReportData;
    /**
     * Load data with retry mechanism
     * @param filePath - Path to the JSON data file
     * @param maxRetries - Maximum number of retry attempts (default: 3)
     * @returns Promise<ReportData> - Parsed and validated report data
     */
    static loadDataWithRetry(filePath: string, maxRetries?: number): Promise<ReportData>;
    /**
     * Get default data structure for reference
     * @returns ReportData - Default data structure
     */
    static getDefaultData(): ReportData;
    private static sanitizeString;
    private static sanitizePath;
    private static sanitizeTicker;
    private static sanitizePercentage;
    private static sanitizeNumber;
    private static sanitizeColorCode;
    private static formatValidationErrors;
}
//# sourceMappingURL=DataProcessor.d.ts.map