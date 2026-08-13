const puppeteer = require('puppeteer');
const geminiService = require('./geminiService');

/**
 * Scrapes job description content from a job listing URL.
 * @param {string} url - The target job post URL.
 * @param {string} apiKey - Gemini API Key.
 * @returns {Promise<string>} Cleaned job description text.
 */
async function scrapeJobDescription(url, apiKey, model = 'gemini-2.5-flash') {
  let browser;
  try {
    browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu'
      ]
    });

    const page = await browser.newPage();
    // Use a desktop browser user-agent to bypass bot detection on basic sites
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    await page.setViewport({ width: 1280, height: 800 });

    console.log(`Scraper navigating to: ${url}`);
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });

    // Wait 3s for dynamic JS text chunks to load
    await new Promise(resolve => setTimeout(resolve, 3000));

    const extractedText = await page.evaluate(() => {
      // Platform-specific selectors for clean descriptions (LinkedIn public page, Indeed, standard tags)
      const selectors = [
        '.description__text',
        '.show-more-less-html__markup', // LinkedIn Job Details
        '#jobDescriptionText', // Indeed
        '.job-description',
        '#job-description',
        '.job-details',
        '.job-details-content',
        '.jobDescription',
        '[class*="JobDescription"]',
        '[class*="jobDescription"]',
        '[class*="job-description"]',
        '[class*="job-details"]',
        'main article',
        'article',
        'main'
      ];

      for (const selector of selectors) {
        const el = document.querySelector(selector);
        if (el && el.innerText && el.innerText.trim().length > 200) {
          return el.innerText;
        }
      }

      // Safe fallback: extract clean body text, removing style, navigation, scripts
      const elementsToDrop = document.querySelectorAll('script, style, nav, footer, header, head, iframe, noscript');
      elementsToDrop.forEach(el => el.remove());
      return document.body.innerText;
    });

    if (!extractedText || extractedText.trim().length === 0) {
      throw new Error('Could not extract any content from the page.');
    }

    if (apiKey) {
      const cleanedText = await geminiService.cleanScrapedJobDescription(extractedText, apiKey, model);
      return cleanedText.trim();
    }

    // Fallback: Clean up excessive line breaks and return
    return extractedText
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

  } catch (error) {
    console.error(`Scraping failed for ${url}:`, error);
    throw new Error(`Failed to scrape job description: ${error.message}`);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

module.exports = {
  scrapeJobDescription
};
