/**
 * SEC EDGAR API Client
 */

import type { DataAcquisitionConfig } from '../types';
import { DataAcquisitionError, DataAcquisitionErrorType } from '../types';
import { withRetry, delay, formatCik, isValidCik, isSuccessStatus, isRetryableStatus } from '../utils';
import { RETRY_CONFIGS } from '../types';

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

export class SECClient {
  private baseUrl: string;
  private userAgent: string;
  private requestDelay: number;
  private lastRequestTime = 0;

  constructor(config: DataAcquisitionConfig['sec']) {
    this.baseUrl = config.baseUrl;
    this.userAgent = config.userAgent;
    this.requestDelay = config.requestDelay;
  }

  /**
   * 确保请求间隔符合SEC要求
   */
  private async enforceRateLimit(): Promise<void> {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    
    if (timeSinceLastRequest < this.requestDelay) {
      await delay(this.requestDelay - timeSinceLastRequest);
    }
    
    this.lastRequestTime = Date.now();
  }

  /**
   * 发送HTTP请求到SEC API
   */
  private async makeRequest(url: string): Promise<Response> {
    await this.enforceRateLimit();

    const response = await fetch(url, {
      headers: {
        'User-Agent': this.userAgent,
        'Accept': 'application/json',
        'Host': 'data.sec.gov',
      },
    });

    if (!isSuccessStatus(response.status)) {
      if (isRetryableStatus(response.status)) {
        throw new DataAcquisitionError(
          DataAcquisitionErrorType.SEC_API_ERROR,
          `SEC API returned ${response.status}: ${response.statusText}`,
          { status: response.status, url }
        );
      } else {
        throw new DataAcquisitionError(
          DataAcquisitionErrorType.SEC_API_ERROR,
          `SEC API request failed: ${response.status} ${response.statusText}`,
          { status: response.status, url, permanent: true }
        );
      }
    }

    return response;
  }

  /**
   * 获取公司基本信息
   */
  async getCompanyInfo(cik: string): Promise<SECCompanyInfo> {
    if (!isValidCik(cik)) {
      throw new DataAcquisitionError(
        DataAcquisitionErrorType.VALIDATION_ERROR,
        `Invalid CIK format: ${cik}`
      );
    }

    const formattedCik = formatCik(cik);
    const url = `${this.baseUrl}/submissions/CIK${formattedCik}.json`;

    return withRetry(async () => {
      const response = await this.makeRequest(url);
      const data = await response.json();

      return {
        cik: data.cik,
        entityName: data.name,
        sic: data.sic,
        sicDescription: data.sicDescription,
        ownerOrg: data.ownerOrg || '',
        stateOfIncorporation: data.stateOfIncorporation || '',
        fiscalYearEnd: data.fiscalYearEnd || '',
        formerNames: data.formerNames || [],
      };
    }, RETRY_CONFIGS.SEC_API);
  }

  /**
   * 获取公司的所有报告列表
   */
  async getCompanyFilings(cik: string, form?: string): Promise<SECFilingInfo[]> {
    if (!isValidCik(cik)) {
      throw new DataAcquisitionError(
        DataAcquisitionErrorType.VALIDATION_ERROR,
        `Invalid CIK format: ${cik}`
      );
    }

    const formattedCik = formatCik(cik);
    const url = `${this.baseUrl}/submissions/CIK${formattedCik}.json`;

    return withRetry(async () => {
      const response = await this.makeRequest(url);
      const data = await response.json();

      if (!data.filings || !data.filings.recent) {
        return [];
      }

      const filings = data.filings.recent;
      const results: SECFilingInfo[] = [];

      for (let i = 0; i < filings.accessionNumber.length; i++) {
        const filingForm = filings.form[i];
        
        // 如果指定了表单类型，则过滤
        if (form && filingForm !== form) {
          continue;
        }

        results.push({
          accessionNumber: filings.accessionNumber[i],
          filingDate: filings.filingDate[i],
          reportDate: filings.reportDate[i],
          form: filingForm,
          size: filings.size[i],
          isXBRL: filings.isXBRL[i] === 1,
          isInlineXBRL: filings.isInlineXBRL[i] === 1,
          primaryDocument: filings.primaryDocument[i],
        });
      }

      return results;
    }, RETRY_CONFIGS.SEC_API);
  }

  /**
   * 获取最新的13F报告
   */
  async getLatest13F(cik: string): Promise<SECFilingInfo | null> {
    const filings = await this.getCompanyFilings(cik, '13F-HR');
    
    if (filings.length === 0) {
      return null;
    }

    // 按报告日期排序，获取最新的
    filings.sort((a, b) => new Date(b.reportDate).getTime() - new Date(a.reportDate).getTime());
    return filings[0];
  }

  /**
   * 下载报告文档内容
   */
  async getFilingDocument(accessionNumber: string, primaryDocument: string): Promise<string> {
    // 格式化 accession number (移除连字符)
    const formattedAccession = accessionNumber.replace(/-/g, '');
    const url = `${this.baseUrl}/Archives/edgar/data/${formattedAccession}/${primaryDocument}`;

    return withRetry(async () => {
      const response = await this.makeRequest(url);
      return await response.text();
    }, RETRY_CONFIGS.SEC_API);
  }

  /**
   * 获取13F报告的完整内容
   */
  async get13FContent(cik: string): Promise<{ filing: SECFilingInfo; content: string } | null> {
    const filing = await this.getLatest13F(cik);
    
    if (!filing) {
      return null;
    }

    const content = await this.getFilingDocument(filing.accessionNumber, filing.primaryDocument);
    
    return {
      filing,
      content,
    };
  }

  /**
   * 搜索公司（通过名称或CIK）
   */
  async searchCompany(query: string): Promise<Array<{ cik: string; name: string; ticker?: string }>> {
    // 如果查询看起来像CIK，直接获取公司信息
    if (isValidCik(query)) {
      try {
        const info = await this.getCompanyInfo(query);
        return [{
          cik: info.cik,
          name: info.entityName,
        }];
      } catch (error) {
        return [];
      }
    }

    // 否则使用公司搜索API
    const url = `${this.baseUrl}/files/company_tickers.json`;

    return withRetry(async () => {
      const response = await this.makeRequest(url);
      const data = await response.json();

      const results: Array<{ cik: string; name: string; ticker?: string }> = [];
      const queryLower = query.toLowerCase();

      // 搜索匹配的公司
      for (const key in data) {
        const company = data[key];
        const name = company.title?.toLowerCase() || '';
        const ticker = company.ticker?.toLowerCase() || '';

        if (name.includes(queryLower) || ticker.includes(queryLower)) {
          results.push({
            cik: String(company.cik_str).padStart(10, '0'),
            name: company.title,
            ticker: company.ticker,
          });
        }
      }

      return results.slice(0, 10); // 限制返回结果数量
    }, RETRY_CONFIGS.SEC_API);
  }

  /**
   * 验证CIK是否存在
   */
  async validateCik(cik: string): Promise<boolean> {
    try {
      await this.getCompanyInfo(cik);
      return true;
    } catch (error) {
      if (error instanceof DataAcquisitionError && error.details?.permanent) {
        return false;
      }
      throw error;
    }
  }

  /**
   * 获取公司的所有13F报告历史
   */
  async get13FHistory(cik: string, limit: number = 10): Promise<SECFilingInfo[]> {
    const filings = await this.getCompanyFilings(cik, '13F-HR');
    
    // 按报告日期排序
    filings.sort((a, b) => new Date(b.reportDate).getTime() - new Date(a.reportDate).getTime());
    
    return filings.slice(0, limit);
  }

  /**
   * 检查13F报告是否可用
   */
  async is13FAvailable(cik: string): Promise<boolean> {
    try {
      const filing = await this.getLatest13F(cik);
      return filing !== null;
    } catch (error) {
      return false;
    }
  }
}