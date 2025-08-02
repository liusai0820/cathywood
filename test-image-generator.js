// Simple integration test for ImageGenerator
import { ImageGenerator } from './src/services/ImageGenerator.js';

const testData = {
  managerName: "Cathie Wood",
  managerPhoto: "assets/cathie.png",
  mainTitle: "木頭姐十大持倉股大公開！",
  subTitle: "最勁年內已升逾597%",
  brandLogo: "assets/brand-logo.png",
  dataSource: "數據來源：持倉佔比數據2025年07月21日，年內升幅數據2025年01月01日-07月21日",
  disclaimer: "數據來源：富途牛牛、ARK官網。本圖表僅供參考，不構成投資建議。市場有風險，投資需謹慎。大額資金請分散投資。過往業績不代表未來表現，投資者應謹慎考慮。",
  sectorColors: [
    "#3b82f6", "#f97316", "#06b6d4", "#8b5cf6", "#10b981",
    "#ec4899", "#eab308", "#ef4444", "#6366f1", "#14b8a6"
  ],
  holdings: [
    {
      logo: "assets/logos/tsla.svg",
      ticker: "TSLA",
      name: "特斯拉",
      companyName: "Tesla Inc",
      category: "電動車",
      categoryColor: "#3b82f6",
      percentage: "9.71%",
      ytdChange: -18.66
    },
    {
      logo: "assets/logos/roku.svg",
      ticker: "ROKU",
      name: "Roku",
      companyName: "Roku Inc",
      category: "串流媒體",
      categoryColor: "#f97316",
      percentage: "8.45%",
      ytdChange: 125.34
    }
  ]
};

async function testImageGeneration() {
  try {
    console.log('Testing ImageGenerator...');
    
    // Test browser setup
    console.log('Setting up browser...');
    const browser = await ImageGenerator.setupBrowser();
    console.log('Browser setup successful');
    
    // Test image generation
    console.log('Generating image...');
    const outputPath = await ImageGenerator.generateImage(testData, {
      outputDir: 'test-output',
      imageFormat: 'png',
      quality: 90,
      timeout: 15000,
      retryCount: 2
    });
    
    console.log(`Image generated successfully: ${outputPath}`);
    
    // Clean up
    await ImageGenerator.closeBrowser();
    console.log('Browser closed');
    
    console.log('✅ ImageGenerator test completed successfully!');
    
  } catch (error) {
    console.error('❌ ImageGenerator test failed:', error);
    process.exit(1);
  }
}

testImageGeneration();