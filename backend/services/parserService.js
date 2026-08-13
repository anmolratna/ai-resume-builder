const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

/**
 * Extracts plain text from a PDF file buffer.
 * @param {Buffer} buffer - The PDF file buffer.
 * @returns {Promise<string>} The extracted text.
 */
async function parsePdf(buffer) {
  try {
    const data = await pdfParse(buffer);
    return data.text;
  } catch (error) {
    console.error('Error parsing PDF:', error);
    throw new Error('Failed to parse PDF resume: ' + error.message);
  }
}

/**
 * Extracts plain text from a DOCX file buffer.
 * @param {Buffer} buffer - The DOCX file buffer.
 * @returns {Promise<string>} The extracted text.
 */
async function parseDocx(buffer) {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  } catch (error) {
    console.error('Error parsing DOCX:', error);
    throw new Error('Failed to parse DOCX resume: ' + error.message);
  }
}

module.exports = {
  parsePdf,
  parseDocx
};
