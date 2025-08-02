import type { ReportData } from '@/types';
import { ImageGenerator } from '@/services/ImageGenerator';
import { DataProcessor } from '@/services/DataProcessor';
import { AssetManager } from '@/services/AssetManager';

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

export class GenerateAPI {
  static async generateImage(request: GenerateRequest): Promise<GenerateResponse> {
    try {
      // Validate data
      const isValid = DataProcessor.validateData(request.data);
      if (!isValid) {
        return {
          success: false,
          error: '数据格式验证失败'
        };
      }

      // Check assets
      const assetsValid = await AssetManager.validateAssets(request.data);
      if (!assetsValid) {
        return {
          success: false,
          error: '资源文件验证失败，请检查图片路径'
        };
      }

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

  static async getGenerationHistory(): Promise<string[]> {
    try {
      // In a real implementation, this would read from a database or file system
      // For now, return mock data
      return [
        'report_2025-01-31.png',
        'report_2025-01-30.png',
        'report_2025-01-29.png'
      ];
    } catch (error) {
      console.error('Error fetching generation history:', error);
      return [];
    }
  }

  static async deleteGeneration(filename: string): Promise<boolean> {
    try {
      // In a real implementation, this would delete the file
      console.log(`Deleting file: ${filename}`);
      return true;
    } catch (error) {
      console.error('Error deleting file:', error);
      return false;
    }
  }
}