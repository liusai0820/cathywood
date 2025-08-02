# 数据获取系统设计文档

## 概述

数据获取系统是一个自动化的金融数据处理管道，负责从多个数据源获取、处理和标准化投资基金的持仓数据，为投资图表生成器提供高质量的数据输入。

## 架构

### 系统架构图

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Web Interface │    │   CLI Interface │    │   Scheduler     │
└─────────┬───────┘    └─────────┬───────┘    └─────────┬───────┘
          │                      │                      │
          └──────────────────────┼──────────────────────┘
                                 │
                    ┌─────────────▼───────────────┐
                    │     Data Acquisition        │
                    │        Controller           │
                    └─────────────┬───────────────┘
                                  │
        ┌─────────────────────────┼─────────────────────────┐
        │                         │                         │
┌───────▼────────┐    ┌───────────▼──────────┐    ┌────────▼────────┐
│  SEC 13F       │    │  Yahoo Finance       │    │  Fund Manager   │
│  Data Service  │    │  Data Service        │    │  Info Service   │
└───────┬────────┘    └───────────┬──────────┘    └────────┬────────┘
        │                         │                         │
        └─────────────────────────┼─────────────────────────┘
                                  │
                    ┌─────────────▼───────────────┐
                    │     Data Integration        │
                    │        Service              │
                    └─────────────┬───────────────┘
                                  │
                    ┌─────────────▼───────────────┐
                    │      Cache Layer            │
                    │   (Redis/File System)      │
                    └─────────────┬───────────────┘
                                  │
                    ┌─────────────▼───────────────┐
                    │    Report Generator         │
                    │   (Existing System)         │
                    └─────────────────────────────┘
```

## 组件和接口

### 1. 数据获取控制器 (DataAcquisitionController)

**职责：** 协调整个数据获取流程

```typescript
interface DataAcquisitionController {
  generateReport(fundCik: string, options?: GenerationOptions): Promise<ReportData>;
  updateFundData(fundCik: string): Promise<void>;
  getCachedData(fundCik: string): Promise<CachedFundData | null>;
  clearCache(fundCik?: string): Promise<void>;
}

interface GenerationOptions {
  topHoldings?: number; // 默认 10
  forceRefresh?: boolean; // 强制刷新数据
  includeManagerPhoto?: boolean; // 包含经理照片
}
```

### 2. SEC 13F 数据服务 (SEC13FService)

**职责：** 从SEC EDGAR数据库获取13F报告数据

```typescript
interface SEC13FService {
  getLatest13F(cik: string): Promise<SEC13FData>;
  parseHoldings(filingData: string): Promise<Holding[]>;
  getFundInfo(cik: string): Promise<FundInfo>;
}

interface SEC13FData {
  filingDate: string;
  reportDate: string;
  fundName: string;
  cik: string;
  holdings: Holding[];
  totalValue: number;
}

interface Holding {
  cusip: string;
  ticker: string;
  companyName: string;
  shares: number;
  marketValue: number;
  percentage: number;
}
```

### 3. Yahoo Finance 数据服务 (YahooFinanceService)

**职责：** 获取股票价格和表现数据

```typescript
interface YahooFinanceService {
  getStockData(tickers: string[]): Promise<StockData[]>;
  getYTDPerformance(ticker: string): Promise<PerformanceData>;
  getCurrentPrice(ticker: string): Promise<number>;
}

interface StockData {
  ticker: string;
  currentPrice: number;
  ytdChange: number;
  ytdChangePercent: number;
  fiftyTwoWeekHigh: number;
  fiftyTwoWeekLow: number;
  marketCap: number;
  sector: string;
}

interface PerformanceData {
  ytdReturn: number;
  oneMonthReturn: number;
  threeMonthReturn: number;
  oneYearReturn: number;
}
```

### 4. 基金经理信息服务 (FundManagerService)

**职责：** 获取基金经理的个人信息和照片

```typescript
interface FundManagerService {
  getManagerInfo(fundName: string, cik: string): Promise<ManagerInfo>;
  getManagerPhoto(managerName: string): Promise<string | null>;
}

interface ManagerInfo {
  name: string;
  title: string;
  company: string;
  photoUrl?: string;
  bio?: string;
  aum?: number; // Assets Under Management
}
```

### 5. 数据整合服务 (DataIntegrationService)

**职责：** 将各种数据源的数据整合为标准格式

```typescript
interface DataIntegrationService {
  integrateData(
    sec13fData: SEC13FData,
    stockData: StockData[],
    managerInfo: ManagerInfo
  ): Promise<ReportData>;
  
  assignSectorColors(holdings: Holding[]): string[];
  validateData(data: ReportData): ValidationResult;
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}
```

### 6. 缓存服务 (CacheService)

**职责：** 管理数据缓存和过期策略

```typescript
interface CacheService {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttl?: number): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
  isExpired(key: string): Promise<boolean>;
}

// 缓存策略
const CACHE_TTL = {
  SEC_13F_DATA: 90 * 24 * 60 * 60 * 1000, // 90天
  STOCK_PRICES: 60 * 60 * 1000, // 1小时
  MANAGER_INFO: 30 * 24 * 60 * 60 * 1000, // 30天
  FUND_METADATA: 7 * 24 * 60 * 60 * 1000, // 7天
};
```

## 数据模型

### 扩展的 ReportData 接口

```typescript
interface EnhancedReportData extends ReportData {
  // 新增字段
  fundCik: string;
  filingDate: string;
  reportDate: string;
  totalAUM: number;
  dataFreshness: {
    sec13f: string; // 最后更新时间
    stockPrices: string;
    managerInfo: string;
  };
  
  // 增强的持仓信息
  holdings: EnhancedHolding[];
}

interface EnhancedHolding extends Holding {
  cusip: string;
  shares: number;
  marketValue: number;
  sector: string;
  marketCap: number;
  fiftyTwoWeekHigh: number;
  fiftyTwoWeekLow: number;
  // 原有字段保持不变
}
```

## 错误处理

### 错误类型定义

```typescript
enum DataAcquisitionErrorType {
  SEC_API_ERROR = 'SEC_API_ERROR',
  YAHOO_API_ERROR = 'YAHOO_API_ERROR',
  DATA_PARSING_ERROR = 'DATA_PARSING_ERROR',
  CACHE_ERROR = 'CACHE_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  RATE_LIMIT_ERROR = 'RATE_LIMIT_ERROR'
}

class DataAcquisitionError extends Error {
  constructor(
    public type: DataAcquisitionErrorType,
    message: string,
    public details?: any
  ) {
    super(message);
  }
}
```

### 重试策略

```typescript
interface RetryConfig {
  maxRetries: number;
  baseDelay: number; // 毫秒
  maxDelay: number;
  backoffFactor: number;
}

const RETRY_CONFIGS = {
  SEC_API: { maxRetries: 3, baseDelay: 1000, maxDelay: 10000, backoffFactor: 2 },
  YAHOO_API: { maxRetries: 5, baseDelay: 500, maxDelay: 5000, backoffFactor: 1.5 },
  CACHE: { maxRetries: 2, baseDelay: 100, maxDelay: 1000, backoffFactor: 2 }
};
```

## 测试策略

### 单元测试
- 每个服务类的独立测试
- Mock外部API调用
- 数据解析和验证逻辑测试

### 集成测试
- 端到端数据获取流程测试
- 真实API调用测试（限制频率）
- 缓存机制测试

### 性能测试
- 大量股票数据获取的性能测试
- 并发请求处理能力测试
- 内存使用和缓存效率测试

## 安全考虑

### API密钥管理
- 使用环境变量存储API密钥
- 实现密钥轮换机制
- 监控API使用量和异常访问

### 数据隐私
- 不存储敏感的个人信息
- 遵守SEC数据使用条款
- 实现数据匿名化选项

### 速率限制
- 实现智能的API调用频率控制
- 使用队列管理并发请求
- 监控和报告API使用情况

## 部署和运维

### 配置管理
```typescript
interface DataAcquisitionConfig {
  sec: {
    baseUrl: string;
    userAgent: string;
    requestDelay: number;
  };
  yahoo: {
    apiKey?: string;
    baseUrl: string;
    timeout: number;
  };
  cache: {
    type: 'redis' | 'file' | 'memory';
    connectionString?: string;
    defaultTTL: number;
  };
  logging: {
    level: 'debug' | 'info' | 'warn' | 'error';
    enableFileLogging: boolean;
  };
}
```

### 监控指标
- API调用成功率和响应时间
- 数据获取完成率
- 缓存命中率
- 错误发生频率和类型
- 系统资源使用情况