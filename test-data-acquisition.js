#!/usr/bin/env node

/**
 * Test script for Data Acquisition System
 */

import { DataAcquisitionController } from './lib/services/data-acquisition/DataAcquisitionController.js';
import { getDataAcquisitionConfig } from './lib/services/data-acquisition/config.js';

async function testDataAcquisition() {
  console.log('🚀 Testing Data Acquisition System...\n');

  try {
    // 创建控制器实例
    const controller = new DataAcquisitionController();
    
    // 测试系统状态
    console.log('📊 Checking system status...');
    const status = await controller.getSystemStatus();
    console.log('System Status:', JSON.stringify(status, null, 2));
    
    if (!status.isHealthy) {
      console.log('⚠️  System is not healthy, some services may not work properly');
    }

    // 测试ARK Investment Management (Cathie Wood)
    const arkCik = '0001649339';
    console.log(`\n📈 Testing with ARK Investment Management (CIK: ${arkCik})...`);
    
    try {
      const report = await controller.generateReport(arkCik, {
        topHoldings: 5,
        forceRefresh: true,
        includeManagerPhoto: true,
      });

      console.log('\n✅ Report generated successfully!');
      console.log('📋 Report Summary:');
      console.log(`- Fund: ${report.managerName}`);
      console.log(`- Report Date: ${report.reportDate}`);
      console.log(`- Total AUM: $${(report.totalAUM / 1000000).toFixed(0)}M`);
      console.log(`- Holdings Count: ${report.holdings.length}`);
      
      console.log('\n🏆 Top Holdings:');
      report.holdings.forEach((holding, index) => {
        console.log(`${index + 1}. ${holding.ticker} (${holding.name}) - ${holding.percentage} (YTD: ${holding.ytdChange.toFixed(2)}%)`);
      });

      // 测试缓存
      console.log('\n💾 Testing cache...');
      const cachedData = await controller.getCachedData(arkCik);
      if (cachedData) {
        console.log('✅ Cache is working - data retrieved from cache');
      } else {
        console.log('❌ Cache miss - this might be expected on first run');
      }

    } catch (error) {
      console.error('❌ Failed to generate report:', error.message);
      if (error.details) {
        console.error('Details:', error.details);
      }
    }

  } catch (error) {
    console.error('💥 System initialization failed:', error.message);
    process.exit(1);
  }
}

// 运行测试
testDataAcquisition()
  .then(() => {
    console.log('\n🎉 Test completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Test failed:', error);
    process.exit(1);
  });