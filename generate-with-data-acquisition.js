#!/usr/bin/env node

/**
 * Generate investment chart using data acquisition system
 */

import { join } from 'path';
import { DataAcquisitionController } from './lib/services/data-acquisition/DataAcquisitionController.js';
import { ImageGenerator } from './lib/services/ImageGenerator.js';
import { getLogger } from './lib/services/Logger.js';

// Initialize logger
const logger = getLogger({
  level: 'info',
  enableFileLogging: true,
  logFilePath: 'logs/data-acquisition.log',
  enablePerformanceLogging: true,
  maxLogFileSize: 10 * 1024 * 1024,
  maxLogFiles: 5
});

async function generateWithDataAcquisition() {
  console.log('🚀 Investment Chart Generator with Data Acquisition\n');

  try {
    // 创建数据获取控制器
    const dataController = new DataAcquisitionController();
    
    // 检查系统状态
    console.log('📊 Checking system status...');
    const status = await dataController.getSystemStatus();
    console.log(`System Health: ${status.isHealthy ? '✅ Healthy' : '⚠️  Issues detected'}`);
    console.log(`Services: SEC=${status.services.sec ? '✅' : '❌'}, Yahoo=${status.services.yahoo ? '✅' : '❌'}, Cache=${status.services.cache ? '✅' : '❌'}`);
    
    // 获取命令行参数
    const args = process.argv.slice(2);
    const fundCik = args[0] || '0001649339'; // 默认使用ARK的CIK
    const topHoldings = parseInt(args[1]) || 10;
    
    console.log(`\n📈 Generating report for CIK: ${fundCik} (Top ${topHoldings} holdings)`);
    
    // 获取数据
    logger.info(`Starting data acquisition for CIK: ${fundCik}`);
    const reportData = await dataController.generateReport(fundCik, {
      topHoldings,
      forceRefresh: false, // 允许使用缓存
      includeManagerPhoto: true,
    });
    
    console.log('\n✅ Data acquisition completed!');
    console.log(`📋 Report Summary:`);
    console.log(`- Manager: ${reportData.managerName}`);
    console.log(`- Fund: ${reportData.fundCik}`);
    console.log(`- Report Date: ${reportData.reportDate}`);
    console.log(`- Total AUM: $${(reportData.totalAUM / 1000000).toFixed(0)}M`);
    console.log(`- Holdings: ${reportData.holdings.length}`);
    
    console.log('\n🏆 Top Holdings:');
    reportData.holdings.slice(0, 5).forEach((holding, index) => {
      console.log(`${index + 1}. ${holding.ticker} (${holding.name}) - ${holding.percentage} (YTD: ${holding.ytdChange.toFixed(2)}%)`);
    });
    
    // 生成图片
    console.log('\n🎨 Generating chart image...');
    const filename = await ImageGenerator.generateImage(reportData);
    
    console.log(`\n🎉 Chart generated successfully!`);
    console.log(`📁 Output file: ${filename}`);
    console.log(`📊 Data freshness:`);
    console.log(`- SEC 13F: ${reportData.dataFreshness.sec13f}`);
    console.log(`- Stock prices: ${reportData.dataFreshness.stockPrices}`);
    console.log(`- Manager info: ${reportData.dataFreshness.managerInfo}`);
    
    logger.info(`Chart generation completed: ${filename}`);
    
  } catch (error) {
    console.error('\n💥 Generation failed:', error.message);
    logger.error('Chart generation failed', { error: error.message, stack: error.stack });
    
    if (error.details) {
      console.error('Details:', error.details);
    }
    
    // 提供故障排除建议
    console.log('\n🔧 Troubleshooting tips:');
    console.log('1. Check your internet connection');
    console.log('2. Verify the CIK number is correct');
    console.log('3. Check if SEC EDGAR is accessible');
    console.log('4. Review the logs in logs/data-acquisition.log');
    console.log('5. Try with a different CIK (e.g., 0001067983 for Berkshire Hathaway)');
    
    process.exit(1);
  }
}

// 显示使用说明
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
📊 Investment Chart Generator with Data Acquisition

Usage: node generate-with-data-acquisition.js [CIK] [TOP_HOLDINGS]

Arguments:
  CIK           Fund CIK number (default: 0001649339 - ARK Investment)
  TOP_HOLDINGS  Number of top holdings to include (default: 10)

Examples:
  node generate-with-data-acquisition.js                    # ARK with 10 holdings
  node generate-with-data-acquisition.js 0001067983         # Berkshire Hathaway with 10 holdings  
  node generate-with-data-acquisition.js 0001649339 15      # ARK with 15 holdings

Known Fund CIKs:
  0001649339 - ARK Investment Management (Cathie Wood)
  0001067983 - Berkshire Hathaway (Warren Buffett)
  0000102909 - Vanguard Group
  0001086364 - BlackRock
  0000315066 - Fidelity

Environment Variables:
  SEC_USER_AGENT     - User agent for SEC requests (required)
  YAHOO_API_KEY      - Yahoo Finance API key (optional)
  CACHE_TYPE         - Cache type: file, memory, redis (default: file)
  LOG_LEVEL          - Logging level: debug, info, warn, error (default: info)
`);
  process.exit(0);
}

// 运行生成器
generateWithDataAcquisition();