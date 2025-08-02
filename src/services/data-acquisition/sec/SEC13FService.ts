/**
 * SEC 13F Data Service
 */

import type { SEC13FService as ISEC13FService, SEC13FData, Holding, FundInfo, DataAcquisitionConfig } from '../types';
import { DataAcquisitionError, DataAcquisitionErrorType } from '../types';
import { SECClient } from './SECClient';
import { SEC13FParser } from './SEC13FParser';
import { formatCik, isValidCik } from '../utils';

export class SEC13FService implements ISEC13FService {
  private client: SECClient;

  constructor(config: DataAcquisitionConfig['sec']) {
    this.client = new SECClient(config);
  }

  /**
   * 获取最新的13F报告数据
   */
  async getLatest13F(cik: string): Promise<SEC13FData> {
    if (!isValidCik(cik)) {
      throw new DataAcquisitionError(
        DataAcquisitionErrorType.VALIDATION_ERROR,
        `Invalid CIK format: ${cik}`
      );
    }

    try {
      // 获取公司基本信息
      const companyInfo = await this.client.getCompanyInfo(cik);
      
      // 获取13F报告内容
      const result = await this.client.get13FContent(cik);
      
      if (!result) {
        throw new DataAcquisitionError(
          DataAcquisitionErrorType.SEC_API_ERROR,
          `No 13F filings found for CIK: ${cik}`,
          { cik }
        );
      }

      // 解析13F内容
      const data = SEC13FParser.parse13FContent(
        result.content,
        formatCik(cik),
        companyInfo.entityName
      );

      // 验证数据
      const validation = SEC13FParser.validate13FData(data);
      if (!validation.isValid) {
        throw new DataAcquisitionError(
          DataAcquisitionErrorType.DATA_PARSING_ERROR,
          `Invalid 13F data: ${validation.errors.join(', ')}`,
          { cik, errors: validation.errors }
        );
      }

      return data;

    } catch (error) {
      if (error instanceof DataAcquisitionError) {
        throw error;
      }

      throw new DataAcquisitionError(
        DataAcquisitionErrorType.SEC_API_ERROR,
        `Failed to get 13F data for CIK ${cik}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { cik, originalError: error }
      );
    }
  }

  /**
   * 解析持仓数据（从原始13F内容）
   */
  async parseHoldings(filingData: string): Promise<Holding[]> {
    try {
      // 这个方法主要用于测试或直接解析已有的13F内容
      const data = SEC13FParser.parse13FContent(filingData, 'unknown', 'Unknown Fund');
      return data.holdings;
    } catch (error) {
      throw new DataAcquisitionError(
        DataAcquisitionErrorType.DATA_PARSING_ERROR,
        `Failed to parse holdings: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { originalError: error }
      );
    }
  }

  /**
   * 获取基金基本信息
   */
  async getFundInfo(cik: string): Promise<FundInfo> {
    if (!isValidCik(cik)) {
      throw new DataAcquisitionError(
        DataAcquisitionErrorType.VALIDATION_ERROR,
        `Invalid CIK format: ${cik}`
      );
    }

    try {
      const companyInfo = await this.client.getCompanyInfo(cik);
      
      return {
        cik: formatCik(cik),
        name: companyInfo.entityName,
        sic: companyInfo.sic,
        sicDescription: companyInfo.sicDescription,
        ownerOrg: companyInfo.ownerOrg,
        stateOfIncorporation: companyInfo.stateOfIncorporation,
        fiscalYearEnd: companyInfo.fiscalYearEnd,
      };

    } catch (error) {
      if (error instanceof DataAcquisitionError) {
        throw error;
      }

      throw new DataAcquisitionError(
        DataAcquisitionErrorType.SEC_API_ERROR,
        `Failed to get fund info for CIK ${cik}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { cik, originalError: error }
      );
    }
  }

  /**
   * 搜索基金
   */
  async searchFunds(query: string): Promise<Array<{ cik: string; name: string; ticker?: string }>> {
    try {
      return await this.client.searchCompany(query);
    } catch (error) {
      throw new DataAcquisitionError(
        DataAcquisitionErrorType.SEC_API_ERROR,
        `Failed to search funds: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { query, originalError: error }
      );
    }
  }

  /**
   * 获取13F报告历史
   */
  async get13FHistory(cik: string, limit: number = 10): Promise<Array<{
    reportDate: string;
    filingDate: string;
    totalValue: number;
    holdingsCount: number;
  }>> {
    if (!isValidCik(cik)) {
      throw new DataAcquisitionError(
        DataAcquisitionErrorType.VALIDATION_ERROR,
        `Invalid CIK format: ${cik}`
      );
    }

    try {
      const filings = await this.client.get13FHistory(cik, limit);
      const history: Array<{
        reportDate: string;
        filingDate: string;
        totalValue: number;
        holdingsCount: number;
      }> = [];

      // 对于每个历史报告，我们只返回基本信息
      // 如果需要详细数据，可以单独调用getLatest13F
      for (const filing of filings) {
        history.push({
          reportDate: filing.reportDate,
          filingDate: filing.filingDate,
          totalValue: 0, // 需要解析完整内容才能获得
          holdingsCount: 0, // 需要解析完整内容才能获得
        });
      }

      return history;

    } catch (error) {
      if (error instanceof DataAcquisitionError) {
        throw error;
      }

      throw new DataAcquisitionError(
        DataAcquisitionErrorType.SEC_API_ERROR,
        `Failed to get 13F history for CIK ${cik}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { cik, originalError: error }
      );
    }
  }

  /**
   * 验证CIK是否有13F报告
   */
  async has13FFilings(cik: string): Promise<boolean> {
    try {
      return await this.client.is13FAvailable(cik);
    } catch (error) {
      return false;
    }
  }

  /**
   * 获取前N大持仓
   */
  async getTopHoldings(cik: string, limit: number = 10): Promise<Holding[]> {
    const data = await this.getLatest13F(cik);
    return data.holdings.slice(0, limit);
  }

  /**
   * 获取13F数据摘要
   */
  async get13FSummary(cik: string): Promise<{
    fundName: string;
    reportDate: string;
    totalValue: number;
    holdingsCount: number;
    topHoldings: Array<{ ticker: string; companyName: string; percentage: number }>;
  }> {
    const data = await this.getLatest13F(cik);
    
    return {
      fundName: data.fundName,
      reportDate: data.reportDate,
      totalValue: data.totalValue,
      holdingsCount: data.holdings.length,
      topHoldings: data.holdings.slice(0, 5).map(holding => ({
        ticker: holding.ticker,
        companyName: holding.companyName,
        percentage: holding.percentage,
      })),
    };
  }

  /**
   * 批量获取多个基金的13F数据
   */
  async getBatch13F(ciks: string[]): Promise<Array<{ cik: string; data?: SEC13FData; error?: string }>> {
    const results: Array<{ cik: string; data?: SEC13FData; error?: string }> = [];

    for (const cik of ciks) {
      try {
        const data = await this.getLatest13F(cik);
        results.push({ cik, data });
      } catch (error) {
        results.push({ 
          cik, 
          error: error instanceof Error ? error.message : 'Unknown error' 
        });
      }
    }

    return results;
  }
}