import html2canvas from 'html2canvas';
import type { ReportData } from '@/types';

export class BrowserImageGenerator {
  /**
   * Generate image from React component element
   */
  static async generateImageFromElement(element: HTMLElement): Promise<string> {
    try {
      const canvas = await html2canvas(element, {
        width: 1080,
        height: 1350,
        useCORS: true,
        allowTaint: true
      });

      return new Promise((resolve) => {
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            resolve(url);
          } else {
            throw new Error('Failed to generate image blob');
          }
        }, 'image/png', 1.0);
      });
    } catch (error) {
      console.error('Error generating image from element:', error);
      throw error;
    }
  }

  /**
   * Download image from data URL
   */
  static downloadImage(dataUrl: string, filename: string): void {
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up the blob URL
    URL.revokeObjectURL(dataUrl);
  }

  /**
   * Generate image using Canvas API to match original layout
   */
  static async generateImage(data: ReportData): Promise<string> {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      throw new Error('Canvas context not available');
    }

    // Clear canvas with white background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Set up fonts and styles
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    // Draw background
    await this.drawBackground(ctx, canvas);

    // Draw header (matching original layout)
    await this.drawHeader(ctx, data);

    // Draw manager profile (left side)
    await this.drawManagerProfile(ctx, data);

    // Draw holdings list (right side)
    await this.drawHoldings(ctx, data);

    // Draw footer
    await this.drawFooter(ctx, data);

    // Convert to blob and create download URL
    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          resolve(url);
        } else {
          throw new Error('Failed to generate image blob');
        }
      }, 'image/png', 1.0);
    });
  }

  private static async drawBackground(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement): Promise<void> {
    // White background (matching original)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  private static async drawHeader(ctx: CanvasRenderingContext2D, data: ReportData): Promise<void> {
    const padding = 36;
    
    // Main title - matching original style
    ctx.fillStyle = '#1f2937'; // text-gray-800
    ctx.font = 'bold 42px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(data.mainTitle, padding, 60);

    // Subtitle
    ctx.fillStyle = '#6b7280'; // text-gray-500
    ctx.font = '28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(data.subTitle, padding, 110);
  }

  private static async drawManagerProfile(ctx: CanvasRenderingContext2D, data: ReportData): Promise<void> {
    // 新布局：扇形图在左侧，类似参考图片
    const leftX = 36; // padding
    const topY = 180; // after header
    const fanWidth = 400;
    const fanHeight = 600;
    const centerX = leftX + fanWidth * 0.5;
    const centerY = topY + fanHeight * 0.6; // 稍微偏下
    const maxRadius = Math.min(fanWidth, fanHeight) * 0.45;
    const minRadius = maxRadius * 0.3;
    const photoRadius = minRadius * 0.8;

    // 计算每个行业的占比
    const sectorData = this.calculateSectorData(data.holdings);
    
    // 绘制扇形背景（多层效果）
    let currentAngle = -120; // 从左上开始
    const totalAngle = 240; // 总角度范围
    
    sectorData.forEach((sector) => {
      const sectorAngle = (sector.percentage / 100) * totalAngle;
      const startAngle = currentAngle;
      const endAngle = currentAngle + sectorAngle;
      
      // 创建多层效果
      for (let layer = 0; layer < 3; layer++) {
        const layerRadius = maxRadius - (layer * 30);
        const layerInnerRadius = minRadius + (layer * 15);
        
        if (layerRadius > layerInnerRadius) {
          const startRad = (startAngle * Math.PI) / 180;
          const endRad = (endAngle * Math.PI) / 180;
          
          // 绘制扇形
          ctx.beginPath();
          ctx.moveTo(centerX + Math.cos(startRad) * layerInnerRadius, centerY + Math.sin(startRad) * layerInnerRadius);
          ctx.lineTo(centerX + Math.cos(startRad) * layerRadius, centerY + Math.sin(startRad) * layerRadius);
          ctx.arc(centerX, centerY, layerRadius, startRad, endRad);
          ctx.lineTo(centerX + Math.cos(endRad) * layerInnerRadius, centerY + Math.sin(endRad) * layerInnerRadius);
          ctx.arc(centerX, centerY, layerInnerRadius, endRad, startRad, true);
          ctx.closePath();
          
          // 设置颜色和透明度
          const alpha = 0.8 - (layer * 0.2);
          ctx.fillStyle = this.hexToRgba(sector.color, alpha);
          ctx.fill();
          
          // 绘制边框
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      
      currentAngle = endAngle;
    });

    // 绘制中心的白色圆圈
    ctx.beginPath();
    ctx.arc(centerX, centerY, photoRadius + 8, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4;
    ctx.fill();
    
    // 重置阴影
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    // 绘制照片背景圆圈
    ctx.beginPath();
    ctx.arc(centerX, centerY, photoRadius, 0, 2 * Math.PI);
    ctx.fillStyle = '#f3f4f6';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.fill();
    ctx.stroke();

    // 绘制经理姓名
    const nameY = topY + fanHeight * 0.85;
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 20px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(data.managerName, centerX, nameY);
    
    // 绘制职位
    ctx.fillStyle = '#6b7280';
    ctx.font = '14px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('Portfolio Manager', centerX, nameY + 20);

    // 添加装饰性元素
    this.drawDecorativeElements(ctx, leftX, topY, fanWidth, fanHeight);
  }

  // 辅助方法：将hex颜色转换为rgba
  private static hexToRgba(hex: string, alpha: number): string {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  // 绘制装饰性元素
  private static drawDecorativeElements(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number): void {
    // 小圆点装饰
    ctx.fillStyle = 'rgba(59, 130, 246, 0.6)';
    ctx.beginPath();
    ctx.arc(x + 20, y + 20, 2, 0, 2 * Math.PI);
    ctx.fill();

    ctx.fillStyle = 'rgba(249, 115, 22, 0.4)';
    ctx.beginPath();
    ctx.arc(x + width - 30, y + 40, 1, 0, 2 * Math.PI);
    ctx.fill();

    ctx.fillStyle = 'rgba(16, 185, 129, 0.5)';
    ctx.beginPath();
    ctx.arc(x + 40, y + height - 100, 1.5, 0, 2 * Math.PI);
    ctx.fill();
  }

  // 计算行业数据的辅助方法
  private static calculateSectorData(holdings: any[]): Array<{ category: string; color: string; percentage: number }> {
    const sectorMap = new Map<string, { color: string; percentage: number }>();
    
    holdings.forEach(holding => {
      const percentage = parseFloat(holding.percentage.replace('%', ''));
      const category = holding.category;
      const color = holding.categoryColor;
      
      if (sectorMap.has(category)) {
        sectorMap.get(category)!.percentage += percentage;
      } else {
        sectorMap.set(category, { color, percentage });
      }
    });
    
    return Array.from(sectorMap.entries())
      .map(([category, data]) => ({ category, ...data }))
      .sort((a, b) => b.percentage - a.percentage);
  }

  private static async drawHoldings(ctx: CanvasRenderingContext2D, data: ReportData): Promise<void> {
    // 新布局：持仓列表占据整个宽度，在顶部
    const leftX = 36; // left padding
    const topY = 180; // after header + margin
    const listWidth = 1080 - leftX - 36; // full width minus padding
    const itemHeight = 56; // 稍微减小高度以适应更多持仓
    const maxVisibleItems = Math.min(data.holdings.length, 12); // 最多显示12个

    // Draw background container with rounded corners
    const containerHeight = maxVisibleItems * itemHeight;
    ctx.fillStyle = 'rgba(249, 250, 251, 0.5)';
    this.drawRoundedRect(ctx, leftX, topY, listWidth, containerHeight, 16);
    ctx.fill();
    
    // Draw border
    ctx.strokeStyle = 'rgba(229, 231, 235, 0.6)';
    ctx.lineWidth = 1;
    this.drawRoundedRect(ctx, leftX, topY, listWidth, containerHeight, 16);
    ctx.stroke();

    // Draw each holding item
    data.holdings.slice(0, maxVisibleItems).forEach((holding, index) => {
      const itemY = topY + index * itemHeight;
      const itemPadding = 20;

      // Draw separator line (except for first item)
      if (index > 0) {
        ctx.strokeStyle = 'rgba(229, 231, 235, 0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(leftX + 16, itemY);
        ctx.lineTo(leftX + listWidth - 16, itemY);
        ctx.stroke();
      }

      // Left section: Rank + Logo + Stock Info
      let currentX = leftX + itemPadding;

      // Draw rank number in circle
      const rankSize = 20; // 稍微小一点
      ctx.fillStyle = 'rgba(107, 114, 128, 0.1)';
      ctx.beginPath();
      ctx.arc(currentX + rankSize/2, itemY + itemHeight/2, rankSize/2, 0, 2 * Math.PI);
      ctx.fill();
      
      ctx.fillStyle = '#6b7280';
      ctx.font = '600 11px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${index + 1}`, currentX + rankSize/2, itemY + itemHeight/2 + 3);
      
      currentX += rankSize + 12;

      // Draw logo placeholder
      const logoSize = 40; // 稍微小一点
      ctx.fillStyle = '#f9fafb';
      this.drawRoundedRect(ctx, currentX, itemY + (itemHeight - logoSize)/2, logoSize, logoSize, 10);
      ctx.fill();
      
      // Draw ticker in logo
      ctx.fillStyle = '#6b7280';
      ctx.font = '700 10px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(holding.ticker, currentX + logoSize/2, itemY + itemHeight/2 + 3);
      
      currentX += logoSize + 12;

      // Draw stock information
      const stockInfoY = itemY + 12;

      // Ticker and category tag on same line
      ctx.fillStyle = '#1f2937';
      ctx.font = 'bold 16px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(holding.ticker, currentX, stockInfoY + 16);
      
      // Category tag
      const tickerWidth = ctx.measureText(holding.ticker).width;
      const tagX = currentX + tickerWidth + 10;
      const tagY = stockInfoY + 6;
      const tagWidth = 70;
      const tagHeight = 18;
      
      ctx.fillStyle = holding.categoryColor || '#3b82f6';
      this.drawRoundedRect(ctx, tagX, tagY, tagWidth, tagHeight, 12);
      ctx.fill();
      
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 10px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(holding.category, tagX + tagWidth/2, tagY + 12);

      // Company names on second line
      ctx.fillStyle = '#6b7280';
      ctx.font = '12px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${holding.name} • ${holding.companyName}`, currentX, stockInfoY + 34);

      // Right section: Percentage and Change
      const rightSectionX = leftX + listWidth - itemPadding;
      
      // Draw percentage
      ctx.fillStyle = '#1f2937';
      ctx.font = 'bold 16px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(holding.percentage, rightSectionX, stockInfoY + 16);

      // Draw YTD change
      const changeColor = holding.ytdChange >= 0 ? '#059669' : '#dc2626';
      const changeSymbol = holding.ytdChange >= 0 ? '+' : '-';
      const changeValue = Math.abs(holding.ytdChange);
      
      ctx.fillStyle = changeColor;
      ctx.font = '600 12px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      
      const changeText = `${changeSymbol}${changeValue.toFixed(2)}%`;
      ctx.fillText(changeText, rightSectionX, stockInfoY + 34);
    });
  }

  private static async drawFooter(ctx: CanvasRenderingContext2D, data: ReportData): Promise<void> {
    const footerY = 1200;
    const padding = 36;

    // Draw data source
    ctx.fillStyle = '#6b7280';
    ctx.font = '14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(data.dataSource, padding, footerY);

    // Draw disclaimer
    ctx.font = '12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const disclaimerLines = this.wrapText(ctx, data.disclaimer, 1000);
    disclaimerLines.forEach((line, index) => {
      ctx.fillText(line, padding, footerY + 25 + index * 16);
    });
  }

  // Helper method to draw rounded rectangles
  private static drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  private static wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine + (currentLine ? ' ' : '') + word;
      const metrics = ctx.measureText(testLine);
      
      if (metrics.width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    
    if (currentLine) {
      lines.push(currentLine);
    }
    
    return lines;
  }
}