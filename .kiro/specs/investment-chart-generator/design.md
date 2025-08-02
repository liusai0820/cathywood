# 设计文档

## 概述

投资分析图自动化生成工具采用基于React的组件化架构，结合浏览器自动化技术实现图片生成。系统通过读取JSON配置文件，渲染React组件，并使用Playwright进行截图输出。整个架构设计注重模块化、可维护性和性能优化。

## 架构

### 系统架构图

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   data.json     │───▶│  Data Processor  │───▶│  React Renderer │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                                         │
┌─────────────────┐    ┌──────────────────┐             │
│  assets/        │───▶│  Asset Manager   │◀────────────┘
└─────────────────┘    └──────────────────┘
                                │
                                ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   output/       │◀───│ Image Generator  │◀───│   Playwright    │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

### 技术栈

- **运行环境**: Node.js v18+
- **前端框架**: React 18
- **构建工具**: Vite
- **浏览器自动化**: Playwright
- **样式方案**: CSS Modules + Tailwind CSS
- **包管理器**: npm

## 组件和接口

### 核心组件

#### 1. ReportImage 组件
```typescript
interface ReportImageProps {
  data: ReportData;
}

const ReportImage: React.FC<ReportImageProps> = ({ data }) => {
  // 主容器组件，尺寸: 1080x1350px
  // 负责整体布局和数据分发
}
```

#### 2. StockListItem 组件
```typescript
interface StockItemProps {
  logoUrl: string;
  ticker: string;
  name: string;
  companyName: string;
  category: string;
  categoryColor: string;
  percentage: string;
  ytdChange: number;
  rank: number;
}

const StockListItem: React.FC<StockItemProps> = (props) => {
  // 可复用的股票列表项组件
  // 实现条件化样式（正负数颜色区分）
}
```

#### 3. ManagerProfile 组件
```typescript
interface ManagerProfileProps {
  name: string;
  photoUrl: string;
  sectorColors: string[];
}

const ManagerProfile: React.FC<ManagerProfileProps> = ({ name, photoUrl, sectorColors }) => {
  // 投资经理信息展示组件
  // 包含照片和多彩扇形背景
  // 扇形颜色对应不同行业分类
}
```

#### 4. BrandFooter 组件
```typescript
interface BrandFooterProps {
  brandLogo: string;
  dataSource: string;
  disclaimer: string;
}

const BrandFooter: React.FC<BrandFooterProps> = ({ brandLogo, dataSource, disclaimer }) => {
  // 品牌标识和数据来源展示组件
  // 包含logo、数据来源说明和免责声明
}
```

### 数据接口

#### ReportData 接口
```typescript
interface ReportData {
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

interface StockHolding {
  logo: string;
  ticker: string;
  name: string;
  companyName: string;
  category: string;
  categoryColor: string;
  percentage: string;
  ytdChange: number;
}
```

### 服务层接口

#### DataProcessor 服务
```typescript
class DataProcessor {
  static async loadData(filePath: string): Promise<ReportData>;
  static validateData(data: any): boolean;
  static sanitizeData(data: ReportData): ReportData;
}
```

#### AssetManager 服务
```typescript
class AssetManager {
  static async validateAssets(data: ReportData): Promise<boolean>;
  static resolveAssetPath(relativePath: string): string;
  static async checkAssetExists(path: string): Promise<boolean>;
}
```

#### ImageGenerator 服务
```typescript
class ImageGenerator {
  static async generateImage(data: ReportData): Promise<string>;
  static async setupBrowser(): Promise<Browser>;
  static async captureScreenshot(page: Page): Promise<Buffer>;
}
```

## 数据模型

### 文件结构
```
project-root/
├── src/
│   ├── components/
│   │   ├── ReportImage.tsx
│   │   ├── StockListItem.tsx
│   │   └── ManagerProfile.tsx
│   ├── services/
│   │   ├── DataProcessor.ts
│   │   ├── AssetManager.ts
│   │   └── ImageGenerator.ts
│   ├── types/
│   │   └── index.ts
│   ├── styles/
│   │   └── components.module.css
│   └── main.tsx
├── assets/
│   ├── logos/
│   └── photos/
├── output/
├── data.json
├── generate.js
└── package.json
```

### 数据流

1. **输入阶段**: 系统读取`data.json`文件和`assets/`文件夹
2. **验证阶段**: 验证数据格式和资源文件存在性
3. **渲染阶段**: React组件接收数据并渲染UI
4. **截图阶段**: Playwright启动浏览器并截图
5. **输出阶段**: 保存图片到`output/`文件夹

## 错误处理

### 错误类型定义
```typescript
enum ErrorType {
  DATA_NOT_FOUND = 'DATA_NOT_FOUND',
  INVALID_DATA_FORMAT = 'INVALID_DATA_FORMAT',
  ASSET_NOT_FOUND = 'ASSET_NOT_FOUND',
  RENDER_ERROR = 'RENDER_ERROR',
  SCREENSHOT_ERROR = 'SCREENSHOT_ERROR'
}

class GeneratorError extends Error {
  constructor(
    public type: ErrorType,
    message: string,
    public details?: any
  ) {
    super(message);
  }
}
```

### 错误处理策略

1. **数据验证错误**: 提供详细的字段级错误信息
2. **资源缺失错误**: 列出所有缺失的资源文件路径
3. **渲染错误**: 捕获React组件渲染异常并提供调试信息
4. **浏览器错误**: 处理Playwright相关的浏览器启动和截图错误

### 错误恢复机制

- 自动重试机制（最多3次）
- 优雅降级（使用默认资源）
- 详细的错误日志记录

## 测试策略

### 单元测试
- **组件测试**: 使用React Testing Library测试各个组件的渲染和交互
- **服务测试**: 测试数据处理、资源管理和图片生成服务
- **工具函数测试**: 测试数据验证、路径解析等工具函数

### 集成测试
- **端到端测试**: 测试完整的数据输入到图片输出流程
- **浏览器测试**: 测试Playwright的截图功能和浏览器兼容性
- **文件系统测试**: 测试文件读写和路径处理

### 测试数据
```typescript
const mockData: ReportData = {
  managerName: "Test Manager",
  managerPhoto: "assets/test-manager.png",
  mainTitle: "测试标题",
  subTitle: "测试副标题",
  holdings: [
    {
      logo: "assets/logos/test.svg",
      ticker: "TEST",
      name: "测试公司",
      category: "测试行业",
      percentage: "10.00%",
      ytdChange: 5.5
    }
  ]
};
```

### 性能测试
- **生成时间测试**: 确保单张图片生成时间在10秒以内
- **内存使用测试**: 监控浏览器和Node.js进程的内存使用
- **并发测试**: 测试多个生成任务的并发处理能力

## 性能优化

### 浏览器优化
- 使用无头模式减少资源消耗
- 复用浏览器实例避免重复启动
- 优化页面加载和渲染时间

### 资源优化
- 图片资源预加载和缓存
- CSS样式优化和压缩
- 字体文件本地化

### 代码优化
- React组件懒加载
- 数据处理异步化
- 错误边界优化

## 部署和配置

### 环境要求
- Node.js 18.0.0+
- npm 8.0.0+
- 系统支持: macOS, Windows, Linux

### 安装步骤
```bash
npm install
npm run build
npm run generate
```

### 配置选项
```typescript
interface GeneratorConfig {
  outputDir: string;
  imageFormat: 'png' | 'jpg';
  quality: number;
  timeout: number;
  retryCount: number;
}
```