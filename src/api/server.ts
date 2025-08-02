// Simple API server for handling image generation requests
import { ImageGenerator } from '@/services/ImageGenerator';
import { DataProcessor } from '@/services/DataProcessor';
// import { AssetManager } from '@/services/AssetManager';
import type { ReportData } from '@/types';

export interface GenerateRequest {
  data: ReportData;
  options?: {
    format?: 'png' | 'jpg';
    quality?: number;
    filename?: string;
  };
}

export interface GenerateResponse {
  success: boolean;
  filename?: string;
  error?: string;
  downloadUrl?: string;
}

// Mock API handler for demonstration
export async function handleGenerateRequest(request: GenerateRequest): Promise<GenerateResponse> {
  try {
    console.log('Processing generation request...');
    
    // Validate data
    const isValid = DataProcessor.validateData(request.data);
    if (!isValid) {
      return {
        success: false,
        error: '数据格式验证失败'
      };
    }

    // Check assets (skip in web demo mode)
    // const assetsValid = await AssetManager.validateAssets(request.data);
    // if (!assetsValid) {
    //   return {
    //     success: false,
    //     error: '资源文件验证失败，请检查图片路径'
    //   };
    // }

    // Generate image
    const filename = await ImageGenerator.generateImage(request.data);
    
    return {
      success: true,
      filename,
      downloadUrl: `/output/${filename}`
    };
  } catch (error) {
    console.error('Image generation error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : '生成失败'
    };
  }
}

// Mock generation history
export function getGenerationHistory(): string[] {
  return [
    'report_2025-01-31.png',
    'report_2025-01-30.png',
    'report_2025-01-29.png'
  ];
}

// Mock delete function
export function deleteGeneration(filename: string): boolean {
  console.log(`Mock deleting file: ${filename}`);
  return true;
}