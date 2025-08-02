import { promises as fs } from 'fs';
import { join, resolve, normalize, isAbsolute } from 'path';
import { GeneratorError, ErrorType } from '../types/index.js';
import { getLogger } from './Logger.js';
/**
 * AssetManager service for handling static resource path resolution and validation
 */
export class AssetManager {
    /**
     * Validate all assets referenced in the report data
     * @param data - Report data containing asset references
     * @returns Promise<boolean> - True if all assets exist and are accessible
     * @throws GeneratorError - When assets are missing or inaccessible
     */
    static async validateAssets(data) {
        const endTiming = this.logger.startTiming('AssetManager.validateAssets');
        this.logger.info('Starting asset validation', 'ASSET_MANAGER');
        this.logger.incrementCounter('assetChecks');
        try {
            const assetPaths = this.extractAssetPaths(data);
            const missingAssets = [];
            const invalidAssets = [];
            this.logger.debug(`Validating ${assetPaths.length} assets`, 'ASSET_MANAGER', { assetPaths });
            for (const assetPath of assetPaths) {
                try {
                    const resolvedPath = this.resolveAssetPath(assetPath);
                    const exists = await this.checkAssetExists(resolvedPath);
                    if (!exists) {
                        missingAssets.push(assetPath);
                        this.logger.warn(`Asset not found: ${assetPath}`, 'ASSET_MANAGER');
                    }
                    else if (!this.isValidImageFile(resolvedPath)) {
                        invalidAssets.push(assetPath);
                        this.logger.warn(`Invalid asset format: ${assetPath}`, 'ASSET_MANAGER');
                    }
                    else {
                        this.logger.debug(`Asset validated: ${assetPath}`, 'ASSET_MANAGER');
                    }
                }
                catch (error) {
                    invalidAssets.push(assetPath);
                    this.logger.warn(`Asset validation error: ${assetPath}`, 'ASSET_MANAGER', { error });
                }
            }
            if (missingAssets.length > 0 || invalidAssets.length > 0) {
                const errorDetails = {
                    missingAssets,
                    invalidAssets,
                    totalAssets: assetPaths.length,
                    assetsDir: this.ASSETS_DIR,
                    supportedExtensions: this.SUPPORTED_IMAGE_EXTENSIONS
                };
                let errorMessage = 'Asset validation failed:';
                if (missingAssets.length > 0) {
                    errorMessage += ` ${missingAssets.length} missing assets`;
                }
                if (invalidAssets.length > 0) {
                    errorMessage += ` ${invalidAssets.length} invalid assets`;
                }
                const suggestions = [
                    'Check that all referenced files exist in the assets/ directory',
                    'Verify file paths in your data.json are correct',
                    'Ensure image files have supported extensions: ' + this.SUPPORTED_IMAGE_EXTENSIONS.join(', '),
                    'Check file permissions for the assets directory'
                ];
                if (missingAssets.length > 0) {
                    suggestions.push(`Missing files: ${missingAssets.join(', ')}`);
                }
                if (invalidAssets.length > 0) {
                    suggestions.push(`Invalid files: ${invalidAssets.join(', ')}`);
                }
                const generatorError = new GeneratorError(ErrorType.ASSET_NOT_FOUND, errorMessage, errorDetails, `Asset validation failed. ${missingAssets.length} files are missing and ${invalidAssets.length} files have invalid formats.`, suggestions, 'high');
                this.logger.logError(generatorError, 'ASSET_MANAGER');
                throw generatorError;
            }
            this.logger.info(`All ${assetPaths.length} assets validated successfully`, 'ASSET_MANAGER');
            endTiming();
            return true;
        }
        catch (error) {
            endTiming();
            throw error;
        }
    }
    /**
     * Resolve relative asset path to absolute path
     * @param relativePath - Relative path to the asset
     * @returns string - Absolute path to the asset
     * @throws GeneratorError - When path is invalid or outside assets directory
     */
    static resolveAssetPath(relativePath) {
        if (!relativePath || typeof relativePath !== 'string') {
            throw new GeneratorError(ErrorType.ASSET_NOT_FOUND, 'Asset path cannot be empty or invalid', { providedPath: relativePath });
        }
        // Normalize the path to handle different path separators
        const normalizedPath = normalize(relativePath);
        // Security check: prevent path traversal attacks
        if (normalizedPath.includes('..')) {
            throw new GeneratorError(ErrorType.ASSET_NOT_FOUND, 'Asset path cannot contain parent directory references (..)', { providedPath: relativePath, normalizedPath });
        }
        // If path is already absolute, validate it's within the assets directory
        if (isAbsolute(normalizedPath)) {
            const assetsAbsolutePath = resolve(this.ASSETS_DIR);
            if (!normalizedPath.startsWith(assetsAbsolutePath)) {
                throw new GeneratorError(ErrorType.ASSET_NOT_FOUND, 'Absolute asset path must be within the assets directory', { providedPath: relativePath, assetsDir: assetsAbsolutePath });
            }
            return normalizedPath;
        }
        // Handle paths that start with assets/ or ./assets/
        let cleanPath = normalizedPath;
        if (cleanPath.startsWith('./')) {
            cleanPath = cleanPath.substring(2);
        }
        if (cleanPath.startsWith('assets/')) {
            cleanPath = cleanPath.substring(7);
        }
        // Resolve to absolute path within assets directory
        const resolvedPath = resolve(join(this.ASSETS_DIR, cleanPath));
        // Final security check: ensure resolved path is still within assets directory
        const assetsAbsolutePath = resolve(this.ASSETS_DIR);
        if (!resolvedPath.startsWith(assetsAbsolutePath)) {
            throw new GeneratorError(ErrorType.ASSET_NOT_FOUND, 'Resolved asset path is outside the assets directory', {
                providedPath: relativePath,
                resolvedPath,
                assetsDir: assetsAbsolutePath
            });
        }
        return resolvedPath;
    }
    /**
     * Check if an asset file exists and is accessible
     * @param path - Path to the asset file
     * @returns Promise<boolean> - True if asset exists and is accessible
     */
    static async checkAssetExists(path) {
        try {
            const stats = await fs.stat(path);
            return stats.isFile();
        }
        catch (error) {
            return false;
        }
    }
    /**
     * Get standardized asset path for use in the application
     * @param relativePath - Relative path to the asset
     * @returns string - Standardized path for use in the application
     */
    static getStandardizedPath(relativePath) {
        const resolvedPath = this.resolveAssetPath(relativePath);
        const assetsAbsolutePath = resolve(this.ASSETS_DIR);
        // Return path relative to assets directory with forward slashes
        const relativePart = resolvedPath.substring(assetsAbsolutePath.length + 1);
        return relativePart.replace(/\\/g, '/');
    }
    /**
     * Get all asset paths referenced in the report data
     * @param data - Report data to extract asset paths from
     * @returns string[] - Array of asset paths
     */
    static extractAssetPaths(data) {
        const paths = [];
        // Add manager photo
        if (data.managerPhoto) {
            paths.push(data.managerPhoto);
        }
        // Add brand logo
        if (data.brandLogo) {
            paths.push(data.brandLogo);
        }
        // Add stock logos
        data.holdings.forEach(holding => {
            if (holding.logo) {
                paths.push(holding.logo);
            }
        });
        // Remove duplicates and empty paths
        return [...new Set(paths.filter(path => path && path.trim().length > 0))];
    }
    /**
     * Validate assets with detailed error reporting
     * @param data - Report data containing asset references
     * @returns Promise<AssetValidationResult> - Detailed validation result
     */
    static async validateAssetsDetailed(data) {
        const assetPaths = this.extractAssetPaths(data);
        const results = [];
        for (const assetPath of assetPaths) {
            const detail = {
                originalPath: assetPath,
                resolvedPath: '',
                exists: false,
                isValid: false,
                error: null
            };
            try {
                detail.resolvedPath = this.resolveAssetPath(assetPath);
                detail.exists = await this.checkAssetExists(detail.resolvedPath);
                detail.isValid = detail.exists && this.isValidImageFile(detail.resolvedPath);
            }
            catch (error) {
                detail.error = error instanceof Error ? error.message : String(error);
            }
            results.push(detail);
        }
        const validAssets = results.filter(r => r.isValid);
        const invalidAssets = results.filter(r => !r.isValid);
        return {
            isValid: invalidAssets.length === 0,
            totalAssets: results.length,
            validAssets: validAssets.length,
            invalidAssets: invalidAssets.length,
            details: results
        };
    }
    /**
     * Create missing asset directories
     * @param assetPaths - Array of asset paths to ensure directories exist for
     * @returns Promise<void>
     */
    static async ensureAssetDirectories(assetPaths) {
        const directories = new Set();
        for (const assetPath of assetPaths) {
            try {
                const resolvedPath = this.resolveAssetPath(assetPath);
                const directory = resolve(resolvedPath, '..');
                directories.add(directory);
            }
            catch (error) {
                // Skip invalid paths
                continue;
            }
        }
        for (const directory of directories) {
            try {
                await fs.mkdir(directory, { recursive: true });
            }
            catch (error) {
                throw new GeneratorError(ErrorType.ASSET_NOT_FOUND, `Failed to create asset directory: ${directory}`, { directory, originalError: error });
            }
        }
    }
    /**
     * Get asset usage statistics
     * @param data - Report data to analyze
     * @returns AssetUsageStats - Statistics about asset usage
     */
    static getAssetUsageStats(data) {
        // Get all paths including duplicates (before deduplication)
        const allPaths = [];
        // Add manager photo
        if (data.managerPhoto) {
            allPaths.push(data.managerPhoto);
        }
        // Add brand logo
        if (data.brandLogo) {
            allPaths.push(data.brandLogo);
        }
        // Add stock logos
        data.holdings.forEach(holding => {
            if (holding.logo) {
                allPaths.push(holding.logo);
            }
        });
        // Filter out empty paths
        const validPaths = allPaths.filter(path => path && path.trim().length > 0);
        const extensionCounts = {};
        const pathCounts = {};
        validPaths.forEach(path => {
            // Count by extension
            const extension = this.getFileExtension(path).toLowerCase();
            extensionCounts[extension] = (extensionCounts[extension] || 0) + 1;
            // Count by path (for duplicate detection)
            pathCounts[path] = (pathCounts[path] || 0) + 1;
        });
        const duplicates = Object.entries(pathCounts)
            .filter(([, count]) => count > 1)
            .map(([path]) => path);
        const uniquePaths = [...new Set(validPaths)];
        return {
            totalAssets: uniquePaths.length,
            uniqueAssets: uniquePaths.length,
            duplicateAssets: duplicates,
            extensionBreakdown: extensionCounts,
            managerPhotoUsed: !!data.managerPhoto,
            brandLogoUsed: !!data.brandLogo,
            stockLogosCount: data.holdings.filter(h => h.logo).length
        };
    }
    // Private helper methods
    static isValidImageFile(filePath) {
        const extension = this.getFileExtension(filePath).toLowerCase();
        return this.SUPPORTED_IMAGE_EXTENSIONS.includes(extension);
    }
    static getFileExtension(filePath) {
        const lastDotIndex = filePath.lastIndexOf('.');
        return lastDotIndex === -1 ? '' : filePath.substring(lastDotIndex);
    }
}
AssetManager.ASSETS_DIR = 'assets';
AssetManager.SUPPORTED_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.svg', '.webp'];
AssetManager.logger = getLogger();
//# sourceMappingURL=AssetManager.js.map