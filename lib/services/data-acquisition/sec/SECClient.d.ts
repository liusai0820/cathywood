/**
 * SEC EDGAR API Client
 */
import type { DataAcquisitionConfig } from '../types';
export interface SECFilingInfo {
    accessionNumber: string;
    filingDate: string;
    reportDate: string;
    form: string;
    size: number;
    isXBRL: boolean;
    isInlineXBRL: boolean;
    primaryDocument: string;
}
export interface SECCompanyInfo {
    cik: string;
    entityName: string;
    sic: string;
    sicDescription: string;
    ownerOrg: string;
    stateOfIncorporation: string;
    fiscalYearEnd: string;
    formerNames: string[];
}
export declare class SECClient {
    private baseUrl;
    private userAgent;
    private requestDelay;
    private lastRequestTime;
    constructor(config: DataAcquisitionConfig['sec']);
    /**
     * 确保请求间隔符合SEC要求
     */
    private enforceRateLimit;
    /**
     * 发送HTTP请求到SEC API
     */
    private makeRequest;
    /**
     * 获取公司基本信息
     */
    getCompanyInfo(cik: string): Promise<SECCompanyInfo>;
    /**
     * 获取公司的所有报告列表
     */
    getCompanyFilings(cik: string, form?: string): Promise<SECFilingInfo[]>;
    /**
     * 获取最新的13F报告
     */
    getLatest13F(cik: string): Promise<SECFilingInfo | null>;
    /**
     * 下载报告文档内容
     */
    getFilingDocument(accessionNumber: string, primaryDocument: string): Promise<string>;
    /**
     * 获取13F报告的完整内容
     */
    get13FContent(cik: string): Promise<{
        filing: SECFilingInfo;
        content: string;
    } | null>;
    /**
     * 搜索公司（通过名称或CIK）
     */
    searchCompany(query: string): Promise<Array<{
        cik: string;
        name: string;
        ticker?: string;
    }>>;
    /**
     * 验证CIK是否存在
     */
    validateCik(cik: string): Promise<boolean>;
    /**
     * 获取公司的所有13F报告历史
     */
    get13FHistory(cik: string, limit?: number): Promise<SECFilingInfo[]>;
    /**
     * 检查13F报告是否可用
     */
    is13FAvailable(cik: string): Promise<boolean>;
}
//# sourceMappingURL=SECClient.d.ts.map