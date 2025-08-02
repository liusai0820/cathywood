import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { StockListItem } from '../StockListItem'

const mockProps = {
  logoUrl: 'assets/logos/test.svg',
  ticker: 'TEST',
  name: '测试公司',
  companyName: 'Test Company Inc',
  category: '测试行业',
  categoryColor: '#3b82f6',
  percentage: '10.50%',
  ytdChange: 5.5,
  rank: 1
}

describe('StockListItem', () => {
  it('renders all stock information correctly', () => {
    render(<StockListItem {...mockProps} />)
    
    // Check ticker
    expect(screen.getByText('TEST')).toBeInTheDocument()
    
    // Check company names
    expect(screen.getByText('测试公司 • Test Company Inc')).toBeInTheDocument()
    
    // Check category
    expect(screen.getByText('测试行业')).toBeInTheDocument()
    
    // Check percentage
    expect(screen.getByText('10.50%')).toBeInTheDocument()
    
    // Check YTD change with positive symbol (now split into separate elements)
    expect(screen.getByText('+')).toBeInTheDocument()
    expect(screen.getByText('5.50%')).toBeInTheDocument()
  })

  it('displays logo with correct alt text', () => {
    render(<StockListItem {...mockProps} />)
    
    const logo = screen.getByAltText('TEST logo')
    expect(logo).toBeInTheDocument()
    expect(logo).toHaveAttribute('src', 'assets/logos/test.svg')
  })

  it('applies correct styling for positive YTD change', () => {
    const { container } = render(<StockListItem {...mockProps} />)
    
    const changeContainer = container.querySelector('.change-positive')
    expect(changeContainer).toBeInTheDocument()
    expect(screen.getByText('+')).toBeInTheDocument()
    expect(screen.getByText('5.50%')).toBeInTheDocument()
  })

  it('applies correct styling for negative YTD change', () => {
    const negativeProps = { ...mockProps, ytdChange: -3.2 }
    const { container } = render(<StockListItem {...negativeProps} />)
    
    const changeContainer = container.querySelector('.change-negative')
    expect(changeContainer).toBeInTheDocument()
    expect(screen.getByText('-')).toBeInTheDocument()
    expect(screen.getByText('3.20%')).toBeInTheDocument()
  })

  it('applies correct styling for zero YTD change', () => {
    const zeroProps = { ...mockProps, ytdChange: 0 }
    const { container } = render(<StockListItem {...zeroProps} />)
    
    const changeContainer = container.querySelector('.change-positive')
    expect(changeContainer).toBeInTheDocument()
    expect(screen.getByText('+')).toBeInTheDocument()
    expect(screen.getByText('0.00%')).toBeInTheDocument()
  })

  it('applies category color correctly', () => {
    render(<StockListItem {...mockProps} />)
    
    const categoryTag = screen.getByText('测试行业')
    expect(categoryTag).toHaveStyle({ backgroundColor: '#3b82f6' })
    expect(categoryTag).toHaveClass('category-tag')
  })

  it('handles logo loading error gracefully', () => {
    render(<StockListItem {...mockProps} />)
    
    const logo = screen.getByAltText('TEST logo')
    
    // Simulate image load error
    fireEvent.error(logo)
    
    // Should have ticker text in both places (logo fallback and main ticker)
    expect(screen.getAllByText('TEST')).toHaveLength(2)
  })

  it('formats YTD change to 2 decimal places', () => {
    const preciseProps = { ...mockProps, ytdChange: 5.123456 }
    render(<StockListItem {...preciseProps} />)
    
    expect(screen.getByText('+')).toBeInTheDocument()
    expect(screen.getByText('5.12%')).toBeInTheDocument()
  })

  it('handles very large positive numbers', () => {
    const largeProps = { ...mockProps, ytdChange: 597.10 }
    render(<StockListItem {...largeProps} />)
    
    expect(screen.getByText('+')).toBeInTheDocument()
    expect(screen.getByText('597.10%')).toBeInTheDocument()
  })

  it('handles very large negative numbers', () => {
    const largeNegativeProps = { ...mockProps, ytdChange: -150.75 }
    render(<StockListItem {...largeNegativeProps} />)
    
    expect(screen.getByText('-')).toBeInTheDocument()
    expect(screen.getByText('150.75%')).toBeInTheDocument()
  })

  it('has proper layout structure', () => {
    render(<StockListItem {...mockProps} />)
    
    const container = document.querySelector('.stock-item')
    expect(container).toBeInTheDocument()
    
    // Check logo container
    const logoContainer = container?.querySelector('.stock-logo')
    expect(logoContainer).toBeInTheDocument()
    
    // Check percentage text styling
    const percentageText = screen.getByText('10.50%')
    expect(percentageText).toHaveClass('percentage-text')
  })

  it('displays different category colors correctly', () => {
    const redProps = { ...mockProps, categoryColor: '#ef4444', category: '红色行业' }
    render(<StockListItem {...redProps} />)
    
    const categoryTag = screen.getByText('红色行业')
    expect(categoryTag).toHaveStyle({ backgroundColor: '#ef4444' })
  })

  it('handles empty or special characters in names', () => {
    const specialProps = {
      ...mockProps,
      name: '特殊字符&公司',
      companyName: 'Special & Characters Inc',
      category: 'AI/ML行业'
    }
    render(<StockListItem {...specialProps} />)
    
    expect(screen.getByText('特殊字符&公司 • Special & Characters Inc')).toBeInTheDocument()
    expect(screen.getByText('AI/ML行业')).toBeInTheDocument()
  })
})