/**
 * SEC 13F Report Parser
 */
import type { SEC13FData } from '../types';
export interface RawHolding {
    nameOfIssuer: string;
    titleOfClass: string;
    cusip: string;
    value: number;
    shrsOrPrnAmt: {
        sshPrnamt: number;
        sshPrnamtType: 'SH' | 'PRN';
    };
    putCall?: 'Put' | 'Call';
    investmentDiscretion: 'SOLE' | 'SHARED' | 'NONE';
    otherManager?: string;
    votingAuthority: {
        sole: number;
        shared: number;
        none: number;
    };
}
export declare class SEC13FParser {
    /**
     * 解析13F报告内容
     */
    static parse13FContent(content: string, cik: string, fundName: string): SEC13FData;
    /**
     * 解析XML格式的13F报告
     */
    private static parseXML13F;
    /**
     * 解析HTML格式的13F报告
     */
    private static parseHTML13F;
    /**
     * 解析纯文本格式的13F报告
     */
    private static parseText13F;
    /**
     * 从XML内容中提取持仓信息
     */
    private static extractHoldingsFromXML;
    /**
     * 解析单个XML infoTable
     */
    private static parseXMLInfoTable;
    /**
     * 从文本内容中提取持仓信息
     */
    private static extractHoldingsFromText;
    /**
     * 解析单行持仓文本
     */
    private static parseTextHoldingLine;
    /**
     * 从文本中提取CUSIP
     */
    private static extractCUSIP;
    /**
     * 从文本中提取价值
     */
    private static extractValue;
    /**
     * 从文本中提取股数
     */
    private static extractShares;
    /**
     * 处理持仓数据（计算百分比、排序等）
     */
    private static processHoldings;
    /**
     * 根据公司名称猜测股票代码
     */
    private static guessTicker;
    /**
     * 验证13F数据的完整性
     */
    static validate13FData(data: SEC13FData): {
        isValid: boolean;
        errors: string[];
    };
}
//# sourceMappingURL=SEC13FParser.d.ts.map