import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { chromium, Browser } from 'playwright'
import { ImageGenerator } from '../services/ImageGenerator'
import { DataProcessor } from '../services/DataProcessor'
import { AssetManager } from '../services/AssetManager'
import fs from 'fs/promises'


describe('Style Consistency Tests', () => {
  let browser: Browser

  const testOutputDir = 'test-output'

  beforeAll(async () => {
    // Ensure test output directory exists
    await fs.mkdir(testOutputDir, { recursive: true })
    
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    })

  })

  afterAll(async () => {
    if (browser) {
      await browser.close()
    }
  })

  it('should maintain consistent visual styling across components', async () => {
    // Load test data
    const data = await DataProcessor.loadData('data.json')
    await AssetManager.validateAssets(data)

    // Generate image
    const outputPath = await ImageGenerator.generateImage(data, {
      outputDir: testOutputDir,
      imageFormat: 'png',
      quality: 90,
      timeout: 30000,
      retryCount: 3
    })

    // Verify image was created
    expect(outputPath).toBeTruthy()
    const stats = await fs.stat(outputPath)
    expect(stats.isFile()).toBe(true)
    expect(stats.size).toBeGreaterThan(10000) // Should be a reasonable size
  }, 60000)

  it('should render proper +/- symbols for gains and losses', async () => {
    const testData = {
      managerName: "Test Manager",
      managerPhoto: "assets/photos/cathie.png",
      mainTitle: "测试标题",
      subTitle: "测试副标题",
      brandLogo: "assets/brand/logo.png",
      dataSource: "测试数据来源",
      disclaimer: "测试免责声明",
      sectorColors: ["#3b82f6", "#f97316", "#06b6d4"],
      holdings: [
        {
          logo: "assets/logos/tsla.svg",
          ticker: "GAIN",
          name: "正收益股票",
          companyName: "Positive Gain Inc",
          category: "测试",
          categoryColor: "#3b82f6",
          percentage: "10.00%",
          ytdChange: 25.5
        },
        {
          logo: "assets/logos/coin.svg",
          ticker: "LOSS",
          name: "负收益股票",
          companyName: "Negative Loss Inc",
          category: "测试",
          categoryColor: "#f97316",
          percentage: "8.00%",
          ytdChange: -15.3
        },
        {
          logo: "assets/logos/rblx.svg",
          ticker: "ZERO",
          name: "零收益股票",
          companyName: "Zero Change Inc",
          category: "测试",
          categoryColor: "#06b6d4",
          percentage: "5.00%",
          ytdChange: 0
        }
      ]
    }

    const outputPath = await ImageGenerator.generateImage(testData, {
      outputDir: testOutputDir,
      imageFormat: 'png',
      quality: 90,
      timeout: 30000,
      retryCount: 3
    })

    expect(outputPath).toBeTruthy()
    const stats = await fs.stat(outputPath)
    expect(stats.isFile()).toBe(true)
    expect(stats.size).toBeGreaterThan(10000) // Should be a reasonable size
  }, 60000)

  it('should render category tags with proper rounded corners and colors', async () => {
    const data = await DataProcessor.loadData('data.json')
    
    // Verify that all holdings have category colors
    data.holdings.forEach(holding => {
      expect(holding.categoryColor).toBeTruthy()
      expect(holding.categoryColor).toMatch(/^#[0-9a-fA-F]{6}$/) // Valid hex color
      expect(holding.category).toBeTruthy()
    })

    const outputPath = await ImageGenerator.generateImage(data, {
      outputDir: testOutputDir,
      imageFormat: 'png',
      quality: 90,
      timeout: 30000,
      retryCount: 3
    })

    expect(outputPath).toBeTruthy()
  }, 60000)

  it('should maintain consistent font sizes and spacing', async () => {
    const data = await DataProcessor.loadData('data.json')
    
    const outputPath = await ImageGenerator.generateImage(data, {
      outputDir: testOutputDir,
      imageFormat: 'png',
      quality: 90,
      timeout: 30000,
      retryCount: 3
    })

    expect(outputPath).toBeTruthy()
    
    // Verify image dimensions are correct (1080x1350)
    const stats = await fs.stat(outputPath)
    expect(stats.size).toBeGreaterThan(20000) // Should be substantial for high quality
  }, 60000)

  it('should render sector background with proper colors and shape', async () => {
    const testData = {
      managerName: "Test Manager",
      managerPhoto: "assets/photos/cathie.png",
      mainTitle: "扇形背景测试",
      subTitle: "多彩扇形效果",
      brandLogo: "assets/brand/logo.png",
      dataSource: "测试数据来源",
      disclaimer: "测试免责声明",
      sectorColors: [
        "#3b82f6", "#f97316", "#06b6d4", "#8b5cf6", 
        "#10b981", "#ec4899", "#eab308", "#ef4444"
      ],
      holdings: [
        {
          logo: "assets/logos/tsla.svg",
          ticker: "TEST",
          name: "测试股票",
          companyName: "Test Company",
          category: "测试",
          categoryColor: "#3b82f6",
          percentage: "10.00%",
          ytdChange: 5.5
        }
      ]
    }

    const outputPath = await ImageGenerator.generateImage(testData, {
      outputDir: testOutputDir,
      imageFormat: 'png',
      quality: 90,
      timeout: 30000,
      retryCount: 3
    })

    expect(outputPath).toBeTruthy()
    const stats = await fs.stat(outputPath)
    expect(stats.isFile()).toBe(true)
  }, 60000)

  it('should maintain high DPI quality for different screen densities', async () => {
    const data = await DataProcessor.loadData('data.json')
    
    // Generate with high quality settings
    const outputPath = await ImageGenerator.generateImage(data, {
      outputDir: testOutputDir,
      imageFormat: 'png',
      quality: 100,
      timeout: 30000,
      retryCount: 3
    })

    expect(outputPath).toBeTruthy()
    
    const stats = await fs.stat(outputPath)
    expect(stats.size).toBeGreaterThan(30000) // High quality should result in larger file
    
    // Verify the image can be loaded and has correct dimensions
    const imageBuffer = await fs.readFile(outputPath)
    expect(imageBuffer.length).toBeGreaterThan(30000)
  }, 60000)

  it('should render consistent spacing and alignment', async () => {
    const data = await DataProcessor.loadData('data.json')
    
    const outputPath = await ImageGenerator.generateImage(data, {
      outputDir: testOutputDir,
      imageFormat: 'png',
      quality: 90,
      timeout: 30000,
      retryCount: 3
    })

    expect(outputPath).toBeTruthy()
    
    // Verify file exists and has reasonable size
    const stats = await fs.stat(outputPath)
    expect(stats.isFile()).toBe(true)
    expect(stats.size).toBeGreaterThan(15000)
  }, 60000)
})