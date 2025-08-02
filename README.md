# Investment Chart Generator

A professional tool for automatically generating investment analysis charts with React, TypeScript, and Playwright.

## 🚀 Features

- **Automated Chart Generation**: Generate professional investment charts from JSON data
- **React-based Rendering**: High-quality, pixel-perfect chart rendering
- **TypeScript Support**: Full type safety and excellent developer experience
- **Playwright Integration**: Reliable screenshot generation for production-ready images
- **Tailwind CSS**: Modern, responsive styling system
- **Configurable Design**: Easy customization of colors, fonts, and layouts

## 📋 Requirements

- Node.js 18.0.0 or higher
- npm 8.0.0 or higher

## 🛠️ Installation

```bash
# Install dependencies
npm install

# Install Playwright browsers
npx playwright install
```

## 🎯 Usage

### Development Mode

```bash
# Start development server
npm run dev
```

Visit `http://localhost:3000` to see the chart preview.

### Generate Chart

```bash
# Generate chart image
npm run generate
```

The generated image will be saved in the `output/` directory.

### Configuration

1. **Edit Data**: Modify `data.json` to update chart content
2. **Add Assets**: Place logo images in `assets/logos/` and manager photos in `assets/photos/`
3. **Run Generation**: Execute `npm run generate`

## 📁 Project Structure

```
investment-chart-generator/
├── src/
│   ├── components/          # React components
│   ├── services/           # Business logic services
│   ├── types/              # TypeScript type definitions
│   ├── utils/              # Utility functions
│   └── styles/             # CSS and styling
├── assets/                 # Static assets (logos, photos)
├── output/                 # Generated chart images
├── data.json              # Chart data configuration
└── generate.js            # Chart generation script
```

## 🎨 Data Format

The `data.json` file should follow this structure:

```json
{
  "managerName": "Manager Name",
  "managerPhoto": "assets/photos/manager.png",
  "mainTitle": "Chart Title",
  "subTitle": "Chart Subtitle",
  "brandLogo": "assets/brand/logo.png",
  "dataSource": "Data source information",
  "disclaimer": "Disclaimer text",
  "sectorColors": ["#color1", "#color2", ...],
  "holdings": [
    {
      "logo": "assets/logos/company.svg",
      "ticker": "TICKER",
      "name": "Company Name",
      "companyName": "Full Company Name",
      "category": "Industry Category",
      "categoryColor": "#color",
      "percentage": "10.00%",
      "ytdChange": 15.5
    }
  ]
}
```

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with UI
npm run test:ui
```

## 🔧 Development

```bash
# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Build for production
npm run build
```

## 📝 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For issues and questions, please open a GitHub issue.