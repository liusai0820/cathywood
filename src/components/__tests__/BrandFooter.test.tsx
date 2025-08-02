import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { BrandFooter } from '../BrandFooter'

const mockProps = {
  brandLogo: 'assets/brand/logo.png',
  dataSource: '數據來源：持倉佔比數據2025年07月21日，年內升幅數據2025年01月01日-07月21日',
  disclaimer: '數據來源：富途牛牛、ARK官網。本圖表僅供參考，不構成投資建議。市場有風險，投資需謹慎。'
}

describe('BrandFooter', () => {
  it('renders brand logo correctly', () => {
    render(<BrandFooter {...mockProps} />)
    
    const logo = screen.getByAltText('Brand Logo')
    expect(logo).toBeInTheDocument()
    expect(logo).toHaveAttribute('src', 'assets/brand/logo.png')
    expect(logo).toHaveClass('h-8', 'w-auto', 'object-contain')
  })

  it('displays data source information', () => {
    render(<BrandFooter {...mockProps} />)
    
    const dataSource = screen.getByText('數據來源：持倉佔比數據2025年07月21日，年內升幅數據2025年01月01日-07月21日')
    expect(dataSource).toBeInTheDocument()
    expect(dataSource).toHaveClass('data-source', 'font-medium')
  })

  it('displays disclaimer text', () => {
    render(<BrandFooter {...mockProps} />)
    
    const disclaimer = screen.getByText('數據來源：富途牛牛、ARK官網。本圖表僅供參考，不構成投資建議。市場有風險，投資需謹慎。')
    expect(disclaimer).toBeInTheDocument()
    expect(disclaimer).toHaveClass('disclaimer', 'leading-relaxed')
  })

  it('handles logo loading error gracefully', () => {
    render(<BrandFooter {...mockProps} />)
    
    const logo = screen.getByAltText('Brand Logo')
    
    // Simulate image load error
    fireEvent.error(logo)
    
    // Logo should be hidden but still in DOM
    expect(logo).toBeInTheDocument()
  })

  it('has proper layout structure', () => {
    render(<BrandFooter {...mockProps} />)
    
    // Check main container
    const container = document.querySelector('.brand-footer')
    expect(container).toBeInTheDocument()
    expect(container).toHaveClass('mt-8', 'pt-4', 'border-t', 'border-gray-200')
    
    // Check flex layout
    const flexContainer = container?.querySelector('.flex.items-start.justify-between')
    expect(flexContainer).toBeInTheDocument()
    
    // Check logo container
    const logoContainer = flexContainer?.querySelector('.flex-shrink-0')
    expect(logoContainer).toBeInTheDocument()
    
    // Check text container
    const textContainer = flexContainer?.querySelector('.flex-1.ml-4')
    expect(textContainer).toBeInTheDocument()
  })

  it('applies correct text styling', () => {
    render(<BrandFooter {...mockProps} />)
    
    const textContainer = document.querySelector('.text-xs.text-gray-500.space-y-1')
    expect(textContainer).toBeInTheDocument()
    
    const dataSource = screen.getByText(mockProps.dataSource)
    expect(dataSource).toHaveClass('font-medium')
    
    const disclaimer = screen.getByText(mockProps.disclaimer)
    expect(disclaimer).toHaveClass('leading-relaxed')
  })

  it('handles empty data source', () => {
    const emptyDataSourceProps = { ...mockProps, dataSource: '' }
    render(<BrandFooter {...emptyDataSourceProps} />)
    
    // Should still render the structure
    expect(document.querySelector('.brand-footer')).toBeInTheDocument()
    expect(screen.getByText(mockProps.disclaimer)).toBeInTheDocument()
  })

  it('handles empty disclaimer', () => {
    const emptyDisclaimerProps = { ...mockProps, disclaimer: '' }
    render(<BrandFooter {...emptyDisclaimerProps} />)
    
    // Should still render the structure
    expect(document.querySelector('.brand-footer')).toBeInTheDocument()
    expect(screen.getByText(mockProps.dataSource)).toBeInTheDocument()
  })

  it('handles long text content gracefully', () => {
    const longTextProps = {
      ...mockProps,
      dataSource: '這是一個非常長的數據來源說明，包含了很多詳細的信息，用來測試組件是否能夠正確處理長文本內容的顯示和佈局。',
      disclaimer: '這是一個非常長的免責聲明，包含了很多法律條款和風險提示，用來測試組件是否能夠正確處理長文本內容的顯示和佈局，確保用戶能夠清楚地閱讀所有重要信息。'
    }
    render(<BrandFooter {...longTextProps} />)
    
    expect(screen.getByText(longTextProps.dataSource)).toBeInTheDocument()
    expect(screen.getByText(longTextProps.disclaimer)).toBeInTheDocument()
  })

  it('handles special characters in text', () => {
    const specialCharsProps = {
      ...mockProps,
      dataSource: 'Data Source: 2025/01/01 - 2025/07/21 (YTD: +15.5%)',
      disclaimer: 'Disclaimer: This chart is for reference only & does not constitute investment advice. Market risks exist - invest carefully!'
    }
    render(<BrandFooter {...specialCharsProps} />)
    
    expect(screen.getByText(specialCharsProps.dataSource)).toBeInTheDocument()
    expect(screen.getByText(specialCharsProps.disclaimer)).toBeInTheDocument()
  })

  it('maintains proper spacing between elements', () => {
    render(<BrandFooter {...mockProps} />)
    
    const textContainer = document.querySelector('.space-y-1')
    expect(textContainer).toBeInTheDocument()
    
    const textSection = document.querySelector('.ml-4')
    expect(textSection).toBeInTheDocument()
  })

  it('handles different logo formats and sizes', () => {
    const svgLogoProps = { ...mockProps, brandLogo: 'assets/brand/logo.svg' }
    render(<BrandFooter {...svgLogoProps} />)
    
    const logo = screen.getByAltText('Brand Logo')
    expect(logo).toHaveAttribute('src', 'assets/brand/logo.svg')
    expect(logo).toHaveClass('h-8', 'w-auto', 'object-contain')
  })

  it('has proper border styling', () => {
    render(<BrandFooter {...mockProps} />)
    
    const container = document.querySelector('.brand-footer')
    expect(container).toHaveClass('border-t', 'border-gray-200')
  })
})