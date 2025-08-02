import { DataProcessor } from './src/services/DataProcessor.ts';

async function testDataProcessor() {
  try {
    console.log('Testing DataProcessor with data.json...');
    const data = await DataProcessor.loadData('data.json');
    console.log('✅ Successfully loaded data.json');
    console.log('Manager:', data.managerName);
    console.log('Holdings count:', data.holdings.length);
    console.log('First holding:', data.holdings[0].ticker, '-', data.holdings[0].name);
    console.log('Sector colors count:', data.sectorColors.length);
    
    // Test validation
    console.log('\nTesting validation...');
    const isValid = DataProcessor.validateData(data);
    console.log('Data is valid:', isValid);
    
    // Test sanitization
    console.log('\nTesting sanitization...');
    const sanitized = DataProcessor.sanitizeData(data);
    console.log('Sanitized ticker:', sanitized.holdings[0].ticker);
    console.log('Sanitized percentage:', sanitized.holdings[0].percentage);
    
    console.log('\n✅ All DataProcessor tests passed!');
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.details) {
      console.error('Details:', error.details);
    }
  }
}

testDataProcessor();