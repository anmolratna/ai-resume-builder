const mongoose = require('mongoose');

const PersonalInfoSchema = new mongoose.Schema({
  fullName: { type: String, default: '' },
  email: { type: String, default: '' },
  phone: { type: String, default: '' },
  location: { type: String, default: '' },
  website: { type: String, default: '' },
  linkedin: { type: String, default: '' },
  github: { type: String, default: '' }
}, { _id: false, strict: false });

const ExperienceSchema = new mongoose.Schema({
  company: { type: String, default: '' },
  role: { type: String, default: '' },
  location: { type: String, default: '' },
  startDate: { type: String, default: '' },
  endDate: { type: String, default: '' },
  bullets: [{ type: String }]
}, { _id: false });

const EducationSchema = new mongoose.Schema({
  school: { type: String, default: '' },
  degree: { type: String, default: '' },
  location: { type: String, default: '' },
  startDate: { type: String, default: '' },
  endDate: { type: String, default: '' },
  bullets: [{ type: String }]
}, { _id: false });

const ProjectSchema = new mongoose.Schema({
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  techStack: { type: String, default: '' },
  link: { type: String, default: '' }
}, { _id: false });

const SkillsSchema = new mongoose.Schema({
  languages: { type: String, default: '' },
  programmingLanguages: { type: String, default: '' },
  frameworks: { type: String, default: '' },
  databases: { type: String, default: '' },
  tools: { type: String, default: '' },
  aiMl: { type: String, default: '' }
}, { _id: false, strict: false });

const ProfileSchema = new mongoose.Schema({
  userId: { type: String, default: 'default', index: true },
  profileId: { type: String, required: true, default: 'default' },
  profileName: { type: String, default: 'Default Profile' },
  isActive: { type: Boolean, default: false },
  personalInfo: { type: PersonalInfoSchema, default: () => ({}) },
  summary: { type: String, default: '' },
  experience: { type: [ExperienceSchema], default: [] },
  education: { type: [EducationSchema], default: [] },
  projects: { type: [ProjectSchema], default: [] },
  skills: { type: SkillsSchema, default: () => ({}) },
  certifications: [{ type: String }]
}, { timestamps: true });

// Compound unique index for user and profile id
ProfileSchema.index({ userId: 1, profileId: 1 }, { unique: true });

// Programmatically drop legacy index if it exists to prevent unique key violations
mongoose.connection.on('connected', async () => {
  try {
    const adminDb = mongoose.connection.db;
    const collections = await adminDb.listCollections({ name: 'profiles' }).toArray();
    if (collections.length > 0) {
      await adminDb.collection('profiles').dropIndex('userId_1');
      console.log('Successfully dropped legacy unique index userId_1');
    }
  } catch (error) {
    // Index might not exist, which is fine
  }
});

module.exports = mongoose.model('Profile', ProfileSchema);
