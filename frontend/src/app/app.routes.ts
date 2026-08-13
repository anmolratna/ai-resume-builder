import { Routes } from '@angular/router';
import { ProfileFormComponent } from './components/profile-form/profile-form';
import { ResumeConverterComponent } from './components/resume-converter/resume-converter';
import { AtsCheckerComponent } from './components/ats-checker/ats-checker';
import { CoverLetterComponent } from './components/cover-letter/cover-letter';

export const routes: Routes = [
  { path: 'profile', component: ProfileFormComponent },
  { path: 'convert', component: ResumeConverterComponent },
  { path: 'ats', component: AtsCheckerComponent },
  { path: 'cover-letter', component: CoverLetterComponent },
  { path: '', redirectTo: 'profile', pathMatch: 'full' }
];
