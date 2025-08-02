import React from 'react'

interface ManagerProfileProps {
  name: string;
  photoUrl: string;
  sectorColors: string[];
}

export const ManagerProfile: React.FC<ManagerProfileProps> = ({
  name,
  photoUrl,
  sectorColors
}) => {
  // Generate sector background with multiple colors in a fan/sector pattern
  const generateSectorBackground = (colors: string[]) => {
    if (colors.length === 0) return 'transparent'
    
    if (colors.length === 1) {
      return colors[0]
    }
    
    // Create conic gradient with equal sectors for each color
    // Start from top (0deg) and rotate clockwise with smooth transitions
    const anglePerSector = 360 / colors.length
    const gradientStops = colors.map((color, index) => {
      const startAngle = index * anglePerSector
      const endAngle = (index + 1) * anglePerSector
      return `${color} ${startAngle}deg ${endAngle}deg`
    }).join(', ')
    
    return `conic-gradient(from 0deg, ${gradientStops})`
  }

  const sectorBackground = generateSectorBackground(sectorColors)

  return (
    <div className="manager-profile">
      {/* Sector Background Container */}
      <div className="manager-photo-container">
        {/* Multi-colored sector background */}
        <div 
          className="sector-background"
          style={{ 
            background: sectorBackground,
            transform: 'rotate(-90deg)', // Start from top instead of right
            filter: 'saturate(1.1) brightness(1.05)', // Enhance colors slightly
            boxShadow: '0 0 0 2px rgba(255, 255, 255, 0.8), 0 4px 12px rgba(0, 0, 0, 0.15)'
          }}
        />
        
        {/* Photo container with white border */}
        <div className="manager-photo-border">
          <img 
            src={photoUrl} 
            alt={name}
            className="manager-photo"
            onError={(e) => {
              // Fallback to placeholder if photo fails to load
              (e.target as HTMLImageElement).src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgdmlld0JveD0iMCAwIDEyOCAxMjgiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxMjgiIGhlaWdodD0iMTI4IiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik02NCA5NkM3Ny4yNTQ4IDk2IDg4IDg1LjI1NDggODggNzJDODggNTguNzQ1MiA3Ny4yNTQ4IDQ4IDY0IDQ4QzUwLjc0NTIgNDggNDAgNTguNzQ1MiA0MCA3MkM0MCA4NS4yNTQ4IDUwLjc0NTIgOTYgNjQgOTZaIiBmaWxsPSIjOUI5QjlCIi8+Cjwvc3ZnPgo='
            }}
          />
        </div>
      </div>

      {/* Manager Name */}
      <h3 className="manager-name">
        {name}
      </h3>
    </div>
  )
}