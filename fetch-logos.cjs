const axios = require('axios');
const fs = require('fs');
const path = require('path');

const companies = [
  { ticker: 'TSLA', domain: 'tsla.com' },
  { ticker: 'COIN', domain: 'coinbase.com' },
  { ticker: 'RBLX', domain: 'roblox.com' },
  { ticker: 'ROKU', domain: 'roku.com' },
  { ticker: 'CRSP', domain: 'crisprtx.com' },
  { ticker: 'HOOD', domain: 'robinhood.com' },
  { ticker: 'CRCL', domain: 'circle.com' },
  { ticker: 'SHOP', domain: 'shopify.com' },
  { ticker: 'TEM', domain: 'tempus.com' },
  { ticker: 'PLTR', domain: 'palantir.com' },
];

const outputDir = path.join(__dirname, 'assets', 'logos');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const MAX_RETRIES = 3;
const INITIAL_DELAY_MS = 1000;

// Define our API endpoints
const APIS = {
  primary: (domain) => `https://logo.clearbit.com/${domain}`,
  fallback: (domain) => `https://logo.dev/${domain}.svg`, // logo.dev often provides SVGs
};

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const attemptDownload = async (apiUrl, company, filePath) => {
  const url = apiUrl(company.domain);
  const response = await axios({
    method: 'get',
    url: url,
    responseType: 'stream',
    timeout: 5000, // 5 second timeout for the request
  });

  if (response.status !== 200) {
    throw new Error(`Request to ${url} failed with status ${response.status}`);
  }

  // Adjust file extension if we get an SVG from the fallback
  const finalFilePath = url.includes('.svg') ? filePath.replace('.png', '.svg') : filePath;
  const writer = fs.createWriteStream(finalFilePath);
  response.data.pipe(writer);

  return new Promise((resolve, reject) => {
    writer.on('finish', () => resolve(finalFilePath));
    writer.on('error', reject);
  });
};

const downloadWithFallbackAndRetry = async (company) => {
  const filePath = path.join(outputDir, `${company.ticker}.png`);
  
  // --- Try Primary API (Clearbit) with Retry ---
  let attempts = 0;
  let delay = INITIAL_DELAY_MS;
  while (attempts < MAX_RETRIES) {
    try {
      await attemptDownload(APIS.primary, company, filePath);
      console.log(`✅ [Primary] Successfully downloaded logo for ${company.ticker}`);
      return; // Success, exit the function
    } catch (error) {
      attempts++;
      console.warn(`⚠️ [Primary] Attempt ${attempts} failed for ${company.ticker}: ${error.message}. Retrying...`);
      if (attempts < MAX_RETRIES) {
        await sleep(delay);
        delay *= 2;
      }
    }
  }
  console.error(`❌ [Primary] All attempts failed for ${company.ticker}. Trying fallback...`);

  // --- Try Fallback API (logo.dev) with Retry ---
  attempts = 0;
  delay = INITIAL_DELAY_MS;
  while (attempts < MAX_RETRIES) {
    try {
      const finalPath = await attemptDownload(APIS.fallback, company, filePath);
      console.log(`✅ [Fallback] Successfully downloaded logo for ${company.ticker} as ${path.basename(finalPath)}`);
      return; // Success, exit the function
    } catch (error) {
      attempts++;
      console.warn(`⚠️ [Fallback] Attempt ${attempts} failed for ${company.ticker}: ${error.message}. Retrying...`);
      if (attempts < MAX_RETRIES) {
        await sleep(delay);
        delay *= 2;
      }
    }
  }

  console.error(`❌ [Fallback] All fallback attempts failed for ${company.ticker}. Giving up.`);
};


const fetchAllLogos = async () => {
  console.log('🚀 Starting robust logo download with fallback and retry...');
  
  const downloadPromises = companies.map(downloadWithFallbackAndRetry);
  
  await Promise.all(downloadPromises);
  
  console.log('🏁 Logo download process finished.');
};

fetchAllLogos();
