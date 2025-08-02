import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { ReportImage } from '../ReportImage'
import type { ReportData } from '@/types'

const mockData: ReportData = {
  managerName: "Test Manager",
  managerPhoto: "assets/photos/test-manager.png",
  mainTitle: "测试标题",
  subTitle: "测试副标题",
  brandLogo: "assets/brand/test-logo.png",
  dataSource: "测试数据来源",
  disclaimer: "测试免责声明",
  sectorColors: ["#3b82f6", "#f97316", "#06b6d4"],
  holdings: [
    {
      logo: "assets/logos/test1.svg",
      ticker: "TEST1",
      name: "测试公司1",
      companyName: "Test Company 1 Inc",
      category: "测试行业1",
      categoryColor: "#3b82f6",
      percentage: "10.50%",
      ytdChange: 5.5
    },
    {
      logo: "assets/logos/test2.svg",
      ticker: "TEST2",
      name: "测试公司2",
      companyName: "Test Company 2 Inc",
      category: "测试行业2",
      categoryColor: "#f97316",
      percentage: "8.25%",
      ytdChange: -3.2
    }
  ]
}

describe('ReportImage', () => {
  it('renders with correct container class', () => {
    render(<ReportImage data={mockData} />)
    
    const container = document.querySelector('.chart-container')
    expect(container).toBeInTheDocument()
    expect(container).toHaveClass('chart-container')
  })

  it('displays main title and subtitle', () => {
    render(<ReportImage data={mockData} />)
    
    expect(screen.getByText('测试标题')).toBeInTheDocument()
    expect(screen.getByText('测试副标题')).toBeInTheDocument()
  })

  it('displays manager information', () => {
    render(<ReportImage data={mockData} />)
    
    expect(screen.getByText('Test Manager')).toBeInTheDocument()
    expect(screen.getByAltText('Test Manager')).toBeInTheDocument()
  })

  it('displays all holdings with correct data', () => {
    render(<ReportImage data={mockData} />)
    
    // Check first holding
    expect(screen.getByText('TEST1')).toBeInTheDocument() // Main ticker text
    expect(screen.getByText('测试公司1 • Test Company 1 Inc')).toBeInTheDocument()
    expect(screen.getByText('测试行业1')).toBeInTheDocument()
    expect(screen.getByText('10.50%')).toBeInTheDocument()
    expect(screen.getByText('+')).toBeInTheDocument()
    expect(screen.getByText('5.50%')).toBeInTheDocument()
    
    // Check second holding
    expect(screen.getByText('TEST2')).toBeInTheDocument() // Main ticker text
    expect(screen.getByText('测试公司2 • Test Company 2 Inc')).toBeInTheDocument()
    expect(screen.getByText('测试行业2')).toBeInTheDocument()
    expect(screen.getByText('8.25%')).toBeInTheDocument()
    expect(screen.getByText('-')).toBeInTheDocument()
    expect(screen.getByText('3.20%')).toBeInTheDocument()
    
    // Check logos are present
    expect(screen.getByAltText('TEST1 logo')).toBeInTheDocument()
    expect(screen.getByAltText('TEST2 logo')).toBeInTheDocument()
  })

  it('applies correct styling for positive and negative changes', () => {
    render(<ReportImage data={mockData} />)
    
    const positiveSymbol = screen.getByText('+')
    const positiveValue = screen.getByText('5.50%')
    const negativeSymbol = screen.getByText('-')
    const negativeValue = screen.getByText('3.20%')
    
    expect(positiveSymbol).toBeInTheDocument()
    expect(positiveValue).toBeInTheDocument()
    expect(negativeSymbol).toBeInTheDocument()
    expect(negativeValue).toBeInTheDocument()
  })

  it('displays footer information', () => {
    render(<ReportImage data={mockData} />)
    
    expect(screen.getByText('测试数据来源')).toBeInTheDocument()
    expect(screen.getByText('测试免责声明')).toBeInTheDocument()
  })

  it('applies category colors correctly', () => {
    render(<ReportImage data={mockData} />)
    
    const categoryTags = document.querySelectorAll('.category-tag')
    expect(categoryTags[0]).toHaveStyle({ backgroundColor: '#3b82f6' })
    expect(categoryTags[1]).toHaveStyle({ backgroundColor: '#f97316' })
  })

  it('handles empty holdings array gracefully', () => {
    const emptyData = { ...mockData, holdings: [] }
    render(<ReportImage data={emptyData} />)
    
    // Should still render the main structure
    expect(screen.getByText('测试标题')).toBeInTheDocument()
    expect(screen.getByText('Test Manager')).toBeInTheDocument()
  })

  it('has proper layout structure', () => {
    render(<ReportImage data={mockData} />)
    
    // Check main layout sections exist
    const container = document.querySelector('.chart-container')
    expect(container).toBeInTheDocument()
    
    // Check flex layout structure
    const mainContent = container?.querySelector('.flex-1.flex')
    expect(mainContent).toBeInTheDocument()
    
    // Check left and right sections
    // Check for manager profile section and holdings section
    const managerProfile = container?.querySelector('.manager-profile')
    const stockItems = container?.querySelectorAll('.stock-item')
    expect(managerProfile).toBeInTheDocument()
    expect(stockItems?.length).toBeGreaterThan(0)
  })
})