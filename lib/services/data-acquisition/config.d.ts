/**
 * Data Acquisition System Configuration
 */
import type { DataAcquisitionConfig } from './types';
/**
 * 获取数据获取系统配置
 */
export declare function getDataAcquisitionConfig(): DataAcquisitionConfig;
/**
 * 验证配置是否有效
 */
export declare function validateConfig(config: DataAcquisitionConfig): string[];
/**
 * 行业分类映射
 */
export declare const SECTOR_MAPPING: {
    readonly Technology: "#3b82f6";
    readonly Healthcare: "#10b981";
    readonly 'Financial Services': "#f59e0b";
    readonly 'Consumer Cyclical': "#ef4444";
    readonly 'Communication Services': "#8b5cf6";
    readonly Industrials: "#06b6d4";
    readonly 'Consumer Defensive': "#84cc16";
    readonly Energy: "#f97316";
    readonly Utilities: "#6366f1";
    readonly 'Real Estate': "#ec4899";
    readonly Materials: "#14b8a6";
    readonly Other: "#6b7280";
};
/**
 * 获取行业颜色
 */
export declare function getSectorColor(sector: string): string;
/**
 * 获取所有可用的行业颜色
 */
export declare function getAllSectorColors(): string[];
/**
 * 知名基金公司 CIK 映射
 */
export declare const WELL_KNOWN_FUNDS: {
    readonly 'ARK Investment Management': "0001649339";
    readonly 'Berkshire Hathaway': "0001067983";
    readonly 'Vanguard Group': "0000102909";
    readonly BlackRock: "0001086364";
    readonly Fidelity: "0000315066";
    readonly 'State Street': "0000093751";
    readonly 'T. Rowe Price': "0000916457";
    readonly 'Capital Group': "0000811006";
    readonly 'JPMorgan Chase': "0000019617";
    readonly 'Goldman Sachs': "0000886982";
};
/**
 * 根据基金名称获取 CIK
 */
export declare function getFundCik(fundName: string): string | null;
/**
 * 环境变量模板
 */
export declare const ENV_TEMPLATE: string;
/**
 * 生成环境变量文件
 */
export declare function generateEnvFile(): string;
//# sourceMappingURL=config.d.ts.map