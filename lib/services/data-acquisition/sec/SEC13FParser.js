/**
 * SEC 13F Report Parser
 */
import { DataAcquisitionError, DataAcquisitionErrorType } from '../types';
import { calculatePercentage, normalizeCompanyName, extractTicker } from '../utils';
export class SEC13FParser {
    /**
     * 解析13F报告内容
     */
    static parse13FContent(content, cik, fundName) {
        try {
            // 尝试解析XML格式
            if (content.includes('<?xml') || content.includes('<XML>')) {
                return this.parseXML13F(content, cik, fundName);
            }
            // 尝试解析HTML格式
            if (content.includes('<html') || content.includes('<HTML>')) {
                return this.parseHTML13F(content, cik, fundName);
            }
            // 尝试解析纯文本格式
            return this.parseText13F(content, cik, fundName);
        }
        catch (error) {
            throw new DataAcquisitionError(DataAcquisitionErrorType.DATA_PARSING_ERROR, `Failed to parse 13F content: ${error instanceof Error ? error.message : 'Unknown error'}`, { cik, error });
        }
    }
    /**
     * 解析XML格式的13F报告
     */
    static parseXML13F(content, cik, fundName) {
        // 提取报告日期
        const reportDateMatch = content.match(/<reportCalendarOrQuarter>([^<]+)<\/reportCalendarOrQuarter>/i);
        const reportDate = reportDateMatch ? reportDateMatch[1] : '';
        // 提取提交日期
        const filingDateMatch = content.match(/<submissionType>13F-HR<\/submissionType>[\s\S]*?<acceptanceDatetime>([^<]+)<\/acceptanceDatetime>/i);
        const filingDate = filingDateMatch ? filingDateMatch[1].split(' ')[0] : '';
        // 提取持仓信息
        const holdings = this.extractHoldingsFromXML(content);
        const totalValue = holdings.reduce((sum, holding) => sum + holding.marketValue, 0);
        return {
            filingDate,
            reportDate,
            fundName,
            cik,
            holdings,
            totalValue,
        };
    }
    /**
     * 解析HTML格式的13F报告
     */
    static parseHTML13F(content, cik, fundName) {
        // 移除HTML标签，保留文本内容
        const textContent = content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
        return this.parseText13F(textContent, cik, fundName);
    }
    /**
     * 解析纯文本格式的13F报告
     */
    static parseText13F(content, cik, fundName) {
        const lines = content.split('\n').map(line => line.trim()).filter(line => line.length > 0);
        // 查找报告日期
        let reportDate = '';
        let filingDate = '';
        for (const line of lines) {
            if (line.includes('REPORT FOR THE CALENDAR YEAR OR QUARTER ENDED')) {
                const dateMatch = line.match(/(\d{2}\/\d{2}\/\d{4}|\d{4}-\d{2}-\d{2})/);
                if (dateMatch) {
                    reportDate = dateMatch[1];
                }
            }
            if (line.includes('FILED AS OF DATE')) {
                const dateMatch = line.match(/(\d{2}\/\d{2}\/\d{4}|\d{4}-\d{2}-\d{2})/);
                if (dateMatch) {
                    filingDate = dateMatch[1];
                }
            }
        }
        // 提取持仓信息
        const holdings = this.extractHoldingsFromText(content);
        const totalValue = holdings.reduce((sum, holding) => sum + holding.marketValue, 0);
        return {
            filingDate,
            reportDate,
            fundName,
            cik,
            holdings,
            totalValue,
        };
    }
    /**
     * 从XML内容中提取持仓信息
     */
    static extractHoldingsFromXML(content) {
        const holdings = [];
        // 查找所有infoTable条目
        const infoTableRegex = /<infoTable>([\s\S]*?)<\/infoTable>/gi;
        let match;
        while ((match = infoTableRegex.exec(content)) !== null) {
            const tableContent = match[1];
            try {
                const holding = this.parseXMLInfoTable(tableContent);
                if (holding) {
                    holdings.push(holding);
                }
            }
            catch (error) {
                console.warn('Failed to parse info table:', error);
                continue;
            }
        }
        return this.processHoldings(holdings);
    }
    /**
     * 解析单个XML infoTable
     */
    static parseXMLInfoTable(content) {
        const getValue = (tag) => {
            const match = content.match(new RegExp(`<${tag}>([^<]+)<\/${tag}>`, 'i'));
            return match ? match[1].trim() : '';
        };
        const getNumber = (tag) => {
            const value = getValue(tag);
            return value ? parseFloat(value.replace(/,/g, '')) : 0;
        };
        const nameOfIssuer = getValue('nameOfIssuer');
        const cusip = getValue('cusip');
        const value = getNumber('value') * 1000; // SEC reports in thousands
        const shares = getNumber('sshPrnamt');
        if (!nameOfIssuer || !cusip || value === 0) {
            return null;
        }
        // 尝试提取股票代码
        const ticker = extractTicker(nameOfIssuer) || this.guessTicker(nameOfIssuer);
        return {
            cusip,
            ticker: ticker || cusip.substring(0, 4), // 如果没有找到ticker，使用CUSIP前4位
            companyName: normalizeCompanyName(nameOfIssuer),
            shares,
            marketValue: value,
            percentage: 0, // 将在processHoldings中计算
        };
    }
    /**
     * 从文本内容中提取持仓信息
     */
    static extractHoldingsFromText(content) {
        const holdings = [];
        const lines = content.split('\n');
        let inHoldingsSection = false;
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            // 检测持仓部分开始
            if (line.includes('NAME OF ISSUER') && line.includes('TITLE OF CLASS') && line.includes('CUSIP')) {
                inHoldingsSection = true;
                continue;
            }
            // 检测持仓部分结束
            if (inHoldingsSection && (line.includes('TOTAL') || line.length === 0)) {
                if (line.includes('TOTAL')) {
                    break;
                }
                continue;
            }
            if (inHoldingsSection) {
                const holding = this.parseTextHoldingLine(line);
                if (holding) {
                    holdings.push(holding);
                }
            }
        }
        return this.processHoldings(holdings);
    }
    /**
     * 解析单行持仓文本
     */
    static parseTextHoldingLine(line) {
        // 尝试匹配常见的13F格式
        // 格式通常是: 公司名称 | 股票类别 | CUSIP | 价值 | 股数
        const parts = line.split(/\s{2,}|\t/).filter(part => part.trim().length > 0);
        if (parts.length < 4) {
            return null;
        }
        const nameOfIssuer = parts[0].trim();
        const cusip = this.extractCUSIP(line);
        const value = this.extractValue(line);
        const shares = this.extractShares(line);
        if (!nameOfIssuer || !cusip || value === 0) {
            return null;
        }
        const ticker = extractTicker(nameOfIssuer) || this.guessTicker(nameOfIssuer);
        return {
            cusip,
            ticker: ticker || cusip.substring(0, 4),
            companyName: normalizeCompanyName(nameOfIssuer),
            shares,
            marketValue: value,
            percentage: 0,
        };
    }
    /**
     * 从文本中提取CUSIP
     */
    static extractCUSIP(text) {
        const cusipMatch = text.match(/\b[0-9A-Z]{9}\b/);
        return cusipMatch ? cusipMatch[0] : '';
    }
    /**
     * 从文本中提取价值
     */
    static extractValue(text) {
        // 查找数字，通常是千位分隔的
        const valueMatches = text.match(/\b(\d{1,3}(?:,\d{3})*)\b/g);
        if (!valueMatches)
            return 0;
        // 取最大的数字作为价值
        const values = valueMatches.map(v => parseInt(v.replace(/,/g, '')));
        return Math.max(...values) * 1000; // SEC以千为单位报告
    }
    /**
     * 从文本中提取股数
     */
    static extractShares(text) {
        const shareMatches = text.match(/\b(\d{1,3}(?:,\d{3})*)\b/g);
        if (!shareMatches || shareMatches.length < 2)
            return 0;
        // 通常股数是第二大的数字
        const values = shareMatches.map(v => parseInt(v.replace(/,/g, '')));
        values.sort((a, b) => b - a);
        return values[1] || values[0];
    }
    /**
     * 处理持仓数据（计算百分比、排序等）
     */
    static processHoldings(holdings) {
        if (holdings.length === 0)
            return holdings;
        const totalValue = holdings.reduce((sum, holding) => sum + holding.marketValue, 0);
        // 计算百分比
        holdings.forEach(holding => {
            holding.percentage = calculatePercentage(holding.marketValue, totalValue);
        });
        // 按市值排序
        holdings.sort((a, b) => b.marketValue - a.marketValue);
        // 去重（基于CUSIP）
        const uniqueHoldings = new Map();
        holdings.forEach(holding => {
            if (!uniqueHoldings.has(holding.cusip) ||
                uniqueHoldings.get(holding.cusip).marketValue < holding.marketValue) {
                uniqueHoldings.set(holding.cusip, holding);
            }
        });
        return Array.from(uniqueHoldings.values());
    }
    /**
     * 根据公司名称猜测股票代码
     */
    static guessTicker(companyName) {
        const name = companyName.toLowerCase();
        // 一些常见的映射
        const commonMappings = {
            'apple': 'AAPL',
            'microsoft': 'MSFT',
            'amazon': 'AMZN',
            'google': 'GOOGL',
            'alphabet': 'GOOGL',
            'tesla': 'TSLA',
            'meta': 'META',
            'facebook': 'META',
            'netflix': 'NFLX',
            'nvidia': 'NVDA',
            'berkshire hathaway': 'BRK.B',
            'johnson & johnson': 'JNJ',
            'procter & gamble': 'PG',
            'coca cola': 'KO',
            'pepsi': 'PEP',
            'walmart': 'WMT',
            'disney': 'DIS',
            'intel': 'INTC',
            'cisco': 'CSCO',
            'oracle': 'ORCL',
            'salesforce': 'CRM',
            'adobe': 'ADBE',
            'paypal': 'PYPL',
            'visa': 'V',
            'mastercard': 'MA',
            'jpmorgan': 'JPM',
            'bank of america': 'BAC',
            'wells fargo': 'WFC',
            'goldman sachs': 'GS',
            'morgan stanley': 'MS',
        };
        for (const [key, ticker] of Object.entries(commonMappings)) {
            if (name.includes(key)) {
                return ticker;
            }
        }
        return '';
    }
    /**
     * 验证13F数据的完整性
     */
    static validate13FData(data) {
        const errors = [];
        if (!data.cik) {
            errors.push('Missing CIK');
        }
        if (!data.fundName) {
            errors.push('Missing fund name');
        }
        if (!data.reportDate) {
            errors.push('Missing report date');
        }
        if (!data.holdings || data.holdings.length === 0) {
            errors.push('No holdings found');
        }
        if (data.totalValue <= 0) {
            errors.push('Invalid total value');
        }
        // 验证持仓数据
        data.holdings.forEach((holding, index) => {
            if (!holding.cusip) {
                errors.push(`Holding ${index + 1}: Missing CUSIP`);
            }
            if (!holding.companyName) {
                errors.push(`Holding ${index + 1}: Missing company name`);
            }
            if (holding.marketValue <= 0) {
                errors.push(`Holding ${index + 1}: Invalid market value`);
            }
            if (holding.percentage < 0 || holding.percentage > 100) {
                errors.push(`Holding ${index + 1}: Invalid percentage`);
            }
        });
        return {
            isValid: errors.length === 0,
            errors,
        };
    }
}
//# sourceMappingURL=SEC13FParser.js.map