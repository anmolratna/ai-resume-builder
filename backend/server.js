const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
require('dotenv').config();

const parserService = require('./services/parserService');
const geminiService = require('./services/geminiService');
const pdfService = require('./services/pdfService');
const Profile = require('./models/Profile.model');
const scraperService = require('./services/scraperService');

const app = express();
const PORT = process.env.PORT || 3000;

// Setup MongoDB with Fail-Safe JSON File Fallback
let useMongo = false;

// Ensure at least a default profile exists in MongoDB
async function ensureDefaultProfileMongo() {
  if (useMongo) {
    try {
      const count = await Profile.countDocuments({ userId: 'default' });
      if (count === 0) {
        await Profile.create({
          userId: 'default',
          profileId: 'default',
          profileName: 'Default Profile',
          isActive: true,
          ...sampleProfile
        });
        console.log('Created initial default profile in MongoDB.');
      }
    } catch (e) {
      console.error('Error ensuring default profile:', e);
    }
  }
}

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/resumebuilder')
  .then(() => {
    console.log('Connected to MongoDB successfully.');
    useMongo = true;
    ensureDefaultProfileMongo();
  })
  .catch(err => {
    console.warn('MongoDB connection failed. Falling back to local file-system JSON storage.');
    useMongo = false;
  });

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Set up file upload with Multer (in-memory)
const upload = multer({
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

const PROFILE_DIR = path.join(__dirname, 'data');
const PROFILE_FILE = path.join(PROFILE_DIR, 'profile.json');
const PROFILES_FILE = path.join(PROFILE_DIR, 'profiles.json');

// Ensure data directory exists
if (!fs.existsSync(PROFILE_DIR)) {
  fs.mkdirSync(PROFILE_DIR, { recursive: true });
}

function getLocalProfiles() {
  if (fs.existsSync(PROFILES_FILE)) {
    try {
      const data = fs.readFileSync(PROFILES_FILE, 'utf8');
      return JSON.parse(data);
    } catch (e) {
      console.error('Error reading profiles.json:', e);
    }
  }
  
  // Migrate from old profile.json if exists
  let existingProfile = sampleProfile;
  if (fs.existsSync(PROFILE_FILE)) {
    try {
      existingProfile = JSON.parse(fs.readFileSync(PROFILE_FILE, 'utf8'));
    } catch (e) {
      // Ignore
    }
  }
  
  const initialProfiles = [{
    profileId: 'default',
    profileName: 'Default Profile',
    isActive: true,
    ...existingProfile
  }];
  fs.writeFileSync(PROFILES_FILE, JSON.stringify(initialProfiles, null, 2), 'utf8');
  return initialProfiles;
}

function saveLocalProfiles(profiles) {
  fs.writeFileSync(PROFILES_FILE, JSON.stringify(profiles, null, 2), 'utf8');
}

// Write a sample profile if none exists
const sampleProfile = {
  personalInfo: {
    fullName: "Alex Rivera",
    email: "alex.rivera@example.com",
    phone: "+1 (555) 019-2834",
    location: "San Francisco, CA",
    website: "https://alexrivera.dev",
    linkedin: "https://linkedin.com/in/alexriveradevs",
    github: "https://github.com/alexrivera"
  },
  summary: "Innovative Full Stack Engineer with 4+ years of experience building scalable web applications. Specialized in Angular, Node.js, and cloud architectures. Proven track record of optimizing application performance by 40% and leading cross-functional developer teams.",
  experience: [
    {
      "company": "TechNova Solutions",
      "role": "Senior Software Engineer",
      "location": "San Francisco, CA",
      "startDate": "2024-01",
      "endDate": "Present",
      "bullets": [
        "Led the migration of a legacy dashboard application to Angular 18, improving initial page load time by 35% and enhancing core web vitals.",
        "Designed and implemented a serverless microservices backend using Node.js, Express, and AWS Lambda, processing over 10M daily transactions.",
        "Mentored a team of 4 junior developers, implementing strict code reviews and CI/CD pipelines that reduced production bugs by 25%."
      ]
    },
    {
      "company": "PixelCraft Studio",
      "role": "Full Stack Developer",
      "location": "Oakland, CA",
      "startDate": "2022-03",
      "endDate": "2023-12",
      "bullets": [
        "Developed and maintained responsive web applications using Angular, TypeScript, and Tailwind CSS, increasing user engagement by 15%.",
        "Optimized database queries in MongoDB and PostgreSQL, reducing REST API response latency by 200ms on average.",
        "Collaborated closely with UX designers to build a reusable UI component library, reducing feature development time by 30%."
      ]
    }
  ],
  "education": [
    {
      "school": "University of California, Berkeley",
      "degree": "Bachelor of Science in Computer Science",
      "location": "Berkeley, CA",
      "startDate": "2018-09",
      "endDate": "2022-05",
      "bullets": [
        "Graduated with Honors (GPA: 3.8/4.0)",
        "Coursework: Algorithms, Database Management Systems, Software Engineering, Distributed Systems"
      ]
    }
  ],
  "projects": [
    {
      "title": "CloudMetrics - Server Monitoring System",
      "description": "A real-time server health and memory utilization dashboard using Angular, WebSockets, and Node.js.",
      "techStack": "Angular, Node.js, RxJS, Socket.io, Chart.js",
      "link": "https://github.com/alexrivera/cloudmetrics"
    },
    {
      "title": "TaskSync - Collaborative Task Planner",
      "description": "A Kanban-style task manager featuring drag-and-drop mechanics and live multi-user collaboration.",
      "techStack": "Angular, Express, MongoDB, Socket.io",
      "link": "https://github.com/alexrivera/tasksync"
    }
  ],
  "skills": {
    "languages": "JavaScript, TypeScript, HTML5, CSS3, SQL, Python",
    "frameworks": "Angular, Node.js, Express, React, NestJS",
    "databases": "PostgreSQL, MongoDB, Redis, SQLite",
    "tools": "Git, Docker, AWS (S3, Lambda, EC2), CI/CD, JIRA"
  },
  "certifications": [
    "AWS Certified Solutions Architect – Associate",
    "Angular Certified Professional (Angular Institute)"
  ]
};

if (!fs.existsSync(PROFILE_FILE)) {
  fs.writeFileSync(PROFILE_FILE, JSON.stringify(sampleProfile, null, 2), 'utf8');
}

// --- API ROUTES ---

// 1. Get all profiles
app.get('/api/profiles', async (req, res) => {
  try {
    if (useMongo) {
      await ensureDefaultProfileMongo();
      const profiles = await Profile.find({ userId: 'default' });
      return res.json(profiles);
    }
    const profiles = getLocalProfiles();
    return res.json(profiles);
  } catch (error) {
    console.error('Error listing profiles:', error);
    res.status(500).json({ error: 'Failed to retrieve profiles: ' + error.message });
  }
});

// 2. Get active user profile
app.get('/api/profile', async (req, res) => {
  try {
    if (useMongo) {
      await ensureDefaultProfileMongo();
      let active = await Profile.findOne({ userId: 'default', isActive: true });
      if (!active) {
        active = await Profile.findOne({ userId: 'default' });
      }
      return res.json(active);
    }
    const profiles = getLocalProfiles();
    let active = profiles.find(p => p.isActive);
    if (!active && profiles.length > 0) {
      active = profiles[0];
    }
    return res.json(active || sampleProfile);
  } catch (error) {
    console.error('Error reading active profile:', error);
    res.status(500).json({ error: 'Failed to read active profile data: ' + error.message });
  }
});

// 3. Save/Update a specific profile
app.post('/api/profile', async (req, res) => {
  try {
    const profileData = { ...req.body };
    const profileId = profileData.profileId || 'default';
    
    // Strip MongoDB internal fields to prevent duplicate key errors during upsert
    delete profileData._id;
    delete profileData.__v;
    delete profileData.createdAt;
    delete profileData.updatedAt;

    if (useMongo) {
      const profile = await Profile.findOneAndUpdate(
        { userId: 'default', profileId: profileId },
        { $set: profileData },
        { new: true, upsert: true }
      );
      return res.json({ message: 'Profile saved successfully!', data: profile });
    }
    
    // Fallback: File-system
    const profiles = getLocalProfiles();
    const idx = profiles.findIndex(p => p.profileId === profileId);
    if (idx >= 0) {
      profiles[idx] = { ...profiles[idx], ...profileData };
    } else {
      profiles.push(profileData);
    }
    saveLocalProfiles(profiles);
    res.json({ message: 'Profile saved successfully!', data: profileData });
  } catch (error) {
    console.error('Error writing profile:', error);
    res.status(500).json({ error: 'Failed to save profile data: ' + error.message });
  }
});

// 4. Activate a profile
app.post('/api/profile/activate', async (req, res) => {
  try {
    const { profileId } = req.body;
    if (!profileId) {
      return res.status(400).json({ error: 'Missing profileId' });
    }
    if (useMongo) {
      await Profile.updateMany({ userId: 'default' }, { $set: { isActive: false } });
      const query = mongoose.Types.ObjectId.isValid(profileId)
        ? { _id: profileId }
        : { userId: 'default', profileId: profileId };
      const updated = await Profile.findOneAndUpdate(
        query,
        { $set: { isActive: true } },
        { new: true }
      );
      return res.json({ message: 'Profile activated successfully!', data: updated });
    }
    const profiles = getLocalProfiles();
    profiles.forEach(p => {
      p.isActive = (p.profileId === profileId);
    });
    saveLocalProfiles(profiles);
    return res.json({ message: 'Profile activated successfully!' });
  } catch (error) {
    console.error('Error activating profile:', error);
    res.status(500).json({ error: 'Failed to activate profile: ' + error.message });
  }
});

// 5. Create a new profile
app.post('/api/profile/create', async (req, res) => {
  try {
    const { profileName } = req.body;
    if (!profileName) {
      return res.status(400).json({ error: 'Missing profileName' });
    }
    const profileId = 'profile_' + Date.now();
    const newProfile = {
      profileId: profileId,
      profileName: profileName,
      isActive: false,
      personalInfo: { fullName: '', email: '', phone: '', location: '', website: '', linkedin: '', github: '' },
      summary: '',
      experience: [],
      education: [],
      projects: [],
      skills: { languages: '', programmingLanguages: '', frameworks: '', databases: '', tools: '', aiMl: '' },
      certifications: []
    };
    if (useMongo) {
      const doc = await Profile.create({
        userId: 'default',
        ...newProfile
      });
      return res.json({ message: 'Profile created successfully!', data: doc });
    }
    const profiles = getLocalProfiles();
    profiles.push(newProfile);
    saveLocalProfiles(profiles);
    return res.json({ message: 'Profile created successfully!', data: newProfile });
  } catch (error) {
    console.error('Error creating profile:', error);
    res.status(500).json({ error: 'Failed to create profile: ' + error.message });
  }
});

// 6. Delete a profile
app.delete('/api/profile/:id', async (req, res) => {
  try {
    const profileId = req.params.id;
    if (profileId === 'default') {
      return res.status(400).json({ error: 'Cannot delete the default profile.' });
    }
    if (useMongo) {
      const query = mongoose.Types.ObjectId.isValid(profileId)
        ? { _id: profileId }
        : { userId: 'default', profileId: profileId };

      const targetProfile = await Profile.findOne(query);
      if (targetProfile && targetProfile.profileId === 'default') {
        return res.status(400).json({ error: 'Cannot delete the default profile.' });
      }

      await Profile.deleteOne(query);
      const active = await Profile.findOne({ userId: 'default', isActive: true });
      if (!active) {
        await Profile.updateOne({ userId: 'default', profileId: 'default' }, { $set: { isActive: true } });
      }
      return res.json({ message: 'Profile deleted successfully!' });
    }
    let profiles = getLocalProfiles();
    const target = profiles.find(p => p.profileId === profileId);
    profiles = profiles.filter(p => p.profileId !== profileId);
    if (target && target.isActive && profiles.length > 0) {
      const def = profiles.find(p => p.profileId === 'default') || profiles[0];
      def.isActive = true;
    }
    saveLocalProfiles(profiles);
    return res.json({ message: 'Profile deleted successfully!' });
  } catch (error) {
    console.error('Error deleting profile:', error);
    res.status(500).json({ error: 'Failed to delete profile: ' + error.message });
  }
});

// 3. Convert resume formatting using an uploaded PDF/DOCX
app.post('/api/convert', upload.single('targetResume'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No resume file uploaded' });
    }

    // Retrieve API key from custom header or server environment variable
    const apiKey = req.headers['x-gemini-key'] || req.body.apiKey || process.env.GEMINI_API_KEY;
    const model = req.headers['x-gemini-model'] || req.body.model || process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    if (!apiKey) {
      return res.status(401).json({ error: 'Gemini API Key is missing. Please provide it in settings or server environment.' });
    }

    // Retrieve current user profile (passed in body, or fallback to saved file)
    let userProfile = null;
    if (req.body.profile) {
      try {
        userProfile = JSON.parse(req.body.profile);
      } catch (e) {
        userProfile = req.body.profile;
      }
    }
    if (!userProfile) {
      if (useMongo) {
        userProfile = await Profile.findOne({ userId: 'default', isActive: true });
        if (!userProfile) {
          userProfile = await Profile.findOne({ userId: 'default' });
        }
      }
      if (!userProfile) {
        const profiles = getLocalProfiles();
        userProfile = profiles.find(p => p.isActive) || profiles[0] || sampleProfile;
      }
    }

    // Extract text from the uploaded file
    let targetResumeText = '';
    const fileExtension = path.extname(req.file.originalname).toLowerCase();
    
    if (fileExtension === '.pdf') {
      targetResumeText = await parserService.parsePdf(req.file.buffer);
    } else if (fileExtension === '.docx') {
      targetResumeText = await parserService.parseDocx(req.file.buffer);
    } else if (fileExtension === '.txt') {
      targetResumeText = req.file.buffer.toString('utf8');
    } else {
      return res.status(400).json({ error: 'Unsupported file format. Please upload PDF, DOCX, or TXT.' });
    }

    if (!targetResumeText || targetResumeText.trim().length === 0) {
      return res.status(422).json({ error: 'Failed to extract any text content from the uploaded resume.' });
    }

    // Call Gemini to structure and format, passing buffer and mimetype for multi-modal layout analysis
    const conversionResult = await geminiService.cloneResumeFormat(
      userProfile, 
      targetResumeText, 
      req.file.buffer, 
      req.file.mimetype, 
      apiKey,
      model
    );
    res.json(conversionResult);

  } catch (error) {
    console.error('Conversion error:', error);
    res.status(500).json({ error: error.message || 'An error occurred during resume conversion.' });
  }
});

// 4. Generate PDF from HTML
app.post('/api/pdf', async (req, res) => {
  try {
    const { htmlContent } = req.body;
    if (!htmlContent) {
      return res.status(400).json({ error: 'No HTML content provided' });
    }

    const pdfBuffer = await pdfService.generatePdf(htmlContent);

    res.contentType('application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="resume.pdf"');
    res.send(pdfBuffer);
  } catch (error) {
    console.error('PDF generation error:', error);
    res.status(500).json({ error: 'Failed to generate PDF: ' + error.message });
  }
});

// 5. Check ATS Score and Compatibility
app.post('/api/ats', async (req, res) => {
  try {
    const { htmlContent, jobDescription } = req.body;
    const apiKey = req.headers['x-gemini-key'] || req.body.apiKey || process.env.GEMINI_API_KEY;
    const model = req.headers['x-gemini-model'] || req.body.model || process.env.GEMINI_MODEL || 'gemini-2.5-flash';

    if (!htmlContent) {
      return res.status(400).json({ error: 'No HTML content provided' });
    }
    if (!apiKey) {
      return res.status(401).json({ error: 'Gemini API Key is missing. Please provide it in settings or server environment.' });
    }

    const atsResult = await geminiService.checkAtsCompatibility(htmlContent, jobDescription, apiKey, model);
    res.json(atsResult);
  } catch (error) {
    console.error('ATS evaluation error:', error);
    res.status(500).json({ error: error.message || 'An error occurred during ATS evaluation.' });
  }
});

// 6. Scrape Job Description from URL
app.post('/api/scrape-jd', async (req, res) => {
  try {
    const { url } = req.body;
    const apiKey = req.headers['x-gemini-key'] || req.body.apiKey || process.env.GEMINI_API_KEY;
    const model = req.headers['x-gemini-model'] || req.body.model || process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    if (!url) {
      return res.status(400).json({ error: 'No URL provided' });
    }
    const text = await scraperService.scrapeJobDescription(url, apiKey, model);
    res.json({ jobDescription: text });
  } catch (error) {
    console.error('Scraping error:', error);
    res.status(500).json({ error: error.message || 'Failed to scrape job description.' });
  }
});

// 6.5. Generate tailored cover letter
app.post('/api/cover-letter', async (req, res) => {
  try {
    const { profile, jobDescription } = req.body;
    const apiKey = req.headers['x-gemini-key'] || req.body.apiKey || process.env.GEMINI_API_KEY;
    const model = req.headers['x-gemini-model'] || req.body.model || process.env.GEMINI_MODEL || 'gemini-2.5-flash';

    if (!jobDescription) {
      return res.status(400).json({ error: 'Missing jobDescription' });
    }
    if (!apiKey) {
      return res.status(401).json({ error: 'Gemini API Key is missing. Please configure it in settings.' });
    }

    let activeProfile = profile;
    if (!activeProfile) {
      if (useMongo) {
        activeProfile = await Profile.findOne({ userId: 'default', isActive: true });
        if (!activeProfile) {
          activeProfile = await Profile.findOne({ userId: 'default' });
        }
      }
      if (!activeProfile) {
        const profiles = getLocalProfiles();
        activeProfile = profiles.find(p => p.isActive) || profiles[0] || sampleProfile;
      }
    }

    const coverLetterResult = await geminiService.generateCoverLetter(activeProfile, jobDescription, apiKey, model);
    res.json(coverLetterResult);
  } catch (error) {
    console.error('Cover letter generation failed:', error);
    res.status(500).json({ error: error.message || 'An error occurred during cover letter generation.' });
  }
});

// 7. Align/Tailor Resume HTML to Job Description
app.post('/api/align-resume', async (req, res) => {
  try {
    const { htmlContent, jobDescription } = req.body;
    const apiKey = req.headers['x-gemini-key'] || req.body.apiKey || process.env.GEMINI_API_KEY;
    const model = req.headers['x-gemini-model'] || req.body.model || process.env.GEMINI_MODEL || 'gemini-2.5-flash';

    if (!htmlContent || !jobDescription) {
      return res.status(400).json({ error: 'Missing htmlContent or jobDescription' });
    }
    if (!apiKey) {
      return res.status(401).json({ error: 'Gemini API Key is missing. Please configure it in settings.' });
    }

    const tailoredHtml = await geminiService.alignResumeToJobDescription(htmlContent, jobDescription, apiKey, model);
    res.json({ tailoredHtml });
  } catch (error) {
    console.error('Tailoring error:', error);
    res.status(500).json({ error: error.message || 'Failed to tailor resume.' });
  }
});

// Start listening
app.listen(PORT, () => {
  console.log(`Resume Cloner backend running on http://localhost:${PORT}`);
});
