import React, { useMemo } from 'react';
import type { Holding } from '@/types';

interface FanArcChartProps {
  holdings: Holding[];
  managerName: string;
  managerPhoto?: string;
  fundName: string;
  width?: number;
  height?: number;
}

/**
 * Renders a stylized Fan Arc Chart, the final definitive version.
 * This implementation uses a robust, 2D-constrained calculation for font size,
 * ensuring text fits both the height and the arc-width of its sector.
 */
export const SectorPieChart: React.FC<FanArcChartProps> = ({
  holdings,
  managerName,
  managerPhoto,
  fundName,
  width = 900,
  height = 900
}) => {
  const chartGeometry = useMemo(() => {
    const sortedHoldings = [...holdings]
      .sort((a, b) => parseFloat(b.percentage) - parseFloat(a.percentage))
      .map((h, index) => ({ ...h, rank: index + 1 }));

    const centerX = width / 2;
    const centerY = height / 2;
    const totalAngle = 180;
    const startAngle = -90;

    const totalRanks = sortedHoldings.length;
    const baseOuterRadius = (Math.min(width, height) / 2) * 0.95;
    const innerRadius = baseOuterRadius * 0.45;
    const radiusDecrement = (baseOuterRadius - innerRadius) / (totalRanks * 1.5);

    let currentAngle = startAngle;
    const sectors = [];

    const totalPercentage = sortedHoldings.reduce((sum, h) => sum + parseFloat(h.percentage), 0);

    for (const holding of sortedHoldings) {
      const percentage = parseFloat(holding.percentage.replace('%', ''));
      const sectorAngle = (percentage / totalPercentage) * totalAngle;
      const endAngle = currentAngle + sectorAngle;
      const outerRadius = baseOuterRadius - (holding.rank - 1) * radiusDecrement;

      const startRad = (currentAngle * Math.PI) / 180;
      const endRad = (endAngle * Math.PI) / 180;
      
      const path = `M ${centerX + Math.cos(startRad) * innerRadius},${centerY + Math.sin(startRad) * innerRadius} L ${centerX + Math.cos(startRad) * outerRadius},${centerY + Math.sin(startRad) * outerRadius} A ${outerRadius},${outerRadius} 0 ${sectorAngle > 180 ? 1 : 0} 1 ${centerX + Math.cos(endRad) * outerRadius},${centerY + Math.sin(endRad) * outerRadius} L ${centerX + Math.cos(endRad) * innerRadius},${centerY + Math.sin(endRad) * innerRadius} A ${innerRadius},${innerRadius} 0 ${sectorAngle > 180 ? 1 : 0} 0 ${centerX + Math.cos(startRad) * innerRadius},${centerY + Math.sin(startRad) * innerRadius} Z`;

      const midAngleRad = ((currentAngle + endAngle) / 2 * Math.PI) / 180;
      const midRadius = (innerRadius + outerRadius) / 2;
      const textX = centerX + Math.cos(midAngleRad) * midRadius;
      const textY = centerY + Math.sin(midAngleRad) * midRadius;

      // --- 2D-Constrained Font Size Calculation ---
      const sectorHeight = outerRadius - innerRadius;
      const sectorAngleRad = sectorAngle * Math.PI / 180;
      const arcWidth = midRadius * sectorAngleRad;
      
      // Constraint 1: Font size cannot be taller than the sector's height (with padding)
      const maxFontSizeFromHeight = sectorHeight * 0.8;
      
      // Constraint 2: Font size cannot be wider than the sector's arc length (with padding)
      // We use an approximation for text width: fontSize * characterCount * aspectRatio
      const approxCharAspectRatio = 0.6;
      const maxFontSizeFromWidth = (arcWidth / (holding.ticker.length || 1)) / approxCharAspectRatio * 0.9;

      // The final font size is the minimum of the two constraints
      const fontSize = Math.min(maxFontSizeFromHeight, maxFontSizeFromWidth) * 0.8; // Reduce font size by 20%

      sectors.push({ ...holding, path, textX, textY, fontSize });
      currentAngle = endAngle;
    }

    return { sectors, centerX, centerY, photoRadius: innerRadius };
  }, [holdings, width, height]);

  return (
    <div style={{ position: 'relative', width, height }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <filter id="sectorShadow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="1" stdDeviation="3" floodColor="#000000" floodOpacity="0.15" />
          </filter>
        </defs>
        
        <g style={{ filter: 'url(#sectorShadow)' }}>
          {[...chartGeometry.sectors].reverse().map((sector) => (
            <path
              key={sector.ticker}
              d={sector.path}
              fill={sector.brandColor}
              stroke="white"
              strokeWidth="2"
              strokeOpacity="0.7"
            />
          ))}
        </g>
        
        <g>
          {chartGeometry.sectors.map((sector) => (
            // Hide text if it's too small to be legible
            sector.fontSize > 8 && (
              <text
                key={`ticker-${sector.ticker}`}
                x={sector.textX}
                y={sector.textY}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={sector.fontSize}
                fontWeight="bold"
                fill="rgba(255, 255, 255, 0.9)"
                style={{
                  pointerEvents: 'none',
                  textShadow: '0px 1px 2px rgba(0, 0, 0, 0.2)',
                }}
              >
                {sector.ticker}
              </text>
            )
          ))}
        </g>

        <circle
          cx={chartGeometry.centerX}
          cy={chartGeometry.centerY}
          r={chartGeometry.photoRadius}
          fill="white"
          style={{ filter: 'url(#sectorShadow)' }}
        />
        <foreignObject
          x={chartGeometry.centerX - chartGeometry.photoRadius}
          y={chartGeometry.centerY - chartGeometry.photoRadius}
          width={chartGeometry.photoRadius * 2}
          height={chartGeometry.photoRadius * 2}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              overflow: 'hidden',
            }}
          >
            <img
                src={managerPhoto}
                alt="Manager"
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: '50%',
                  objectFit: 'cover',
                }}
              />
          </div>
        </foreignObject>
      </svg>
    </div>
  );
};
