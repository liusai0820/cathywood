// Core data types for the investment chart generator

export interface StockHolding {
  logo: string;
  ticker: string;
  name: string;
  companyName: string;
  category: string;
  brandColor: string;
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
  maxLogFileSize: number; // in MB
  maxLogFiles: number;
}

export interface RetryConfig {
  maxAttempts: number;
  baseDelay: number; // in milliseconds
  maxDelay: number; // in milliseconds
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

export enum ErrorType {
  DATA_NOT_FOUND = 'DATA_NOT_FOUND',
  INVALID_DATA_FORMAT = 'INVALID_DATA_FORMAT',
  ASSET_NOT_FOUND = 'ASSET_NOT_FOUND',
  RENDER_ERROR = 'RENDER_ERROR',
  SCREENSHOT_ERROR = 'SCREENSHOT_ERROR',
  BROWSER_ERROR = 'BROWSER_ERROR',
  FILE_SYSTEM_ERROR = 'FILE_SYSTEM_ERROR',
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR',
  MEMORY_ERROR = 'MEMORY_ERROR',
  CONFIGURATION_ERROR = 'CONFIGURATION_ERROR'
}

export class GeneratorError extends Error {
  public readonly timestamp: Date;
  public readonly userFriendlyMessage: string;
  public readonly suggestions: string[];
  public readonly severity: 'low' | 'medium' | 'high' | 'critical';

  constructor(
    public type: ErrorType,
    message: string,
    public details?: any,
    userFriendlyMessage?: string,
    suggestions?: string[],
    severity: 'low' | 'medium' | 'high' | 'critical' = 'medium'
  ) {
    super(message);
    this.name = 'GeneratorError';
    this.timestamp = new Date();
    this.userFriendlyMessage = userFriendlyMessage || this.generateUserFriendlyMessage();
    this.suggestions = suggestions || this.generateSuggestions();
    this.severity = severity;
  }

  private generateUserFriendlyMessage(): string {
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

  private generateSuggestions(): string[] {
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
export function isValidStockHolding(obj: any): obj is StockHolding {
  return (
    typeof obj === 'object' &&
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
    !isNaN(obj.ytdChange)
  );
}

export function isValidReportData(obj: any): obj is ReportData {
  return (
    typeof obj === 'object' &&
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
    obj.sectorColors.every((color: any) => typeof color === 'string' && color.length > 0)
  );
}

export function isValidGeneratorConfig(obj: any): obj is GeneratorConfig {
  return (
    typeof obj === 'object' &&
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
    obj.retryCount >= 0
  );
}

// Validation error details interface
export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

// Comprehensive validation function that returns detailed errors
export function validateReportData(obj: any): { isValid: boolean; errors: ValidationError[] } {
  const errors: ValidationError[] = [];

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
    } else if (obj[field].length === 0) {
      errors.push({ field, message: `${field} cannot be empty`, value: obj[field] });
    }
  });

  // Validate holdings array
  if (!Array.isArray(obj.holdings)) {
    errors.push({ field: 'holdings', message: 'holdings must be an array', value: obj.holdings });
  } else if (obj.holdings.length === 0) {
    errors.push({ field: 'holdings', message: 'holdings array cannot be empty', value: obj.holdings });
  } else {
    obj.holdings.forEach((holding: any, index: number) => {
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
  } else if (obj.sectorColors.length === 0) {
    errors.push({ field: 'sectorColors', message: 'sectorColors array cannot be empty', value: obj.sectorColors });
  } else {
    obj.sectorColors.forEach((color: any, index: number) => {
      if (typeof color !== 'string') {
        errors.push({ 
          field: `sectorColors[${index}]`, 
          message: 'sector color must be a string', 
          value: color 
        });
      } else if (color.length === 0) {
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

export function validateStockHolding(obj: any): { isValid: boolean; errors: ValidationError[] } {
  const errors: ValidationError[] = [];

  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
    return { isValid: false, errors: [{ field: 'root', message: 'Stock holding must be an object' }] };
  }

  // Validate required string fields
  const requiredStringFields = ['logo', 'ticker', 'name', 'companyName', 'category', 'categoryColor', 'percentage'];

  requiredStringFields.forEach(field => {
    if (typeof obj[field] !== 'string') {
      errors.push({ field, message: `${field} must be a string`, value: obj[field] });
    } else if (obj[field].length === 0) {
      errors.push({ field, message: `${field} cannot be empty`, value: obj[field] });
    }
  });

  // Validate ytdChange number field
  if (typeof obj.ytdChange !== 'number') {
    errors.push({ field: 'ytdChange', message: 'ytdChange must be a number', value: obj.ytdChange });
  } else if (isNaN(obj.ytdChange)) {
    errors.push({ field: 'ytdChange', message: 'ytdChange cannot be NaN', value: obj.ytdChange });
  }

  return { isValid: errors.length === 0, errors };
}