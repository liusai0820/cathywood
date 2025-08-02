import type { ReportData } from '@/types';
export declare class BrowserImageGenerator {
    /**
     * Generate image from React component element
     */
    static generateImageFromElement(element: HTMLElement): Promise<string>;
    /**
     * Download image from data URL
     */
    static downloadImage(dataUrl: string, filename: string): void;
    /**
     * Generate image using Canvas API to match original layout
     */
    static generateImage(data: ReportData): Promise<string>;
    private static drawBackground;
    private static drawHeader;
    private static drawManagerProfile;
    private static calculateSectorData;
    private static drawHoldings;
    private static drawFooter;
    private static drawRoundedRect;
    private static wrapText;
}
//# sourceMappingURL=BrowserImageGenerator.d.ts.map