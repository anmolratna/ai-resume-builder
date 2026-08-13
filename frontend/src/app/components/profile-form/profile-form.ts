import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ResumeService } from '../../services/resume.service';

interface PersonalInfo {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  github: string;
  [key: string]: string;
}

interface Experience {
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

interface Education {
  school: string;
  degree: string;
  location: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

interface Project {
  title: string;
  description: string;
  techStack: string;
  link: string;
}

interface Skills {
  languages: string;
  programmingLanguages: string;
  frameworks: string;
  databases: string;
  tools: string;
  aiMl: string;
  [key: string]: string;
}

interface UserProfile {
  _id?: string;
  profileId: string;
  profileName: string;
  isActive: boolean;
  personalInfo: PersonalInfo;
  summary: string;
  experience: Experience[];
  education: Education[];
  projects: Project[];
  skills: Skills;
  certifications: string[];
}

@Component({
  selector: 'app-profile-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile-form.html',
  styleUrl: './profile-form.css'
})
export class ProfileFormComponent implements OnInit {
  private resumeService = inject(ResumeService);

  // Component state signals
  loading = signal<boolean>(true);
  saving = signal<boolean>(false);
  saveMessage = signal<string>('');
  saveSuccess = signal<boolean>(true);

  // Form Model
  profile: UserProfile = {
    profileId: 'default',
    profileName: 'Default Profile',
    isActive: true,
    personalInfo: { fullName: '', email: '', phone: '', location: '', website: '', linkedin: '', github: '' },
    summary: '',
    experience: [],
    education: [],
    projects: [],
    skills: { languages: '', programmingLanguages: '', frameworks: '', databases: '', tools: '', aiMl: '' },
    certifications: []
  };

  // Dynamic Custom Fields State
  customHeaders: { key: string, value: string }[] = [];
  customSkills: { key: string, value: string }[] = [];

  // Profiles Management State
  profiles = signal<any[]>([]);
  newProfileName = '';

  ngOnInit() {
    this.loadProfiles();
  }

  loadProfiles(selectId?: string) {
    this.loading.set(true);
    this.resumeService.getProfiles().subscribe({
      next: (data) => {
        this.profiles.set(data || []);
        
        // Find which profile to select/display
        let targetProfile = null;
        if (selectId) {
          targetProfile = data.find(p => p.profileId === selectId || p._id === selectId);
        }
        if (!targetProfile) {
          targetProfile = data.find(p => p.isActive);
        }
        if (!targetProfile && data.length > 0) {
          targetProfile = data.find(p => p.profileId === 'default' || p._id === 'default') || data[0];
        }
        
        if (targetProfile) {
          this.applyProfileToForm(targetProfile);
        }
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load profiles:', err);
        this.loading.set(false);
      }
    });
  }

  applyProfileToForm(targetProfile: any) {
    this.profile = {
      ...this.profile,
      ...targetProfile,
      personalInfo: { fullName: '', email: '', phone: '', location: '', website: '', linkedin: '', github: '', ...(targetProfile.personalInfo || {}) },
      skills: { languages: '', programmingLanguages: '', frameworks: '', databases: '', tools: '', aiMl: '', ...(targetProfile.skills || {}) },
      experience: targetProfile.experience || [],
      education: targetProfile.education || [],
      projects: targetProfile.projects || [],
      certifications: targetProfile.certifications || []
    };

    // Map dynamic custom headers
    const standardHeaderKeys = ['fullName', 'email', 'phone', 'location', 'website', 'linkedin', 'github'];
    this.customHeaders = Object.entries(targetProfile.personalInfo || {})
      .filter(([k, _]) => !standardHeaderKeys.includes(k))
      .map(([k, v]) => ({ key: k, value: String(v) }));

    // Map dynamic custom skill categories
    const standardSkillKeys = ['languages', 'programmingLanguages', 'frameworks', 'databases', 'tools', 'aiMl'];
    this.customSkills = Object.entries(targetProfile.skills || {})
      .filter(([k, _]) => !standardSkillKeys.includes(k))
      .map(([k, v]) => ({ key: k, value: String(v) }));
  }

  selectProfile(profileId: string) {
    const target = this.profiles().find(p => p.profileId === profileId || p._id === profileId);
    if (target) {
      this.applyProfileToForm(target);
    }
  }

  toggleActiveProfile(profileId: string, event: Event) {
    event.stopPropagation();
    this.resumeService.activateProfile(profileId).subscribe({
      next: () => {
        this.loadProfiles(this.profile.profileId);
      },
      error: (err) => {
        console.error('Failed to activate profile:', err);
        alert('Failed to set active profile. Please try again.');
      }
    });
  }

  createNewProfile() {
    const name = this.newProfileName.trim();
    if (!name) {
      alert('Please enter a profile name.');
      return;
    }
    this.resumeService.createProfile(name).subscribe({
      next: (res) => {
        this.newProfileName = '';
        const newId = res.data?.profileId;
        this.loadProfiles(newId);
      },
      error: (err) => {
        console.error('Failed to create profile:', err);
        alert('Failed to create profile. Please try again.');
      }
    });
  }

  deleteProfile(profileId: string, event: Event) {
    event.stopPropagation();
    if (profileId === 'default') {
      alert('Cannot delete the default profile.');
      return;
    }
    if (!confirm('Are you sure you want to delete this profile? All specialized experience, projects, and skills inside it will be lost.')) {
      return;
    }
    this.resumeService.deleteProfile(profileId).subscribe({
      next: () => {
        const nextId = (this.profile.profileId === profileId || this.profile._id === profileId) ? 'default' : (this.profile.profileId || this.profile._id);
        this.loadProfiles(nextId);
      },
      error: (err) => {
        console.error('Failed to delete profile:', err);
        alert('Failed to delete profile. Please try again.');
      }
    });
  }

  saveProfile() {
    this.saving.set(true);
    this.saveMessage.set('');

    // Prepare personalInfo: keep standard keys, add custom ones
    const standardHeaderKeys = ['fullName', 'email', 'phone', 'location', 'website', 'linkedin', 'github'];
    const cleanedPersonalInfo: any = {};
    standardHeaderKeys.forEach(k => {
      cleanedPersonalInfo[k] = this.profile.personalInfo[k] || '';
    });
    this.customHeaders.forEach(ch => {
      if (ch.key.trim()) {
        cleanedPersonalInfo[ch.key.trim()] = ch.value || '';
      }
    });
    this.profile.personalInfo = cleanedPersonalInfo;

    // Prepare skills: keep standard keys, add custom ones
    const standardSkillKeys = ['languages', 'programmingLanguages', 'frameworks', 'databases', 'tools', 'aiMl'];
    const cleanedSkills: any = {};
    standardSkillKeys.forEach(k => {
      cleanedSkills[k] = this.profile.skills[k] || '';
    });
    this.customSkills.forEach(cs => {
      if (cs.key.trim()) {
        cleanedSkills[cs.key.trim()] = cs.value || '';
      }
    });
    this.profile.skills = cleanedSkills;

    this.resumeService.saveProfile(this.profile).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.saveSuccess.set(true);
        this.saveMessage.set('Profile saved successfully!');
        this.loadProfiles(this.profile.profileId);
        // Clear message after 3 seconds
        setTimeout(() => this.saveMessage.set(''), 3000);
      },
      error: (err) => {
        console.error('Failed to save profile:', err);
        this.saving.set(false);
        this.saveSuccess.set(false);
        this.saveMessage.set('Failed to save profile. Please try again.');
      }
    });
  }

  // --- Dynamic Field Helpers ---

  addCustomHeader() {
    this.customHeaders.push({ key: '', value: '' });
  }

  removeCustomHeader(index: number) {
    this.customHeaders.splice(index, 1);
  }

  addCustomSkill() {
    this.customSkills.push({ key: '', value: '' });
  }

  removeCustomSkill(index: number) {
    this.customSkills.splice(index, 1);
  }

  // --- Dynamic Form Adders/Removers ---

  addExperience() {
    this.profile.experience.push({
      company: '',
      role: '',
      location: '',
      startDate: '',
      endDate: '',
      bullets: ['']
    });
  }

  removeExperience(index: number) {
    this.profile.experience.splice(index, 1);
  }

  addExperienceBullet(expIndex: number) {
    this.profile.experience[expIndex].bullets.push('');
  }

  removeExperienceBullet(expIndex: number, bulletIndex: number) {
    this.profile.experience[expIndex].bullets.splice(bulletIndex, 1);
  }

  trackByFn(index: number, item: any) {
    return index;
  }

  addEducation() {
    this.profile.education.push({
      school: '',
      degree: '',
      location: '',
      startDate: '',
      endDate: '',
      bullets: ['']
    });
  }

  removeEducation(index: number) {
    this.profile.education.splice(index, 1);
  }

  addEducationBullet(eduIndex: number) {
    this.profile.education[eduIndex].bullets.push('');
  }

  removeEducationBullet(eduIndex: number, bulletIndex: number) {
    this.profile.education[eduIndex].bullets.splice(bulletIndex, 1);
  }

  addProject() {
    this.profile.projects.push({
      title: '',
      description: '',
      techStack: '',
      link: ''
    });
  }

  removeProject(index: number) {
    this.profile.projects.splice(index, 1);
  }

  addCertification() {
    this.profile.certifications.push('');
  }

  removeCertification(index: number) {
    this.profile.certifications.splice(index, 1);
  }

  // --- Drag and Drop & Reordering ---
  draggedIndex: number | null = null;
  draggedType: 'experience' | 'education' | 'projects' | null = null;
  dragOverIndex: number | null = null;

  onDragStart(index: number, type: 'experience' | 'education' | 'projects') {
    this.draggedIndex = index;
    this.draggedType = type;
  }

  onDragOver(event: DragEvent, index: number, type: 'experience' | 'education' | 'projects') {
    event.preventDefault(); // Required to allow drop
    if (this.draggedType === type) {
      this.dragOverIndex = index;
    }
  }

  onDragLeave() {
    this.dragOverIndex = null;
  }

  onDrop(targetIndex: number, type: 'experience' | 'education' | 'projects') {
    if (this.draggedIndex !== null && this.draggedType === type && this.draggedIndex !== targetIndex) {
      let array: any[] = [];
      if (type === 'experience') {
        array = this.profile.experience;
      } else if (type === 'education') {
        array = this.profile.education;
      } else if (type === 'projects') {
        array = this.profile.projects;
      }

      if (array && array.length) {
        const item = array[this.draggedIndex];
        array.splice(this.draggedIndex, 1);
        array.splice(targetIndex, 0, item);
      }
    }
    this.onDragEnd();
  }

  onDragEnd() {
    this.draggedIndex = null;
    this.draggedType = null;
    this.dragOverIndex = null;
  }

  moveItem(index: number, direction: 'up' | 'down', type: 'experience' | 'education' | 'projects') {
    let array: any[] = [];
    if (type === 'experience') {
      array = this.profile.experience;
    } else if (type === 'education') {
      array = this.profile.education;
    } else if (type === 'projects') {
      array = this.profile.projects;
    }

    if (!array || array.length <= 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= array.length) return;

    const item = array[index];
    array.splice(index, 1);
    array.splice(targetIndex, 0, item);
  }
}
