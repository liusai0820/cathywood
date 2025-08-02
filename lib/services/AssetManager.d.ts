import { ReportData } from '../types/index.js';
/**
 * AssetManager service for handling static resource path resolution and validation
 */
export declare class AssetManager {
    private static readonly ASSETS_DIR;
    private static readonly SUPPORTED_IMAGE_EXTENSIONS;
    private static logger;
    /**
     * Validate all assets referenced in the report data
     * @param data - Report data containing asset references
     * @returns Promise<boolean> - True if all assets exist and are accessible
     * @throws GeneratorError - When assets are missing or inaccessible
     */
    static validateAssets(data: ReportData): Promise<boolean>;
    /**
     * Resolve relative asset path to absolute path
     * @param relativePath - Relative path to the asset
     * @returns string - Absolute path to the asset
     * @throws GeneratorError - When path is invalid or outside assets directory
     */
    static resolveAssetPath(relativePath: string): string;
    /**
     * Check if an asset file exists and is accessible
     * @param path - Path to the asset file
     * @returns Promise<boolean> - True if asset exists and is accessible
     */
    static checkAssetExists(path: string): Promise<boolean>;
    /**
     * Get standardized asset path for use in the application
     * @param relativePath - Relative path to the asset
     * @returns string - Standardized path for use in the application
     */
    static getStandardizedPath(relativePath: string): string;
    /**
     * Get all asset paths referenced in the report data
     * @param data - Report data to extract asset paths from
     * @returns string[] - Array of asset paths
     */
    static extractAssetPaths(data: ReportData): string[];
    /**
     * Validate assets with detailed error reporting
     * @param data - Report data containing asset references
     * @returns Promise<AssetValidationResult> - Detailed validation result
     */
    static validateAssetsDetailed(data: ReportData): Promise<AssetValidationResult>;
    /**
     * Create missing asset directories
     * @param assetPaths - Array of asset paths to ensure directories exist for
     * @returns Promise<void>
     */
    static ensureAssetDirectories(assetPaths: string[]): Promise<void>;
    /**
     * Get asset usage statistics
     * @param data - Report data to analyze
     * @returns AssetUsageStats - Statistics about asset usage
     */
    static getAssetUsageStats(data: ReportData): AssetUsageStats;
    private static isValidImageFile;
    private static getFileExtension;
}
export interface AssetValidationDetail {
    originalPath: string;
    resolvedPath: string;
    exists: boolean;
    isValid: boolean;
    error: string | null;
}
export interface AssetValidationResult {
    isValid: boolean;
    totalAssets: number;
    validAssets: number;
    invalidAssets: number;
    details: AssetValidationDetail[];
}
export interface AssetUsageStats {
    totalAssets: number;
    uniqueAssets: number;
    duplicateAssets: string[];
    extensionBreakdown: Record<string, number>;
    managerPhotoUsed: boolean;
    brandLogoUsed: boolean;
    stockLogosCount: number;
}
//# sourceMappingURL=AssetManager.d.ts.map