import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { ManagerProfile } from '../ManagerProfile'

const mockProps = {
  name: 'Cathie Wood',
  photoUrl: 'assets/photos/cathie.png',
  sectorColors: ['#3b82f6', '#f97316', '#06b6d4', '#8b5cf6', '#10b981']
}

describe('ManagerProfile', () => {
  it('renders manager name correctly', () => {
    render(<ManagerProfile {...mockProps} />)
    
    expect(screen.getByText('Cathie Wood')).toBeInTheDocument()
    expect(screen.getByText('Cathie Wood')).toHaveClass('text-xl', 'font-bold', 'text-gray-900')
  })

  it('displays photo with correct alt text', () => {
    render(<ManagerProfile {...mockProps} />)
    
    const photo = screen.getByAltText('Cathie Wood')
    expect(photo).toBeInTheDocument()
    expect(photo).toHaveAttribute('src', 'assets/photos/cathie.png')
  })

  it('handles photo loading error gracefully', () => {
    render(<ManagerProfile {...mockProps} />)
    
    const photo = screen.getByAltText('Cathie Wood')
    
    // Simulate image load error
    fireEvent.error(photo)
    
    // Should still have the alt text
    expect(screen.getByAltText('Cathie Wood')).toBeInTheDocument()
  })

  it('generates sector background with multiple colors', () => {
    render(<ManagerProfile {...mockProps} />)
    
    const sectorBackground = document.querySelector('.absolute.inset-0.rounded-full')
    expect(sectorBackground).toBeInTheDocument()
    
    // Should have a conic gradient background
    const style = window.getComputedStyle(sectorBackground!)
    expect(style.background).toContain('conic-gradient')
  })

  it('handles single color correctly', () => {
    const singleColorProps = { ...mockProps, sectorColors: ['#3b82f6'] }
    render(<ManagerProfile {...singleColorProps} />)
    
    const sectorBackground = document.querySelector('.absolute.inset-0.rounded-full')
    expect(sectorBackground).toBeInTheDocument()
  })

  it('handles empty colors array', () => {
    const emptyColorsProps = { ...mockProps, sectorColors: [] }
    render(<ManagerProfile {...emptyColorsProps} />)
    
    const sectorBackground = document.querySelector('.absolute.inset-0.rounded-full')
    expect(sectorBackground).toBeInTheDocument()
  })

  it('has proper layout structure', () => {
    render(<ManagerProfile {...mockProps} />)
    
    // Check main container
    const container = document.querySelector('.manager-profile')
    expect(container).toBeInTheDocument()
    expect(container).toHaveClass('text-center')
    
    // Check photo container structure
    const photoContainer = container?.querySelector('.relative.w-40.h-40')
    expect(photoContainer).toBeInTheDocument()
    
    // Check white border container
    const whiteBorder = photoContainer?.querySelector('.absolute.inset-2.rounded-full.bg-white')
    expect(whiteBorder).toBeInTheDocument()
    
    // Check photo wrapper
    const photoWrapper = whiteBorder?.querySelector('.w-full.h-full.rounded-full.overflow-hidden')
    expect(photoWrapper).toBeInTheDocument()
  })

  it('applies correct styling classes', () => {
    render(<ManagerProfile {...mockProps} />)
    
    const photo = screen.getByAltText('Cathie Wood')
    expect(photo).toHaveClass('w-full', 'h-full', 'object-cover')
    
    const name = screen.getByText('Cathie Wood')
    expect(name).toHaveClass('text-xl', 'font-bold', 'text-gray-900', 'mb-2')
  })

  it('handles different numbers of sector colors', () => {
    // Test with 3 colors
    const threeColorsProps = { ...mockProps, sectorColors: ['#ff0000', '#00ff00', '#0000ff'] }
    const { rerender } = render(<ManagerProfile {...threeColorsProps} />)
    
    let sectorBackground = document.querySelector('.absolute.inset-0.rounded-full')
    expect(sectorBackground).toBeInTheDocument()
    
    // Test with 10 colors
    const tenColorsProps = { 
      ...mockProps, 
      sectorColors: ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#800000', '#008000', '#000080', '#808080'] 
    }
    rerender(<ManagerProfile {...tenColorsProps} />)
    
    sectorBackground = document.querySelector('.absolute.inset-0.rounded-full')
    expect(sectorBackground).toBeInTheDocument()
  })

  it('handles special characters in name', () => {
    const specialNameProps = { ...mockProps, name: 'Cathie "Wood" & Associates' }
    render(<ManagerProfile {...specialNameProps} />)
    
    expect(screen.getByText('Cathie "Wood" & Associates')).toBeInTheDocument()
  })

  it('handles long names gracefully', () => {
    const longNameProps = { ...mockProps, name: 'Catherine Duddy Wood Investment Management LLC' }
    render(<ManagerProfile {...longNameProps} />)
    
    expect(screen.getByText('Catherine Duddy Wood Investment Management LLC')).toBeInTheDocument()
  })

  it('maintains circular photo shape', () => {
    render(<ManagerProfile {...mockProps} />)
    
    const photoWrapper = document.querySelector('.w-full.h-full.rounded-full.overflow-hidden')
    expect(photoWrapper).toBeInTheDocument()
    expect(photoWrapper).toHaveClass('rounded-full', 'overflow-hidden')
  })

  it('has proper spacing and margins', () => {
    render(<ManagerProfile {...mockProps} />)
    
    const photoContainer = document.querySelector('.w-40.h-40.mx-auto.mb-6')
    expect(photoContainer).toBeInTheDocument()
    
    const nameElement = screen.getByText('Cathie Wood')
    expect(nameElement).toHaveClass('mb-2')
  })
})