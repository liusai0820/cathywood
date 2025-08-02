#!/usr/bin/env node

/**
 * Investment Chart Generator
 * Command-line script to generate investment analysis charts
 */

import { join } from 'path';
import { DataProcessor } from './lib/services/DataProcessor.js';
import { AssetManager } from './lib/services/AssetManager.js';
import { ImageGenerator } from './lib/services/ImageGenerator.js';
import { getLogger } from './lib/services/Logger.js';
import { getRetryManager } from './lib/services/RetryManager.js';
import { getPerformanceMonitor } from './lib/services/PerformanceMonitor.js';

// Initialize logger and retry manager
const logger = getLogger({
  level: 'info',
  enableFileLogging: true,
  logFilePath: 'logs/generator.log',
  enableConsoleLogging: true,
  enablePerformanceLogging: true,
  maxLogFileSize: 10,
  maxLogFiles: 5
});

const retryManager = getRetryManager();
const performanceMonitor = getPerformanceMonitor();

// Progress tracking
let currentStep = 0;
const totalSteps = 5;

function showProgress(step, message) {
  currentStep = step;
  const percentage = Math.round((currentStep / totalSteps) * 100);
  const progressBar = '█'.repeat(Math.floor(percentage / 5)) + '░'.repeat(20 - Math.floor(percentage / 5));
  console.log(`[${progressBar}] ${percentage}% - ${message}`);
}

function showError(error, context = '') {
  console.error('\n❌ Generation Failed');
  console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  if (context) {
    console.error(`📍 Context: ${context}`);
  }
  
  console.error(`🔍 Error Type: ${error.type || 'Unknown'}`);
  console.error(`⚠️  Severity: ${error.severity || 'Unknown'}`);
  console.error(`💬 Technical Message: ${error.message}`);
  
  if (error.userFriendlyMessage) {
    console.error(`👤 User Message: ${error.userFriendlyMessage}`);
  }
  
  if (error.details) {
    console.error('📋 Details:');
    if (error.details.validationErrors) {
      error.details.validationErrors.forEach(err => {
        console.error(`   • ${err.field}: ${err.message}`);
      });
    }
    if (error.details.missingAssets && error.details.missingAssets.length > 0) {
      console.error(`   • Missing assets: ${error.details.missingAssets.join(', ')}`);
    }
    if (error.details.invalidAssets && error.details.invalidAssets.length > 0) {
      console.error(`   • Invalid assets: ${error.details.invalidAssets.join(', ')}`);
    }
  }
  
  console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.error('💡 Suggestions:');
  
  if (error.suggestions && error.suggestions.length > 0) {
    error.suggestions.forEach(suggestion => {
      console.error(`   • ${suggestion}`);
    });
  } else {
    console.error('   • Check that data.json exists and has valid format');
    console.error('   • Ensure all referenced assets exist in the assets/ folder');
    console.error('   • Verify that image files have supported extensions (.png, .jpg, .svg)');
    console.error('   • Make sure you have sufficient disk space in the output/ folder');
  }
  
  // Show retry statistics if available
  const retryStats = retryManager.getRetryStats();
  if (retryStats.totalRetries > 0) {
    console.error(`🔄 Total Retry Attempts: ${retryStats.totalRetries}`);
  }
}

function showSuccess(outputPath, duration, stats) {
  console.log('\n🎉 Generation Completed Successfully!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`📁 Output File: ${outputPath}`);
  console.log(`⏱️  Generation Time: ${duration}ms`);
  console.log(`📊 Holdings Processed: ${stats.holdingsCount}`);
  console.log(`🖼️  Assets Validated: ${stats.assetsCount}`);
  
  // Show performance metrics if available
  if (stats.performanceStats) {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📈 Performance Metrics:');
    console.log(`   💾 Average Memory: ${stats.performanceStats.averageMemoryMB}MB`);
    console.log(`   📊 Memory Trend: ${stats.performanceStats.memoryTrend}`);
    console.log(`   ⚡ Average Generation: ${stats.performanceStats.averageGenerationTime}ms`);
    
    if (stats.memoryStats) {
      console.log(`   🧠 Current Memory: ${stats.memoryStats.current.heapUsed}MB`);
      console.log(`   🗄️  Cache Status: ${stats.memoryStats.cacheStatus.htmlCached ? 'Active' : 'Empty'}`);
    }
    
    if (stats.performanceStats.recommendations.length > 0) {
      console.log('💡 Performance Recommendations:');
      stats.performanceStats.recommendations.forEach(rec => {
        console.log(`   • ${rec}`);
      });
    }
  }
  
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✨ Your investment chart is ready for use!');
}

async function main() {
  const startTime = Date.now();
  
  console.log('🚀 Investment Chart Generator');
  console.log('📊 Starting automated chart generation...\n');
  
  // Take initial performance snapshot
  performanceMonitor.takeSnapshot();
  
  logger.info('Chart generation started', 'MAIN', { 
    startTime: new Date(startTime).toISOString(),
    nodeVersion: process.version,
    platform: process.platform
  });

  try {
    // Step 1: Load and validate data
    showProgress(1, 'Loading and validating data...');
    const dataPath = join(process.cwd(), 'data.json');
    const data = await DataProcessor.loadDataWithRetry(dataPath, 3);
    
    console.log(`   ✅ Data loaded: ${data.mainTitle}`);
    console.log(`   👤 Manager: ${data.managerName}`);
    console.log(`   📈 Holdings: ${data.holdings.length} stocks`);

    // Step 2: Validate assets
    showProgress(2, 'Validating assets and resources...');
    await AssetManager.validateAssets(data);
    
    const assetStats = AssetManager.getAssetUsageStats(data);
    console.log(`   🖼️  Assets validated: ${assetStats.totalAssets} files`);
    console.log(`   📷 Manager photo: ${assetStats.managerPhotoUsed ? '✅' : '❌'}`);
    console.log(`   🏷️  Brand logo: ${assetStats.brandLogoUsed ? '✅' : '❌'}`);
    console.log(`   📊 Stock logos: ${assetStats.stockLogosCount}/${data.holdings.length}`);

    // Step 3: Initialize browser and rendering engine
    showProgress(3, 'Initializing browser and rendering engine...');
    const browserStartTime = Date.now();
    await ImageGenerator.setupBrowser();
    const browserInitTime = Date.now() - browserStartTime;
    
    performanceMonitor.takeSnapshot({ browserStartTime: browserInitTime });
    console.log(`   🌐 Browser initialized successfully (${browserInitTime}ms)`);

    // Step 4: Generate image
    showProgress(4, 'Rendering chart and generating image...');
    const imageGenStartTime = Date.now();
    const outputPath = await ImageGenerator.generateImage(data, {
      outputDir: 'output',
      imageFormat: 'png',
      quality: 90,
      timeout: 10000
    });
    const imageGenTime = Date.now() - imageGenStartTime;
    
    performanceMonitor.takeSnapshot({ generationTime: imageGenTime });
    console.log(`   📸 Image captured and saved (${imageGenTime}ms)`);

    // Step 5: Cleanup and finalize
    showProgress(5, 'Finalizing and cleaning up...');
    
    // Optimize memory before cleanup
    await ImageGenerator.optimizeMemory();
    await ImageGenerator.closeBrowser();
    
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    // Take final performance snapshot
    performanceMonitor.takeSnapshot();
    
    // Get performance statistics
    const perfStats = performanceMonitor.getStats();
    const imageGenMetrics = ImageGenerator.getPerformanceMetrics();
    const memoryStats = ImageGenerator.getMemoryStats();
    
    // Show success summary with performance data
    showSuccess(outputPath, duration, {
      holdingsCount: data.holdings.length,
      assetsCount: assetStats.totalAssets,
      performanceStats: perfStats,
      memoryStats: memoryStats
    });
    
    // Log final performance metrics
    const finalMetrics = logger.getPerformanceMetrics();
    logger.info('Chart generation completed successfully', 'MAIN', {
      outputPath,
      duration,
      performanceMetrics: finalMetrics,
      imageGeneratorMetrics: imageGenMetrics,
      performanceStats: perfStats
    });

  } catch (error) {
    // Log the error
    logger.logError(error, 'MAIN');
    // Ensure browser is closed on error
    try {
      await ImageGenerator.closeBrowser();
    } catch (cleanupError) {
      logger.warn('Error during cleanup', 'MAIN', { cleanupError });
    }

    // Determine error context based on current step
    const contexts = [
      '',
      'Data Loading and Validation',
      'Asset Validation',
      'Browser Initialization', 
      'Image Generation',
      'Cleanup'
    ];
    
    showError(error, contexts[currentStep] || 'Unknown Step');
    
    // Export error logs for debugging
    try {
      const errorLogPath = `logs/error-${Date.now()}.json`;
      await logger.exportLogs(errorLogPath);
      console.error(`\n📄 Detailed logs exported to: ${errorLogPath}`);
    } catch (exportError) {
      logger.warn('Failed to export error logs', 'MAIN', { exportError });
    }
    
    process.exit(1);
  } finally {
    // Always close logger
    await logger.close();
  }
}

// Handle process termination gracefully
process.on('SIGINT', async () => {
  console.log('\n⚠️  Process interrupted by user');
  logger.warn('Process interrupted by user', 'SIGNAL');
  try {
    await ImageGenerator.closeBrowser();
    await logger.close();
  } catch (error) {
    console.error('Error during cleanup:', error);
  }
  process.exit(130);
});

process.on('SIGTERM', async () => {
  console.log('\n⚠️  Process terminated');
  logger.warn('Process terminated', 'SIGNAL');
  try {
    await ImageGenerator.closeBrowser();
    await logger.close();
  } catch (error) {
    console.error('Error during cleanup:', error);
  }
  process.exit(143);
});

// Handle uncaught exceptions
process.on('uncaughtException', async (error) => {
  console.error('\n💥 Uncaught Exception:', error.message);
  logger.error('Uncaught exception', 'EXCEPTION', { error: error.message, stack: error.stack });
  try {
    await ImageGenerator.closeBrowser();
    await logger.exportLogs(`logs/crash-${Date.now()}.json`);
    await logger.close();
  } catch (cleanupError) {
    console.error('Error during crash cleanup:', cleanupError);
  }
  process.exit(1);
});

process.on('unhandledRejection', async (reason, promise) => {
  console.error('\n💥 Unhandled Promise Rejection:', reason);
  logger.error('Unhandled promise rejection', 'REJECTION', { reason, promise });
  try {
    await ImageGenerator.closeBrowser();
    await logger.exportLogs(`logs/rejection-${Date.now()}.json`);
    await logger.close();
  } catch (cleanupError) {
    console.error('Error during rejection cleanup:', cleanupError);
  }
  process.exit(1);
});

main();