const puppeteer = require('puppeteer');

/**
 * Converts an HTML string into a PDF buffer.
 * @param {string} htmlContent - The HTML string representing the resume.
 * @returns {Promise<Buffer>} The PDF file buffer.
 */
async function generatePdf(htmlContent) {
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
    
    // Explicitly set viewport to A4 dimensions to lock in matching text-wrap boundaries
    await page.setViewport({
      width: 794,
      height: 1123,
      deviceScaleFactor: 1
    });
    
    // Inject print-specific styling fixes
    const printStyles = `
      <style>
        @page {
          size: A4;
          margin: 0 !important;
        }
        @media print {
          html, body, .container, [class*="container"], .wrapper, [class*="wrapper"] {
            height: auto !important;
            min-height: auto !important;
          }
          body {
            margin: 0 !important;
          }
          body:not(:has(.sidebar)):not(:has([class*="sidebar"])):not(:has(aside)):not(:has([class*="col-left"])) {
            padding: var(--resume-margin, 12mm) !important;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          h1, h2, h3, h4, h5, h6 {
            page-break-after: avoid !important;
            break-after: avoid !important;
          }
          .job-item, .edu-item, .proj-item, .job-card, .project-card, .inner-card-item, tr, li {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        }
      </style>
    `;
    const finalHtml = htmlContent.includes('</head>') 
      ? htmlContent.replace('</head>', `${printStyles}</head>`) 
      : `${printStyles}${htmlContent}`;

    // Set the HTML content
    await page.setContent(finalHtml, { waitUntil: 'networkidle0' });
    
    // Evaluate to set background styling and print rules
    await page.emulateMediaType('print');

    // Print to PDF
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '0',
        right: '0',
        bottom: '0',
        left: '0'
      },
      preferCSSPageSize: true
    });

    return pdfBuffer;
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw new Error('Failed to generate PDF: ' + error.message);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

module.exports = {
  generatePdf
};
