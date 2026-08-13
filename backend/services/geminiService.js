// Using global native fetch (Node.js 18+)

/**
 * Sends a request to the Gemini API.
 * @param {string|object[]} parts - The text prompt or an array of message parts.
 * @param {string} apiKey - The Gemini API key.
 * @param {object} schema - Optional JSON schema for response.
 * @returns {Promise<any>} The parsed JSON response.
 */
async function callGemini(parts, apiKey, schema = null, model = 'gemini-2.5-flash') {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const requestParts = typeof parts === 'string' ? [{ text: parts }] : parts;

  const requestBody = {
    contents: [
      {
        parts: requestParts
      }
    ],
    generationConfig: {
      temperature: 0.1 // Low temperature for high-fidelity formatting replication
    }
  };

  if (schema) {
    requestBody.generationConfig.responseMimeType = 'application/json';
    requestBody.generationConfig.responseSchema = schema;
  }

  const maxRetries = 5;
  let attempt = 0;
  let delay = 2000; // Start with 2s delay

  while (attempt < maxRetries) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errText = await response.text();
        
        // If 503 (Unavailable/Overloaded) or 429 (Rate limited), retry with backoff
        if (response.status === 503 || response.status === 429) {
          attempt++;
          if (attempt >= maxRetries) {
            throw new Error(`Gemini API error (${response.status}): ${errText}`);
          }
          console.warn(`Gemini API returned ${response.status} (High Demand). Retrying in ${delay}ms (attempt ${attempt}/${maxRetries})...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay *= 2; // exponential backoff
          continue;
        }
        throw new Error(`Gemini API error (${response.status}): ${errText}`);
      }

      const result = await response.json();
      try {
        const textResponse = result.candidates[0].content.parts[0].text;
        if (schema) {
          return JSON.parse(textResponse);
        }
        return textResponse;
      } catch (error) {
        console.error('Error parsing Gemini response:', result, error);
        throw new Error('Failed to parse response from Gemini API: ' + error.message);
      }
    } catch (err) {
      // If we've hit max retries or it's a non-retryable network error, propagate it
      if (attempt >= maxRetries || !(err.message.includes('503') || err.message.includes('429') || err.message.includes('fetch'))) {
        throw err;
      }
      attempt++;
      console.warn(`Request failed with network issue: ${err.message}. Retrying in ${delay}ms (attempt ${attempt}/${maxRetries})...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      delay *= 2;
    }
  }
}

/**
 * Restructures user profile data to match the style and layout of a target resume.
 * @param {object} userProfile - The user's own profile data.
 * @param {string} targetResumeText - The plain text of the target resume.
 * @param {Buffer} fileBuffer - The uploaded file buffer.
 * @param {string} mimeType - The uploaded file mime type.
 * @param {string} apiKey - Gemini API Key.
 * @returns {Promise<object>} Object containing htmlContent, restructuredData, and styleNotes.
 */
async function cloneResumeFormat(userProfile, targetResumeText, fileBuffer, mimeType, apiKey, model = 'gemini-2.5-flash') {
  const schema = {
    type: 'OBJECT',
    properties: {
      htmlContent: { 
        type: 'STRING', 
        description: 'Complete self-contained HTML page representing the styled resume. Must include full CSS in <style> tag matching the uploaded resume layout, colors, margins, fonts, and order. All text elements should be easily editable.' 
      },
      restructuredData: { 
        type: 'OBJECT', 
        description: 'The user profile data restructured and reworded to match the sections, headings, and tone of the target resume.',
        properties: {
          personalInfo: {
            type: 'OBJECT',
            properties: {
              fullName: { type: 'STRING' },
              email: { type: 'STRING' },
              phone: { type: 'STRING' },
              location: { type: 'STRING' },
              website: { type: 'STRING' },
              linkedin: { type: 'STRING' },
              github: { type: 'STRING' }
            }
          },
          summary: { type: 'STRING' },
          experience: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                company: { type: 'STRING' },
                role: { type: 'STRING' },
                location: { type: 'STRING' },
                startDate: { type: 'STRING' },
                endDate: { type: 'STRING' },
                bullets: { type: 'ARRAY', items: { type: 'STRING' } }
              }
            }
          },
          education: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                school: { type: 'STRING' },
                degree: { type: 'STRING' },
                location: { type: 'STRING' },
                startDate: { type: 'STRING' },
                endDate: { type: 'STRING' },
                bullets: { type: 'ARRAY', items: { type: 'STRING' } }
              }
            }
          },
          projects: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                title: { type: 'STRING' },
                description: { type: 'STRING' },
                techStack: { type: 'STRING' },
                link: { type: 'STRING' }
              }
            }
          },
          skills: {
            type: 'OBJECT',
            properties: {
              languages: { type: 'STRING' },
              programmingLanguages: { type: 'STRING' },
              frameworks: { type: 'STRING' },
              databases: { type: 'STRING' },
              tools: { type: 'STRING' },
              aiMl: { type: 'STRING' }
            }
          },
          certifications: {
            type: 'ARRAY',
            items: { type: 'STRING' }
          }
        },
        required: ['personalInfo', 'summary', 'experience', 'education', 'skills']
      },
      styleNotes: { 
        type: 'STRING', 
        description: 'Details about the visual elements, section arrangement, and styling rules detected and copied from the target resume.' 
      }
    },
    required: ['htmlContent', 'restructuredData', 'styleNotes']
  };

  const prompt = `
You are an expert resume design cloner.
Your task is to analyze the visual layout, columns, font sizes, font weights, colors, section borders, and alignments of the uploaded target resume, and convert the user's profile data into a high-fidelity HTML+CSS document that looks visually identical (or as close as possible, almost a 100% clone) to the target resume.

Here is the User Profile Data ("My Data"):
${JSON.stringify(userProfile, null, 2)}

Instructions:
1. Reorganize and rewrite the User Profile Data to map to the sections and visual styling of the target resume.
2. Adapt the wording of the experience bullet points to match the professional tone, verb styles, and density of the target resume, while preserving factual truth.
3. Generate a highly polished, clean, print-perfect HTML + CSS document.
4. The CSS must be in a <style> tag. Mimic the layout (e.g. single-column vs two-column, sidebar width, line dividers, color palette, padding, line heights).
5. All text inside the HTML must be wrapped in standard elements so it is editable in the visual editor.
6. The HTML must support responsive printing. Use standard web-safe fonts or load clean fonts from Google Fonts.
7. CRITICAL REQUIREMENT: You MUST include ALL work experiences, ALL education history items, and ALL projects from the User Profile Data in the generated HTML and restructuredData. Do NOT omit, truncate, or drop any entry, even if the target resume template has fewer entries or lacks an education/project section entirely. If the target resume lacks a section (e.g., has no Education section or no Projects section), you MUST create that section in the generated HTML, rendering it with the same fonts, styling, colors, and layout aesthetics as the rest of the target resume.

Return the response in the specified JSON format.
`;

  const parts = [];
  
  // If PDF, pass it visually as inlineData for multi-modal layout cloner
  if (mimeType === 'application/pdf' && fileBuffer) {
    parts.push({
      inlineData: {
        mimeType: 'application/pdf',
        data: fileBuffer.toString('base64')
      }
    });
  } else {
    // If not PDF, pass the plain text extracted
    parts.push({
      text: `Target Resume Extracted Text:\n${targetResumeText}`
    });
  }

  parts.push({ text: prompt });

  return await callGemini(parts, apiKey, schema, model);
}

/**
 * Scans a resume's HTML content, evaluates its ATS compatibility, and maps keywords against a job description.
 * @param {string} resumeHtml - The HTML content of the resume.
 * @param {string} jobDescription - Optional target job description to match against.
 * @param {string} apiKey - Gemini API Key.
 * @returns {Promise<object>} Object containing atsScore, checkpoints, keywordMatches, and recommendations.
 */
async function checkAtsCompatibility(resumeHtml, jobDescription, apiKey, model = 'gemini-2.5-flash') {
  const schema = {
    type: 'OBJECT',
    properties: {
      atsScore: { type: 'INTEGER', description: 'ATS compatibility score out of 100.' },
      checkpoints: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            name: { type: 'STRING', description: 'Name of the criteria checked.' },
            passed: { type: 'BOOLEAN', description: 'Whether the criteria is met.' },
            details: { type: 'STRING', description: 'Feedback or explanation.' }
          },
          required: ['name', 'passed', 'details']
        }
      },
      keywordMatches: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            keyword: { type: 'STRING', description: 'Important keyword from the job description.' },
            found: { type: 'BOOLEAN', description: 'Whether it is present in the resume.' },
            suggestion: { type: 'STRING', description: 'Where/how to incorporate this keyword if missing or weak.' }
          },
          required: ['keyword', 'found']
        }
      },
      rephrasingSuggestions: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            originalText: { type: 'STRING', description: 'Current bullet point or text in the resume.' },
            improvedText: { type: 'STRING', description: 'Optimized version of the bullet point matching keywords and action verbs.' },
            reason: { type: 'STRING', description: 'Why this change improves ATS score/match.' }
          },
          required: ['originalText', 'improvedText', 'reason']
        }
      }
    },
    required: ['atsScore', 'checkpoints', 'keywordMatches', 'rephrasingSuggestions']
  };

  const prompt = `
You are an advanced Applicant Tracking System (ATS) simulator and HR expert.
You are given:
1. A Candidate's Resume (in HTML format):
${resumeHtml}

2. An Optional Target Job Description:
${jobDescription || "No job description provided. General industry standards check only."}

Your tasks:
- Evaluate the resume against modern ATS scanning algorithms (which check for text parsing compatibility, standard headings like 'Experience', 'Education', 'Skills', clear hierarchy, absence of tables/graphs that split text flows, and presence of contact info).
- Analyze the text and extract relevant keywords from the Job Description. Compare them against the resume text.
- Provide:
  1. An overall ATS score (0 to 100).
  2. A checklist of ATS parsing criteria (passed/failed with reasons).
  3. A list of matching and missing keywords from the job description, with insertion suggestions.
  4. At least 3 specific bullet point rephrasings from the resume to make them more impactful, achievement-oriented (using the X-Y-Z formula), and packed with keywords.

Return the response in the specified JSON format.
`;

  return await callGemini(prompt, apiKey, schema, model);
}

/**
 * Tailors a resume's HTML content to align perfectly with a job description.
 * @param {string} resumeHtml - The HTML content of the resume.
 * @param {string} jobDescription - The target job description text.
 * @param {string} apiKey - Gemini API Key.
 * @returns {Promise<string>} The tailored HTML resume content.
 */
async function alignResumeToJobDescription(resumeHtml, jobDescription, apiKey, model = 'gemini-2.5-flash') {
  const schema = {
    type: 'OBJECT',
    properties: {
      tailoredHtml: { 
        type: 'STRING', 
        description: 'Complete self-contained HTML page representing the tailored resume. Keep all original styling, layouts, margins, font configurations, colors, and order. Update only the experience bullet points, summary description, and skills list inside the HTML to target the job description.' 
      }
    },
    required: ['tailoredHtml']
  };

  const prompt = `
You are an expert resume writer and ATS optimization specialist.
You are given:
1. Candidate's current resume in HTML format:
\${resumeHtml}

2. Target Job Description:
\${jobDescription}

Your task is to tailor the candidate's resume HTML to align perfectly with the target Job Description, giving them a significant advantage in ATS parsing and recruiter matching.

Instructions:
- Maintain 100% of the original HTML layout, styles, colors, margins, fonts, and structures. Do NOT alter CSS layouts or structural divisions.
- Rewrite the professional summary/profile text to highlight experience and goals that directly match the JD's core duties.
- Update work experience bullet points to integrate critical keywords, skills, and action verbs from the JD, while keeping factual details (company name, dates, title) exactly the same. 
- Bullet points MUST be rewritten to be achievement-oriented, using the X-Y-Z formula: "Accomplished [X] as measured by [Y], by doing [Z]" wherever possible.
- Modify/expand the Skills section in the HTML (languages, frameworks, tools, etc.) to list skills that are highly relevant to the JD and that the candidate has.
- CRITICAL: You MUST return the complete, fully formed HTML document. Do NOT truncate, do NOT use placeholders or HTML comments like "<!-- experience section remains unchanged -->". Every section, experience, project, education, and skill row must be rendered in full detail.
- Return the response in the specified JSON format with the tailoredHtml property containing the complete modified HTML page.
`;

  const result = await callGemini(prompt, apiKey, schema, model);
  return result.tailoredHtml;
}

/**
 * Uses Gemini to clean and structure raw scraped job description text.
 * Also detects authwalls, CAPTCHAs, or login screens.
 */
async function cleanScrapedJobDescription(rawText, apiKey, model = 'gemini-2.5-flash') {
  const prompt = `
You are an expert job description extraction assistant.
Analyze the following raw scraped webpage content:
---
${rawText}
---

Your task:
1. Identify if this page represents a login wall, CAPTCHA, bot detection screen, access block, or generic cookie policy banner instead of a real job posting.
   If it is a login screen, bot detection screen, or access blocked page, respond ONLY with this exact error string:
   "ERROR: Access Blocked. This website is protected by bot/login security. Please copy and paste the job description manually."
2. Otherwise, extract the core job posting details: Job Title, Company Name, Location, Job Summary/Overview, Key Responsibilities, and Qualifications/Requirements.
   Format the output in clean, highly structured, professional Markdown.
   Do NOT include site navigation headers, footer links, cookie policy text, signup banners, or login links.
`;

  return await callGemini(prompt, apiKey, null, model);
}

/**
 * Generates a tailored professional cover letter styled in HTML based on profile and JD.
 */
async function generateCoverLetter(userProfile, jobDescription, apiKey, model = 'gemini-2.5-flash') {
  const prompt = `
You are a premium career development assistant and professional cover letter writer.
You are given:
1. Candidate's profile details:
${JSON.stringify(userProfile, null, 2)}

2. Job Description:
${jobDescription}

Your task:
1. Draft a highly compelling, tailored, professional Cover Letter that connects the candidate's actual achievements, skills, and projects with the key requirements of the Job Description. Use strong action verbs and professional tone.
2. Structure the cover letter with:
   - Date (current date or placeholder)
   - Candidate Header (Name, Email, Phone, Location, Portfolio/GitHub/LinkedIn)
   - Recipient Header (Hiring Manager, Company Name, Location if known)
   - Formal salutation (e.g. "Dear Hiring Team," or "Dear Hiring Manager,")
   - Intro paragraph stating the role applied for and expressing strong interest
   - 2-3 body paragraphs matching the candidate's experience and key achievements to the JD's requirements
   - Outro paragraph highlighting enthusiasm and contact details for interview
   - Professional closing and sign-off
3. Render the output as a COMPLETE, self-contained HTML page. 
4. Include a style tag in the head with:
   - Clean professional layout (A4 standard print margins: 20mm).
   - Clear typography (e.g. font-family: 'Plus Jakarta Sans', system-ui, sans-serif; line-height: 1.5; color: #1e293b; font-size: 11.5px).
   - Dynamic hover editing outline for contenteditable:
     [contenteditable="true"]:hover {
       outline: 1.5px dashed #8b5cf6 !important;
       background-color: rgba(139, 92, 246, 0.02) !important;
     }
     [contenteditable="true"]:focus {
       outline: 2px solid #8b5cf6 !important;
       background-color: rgba(139, 92, 246, 0.04) !important;
     }
5. Every text block must be wrapped in standard editable blocks (e.g. divs, spans, p tags) so it can be edited by the user.
6. Return ONLY a JSON object containing the cover letter HTML in this schema:
   {
     "coverLetterHtml": "complete HTML string here"
   }
`;

  const schema = {
    type: 'OBJECT',
    properties: {
      coverLetterHtml: { 
        type: 'STRING', 
        description: 'Complete self-contained styled HTML cover letter page.' 
      }
    },
    required: ['coverLetterHtml']
  };

  const result = await callGemini(prompt, apiKey, schema, model);
  return result;
}

module.exports = {
  cloneResumeFormat,
  checkAtsCompatibility,
  alignResumeToJobDescription,
  cleanScrapedJobDescription,
  generateCoverLetter
};
