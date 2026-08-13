import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ResumeService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/api';
  
  // Signal to store Gemini API key in application state
  apiKey = signal<string>(localStorage.getItem('gemini_api_key') || '');

  // Signal to store preferred Gemini model name
  geminiModel = signal<string>(localStorage.getItem('gemini_model') || 'gemini-2.5-flash');

  // Signal to store the last generated/edited resume HTML for ATS analysis
  lastGeneratedHtml = signal<string>('');

  setApiKey(key: string) {
    this.apiKey.set(key);
    if (key) {
      localStorage.setItem('gemini_api_key', key);
    } else {
      localStorage.removeItem('gemini_api_key');
    }
  }

  getApiKey(): string {
    return this.apiKey();
  }

  setGeminiModel(model: string) {
    this.geminiModel.set(model);
    localStorage.setItem('gemini_model', model);
  }

  getGeminiModel(): string {
    return this.geminiModel();
  }

  private getHeaders(): HttpHeaders {
    let headers = new HttpHeaders();
    const key = this.getApiKey();
    if (key) {
      headers = headers.set('x-gemini-key', key);
    }
    const model = this.getGeminiModel();
    if (model) {
      headers = headers.set('x-gemini-model', model);
    }
    return headers;
  }

  // Get saved profile from backend
  getProfile(): Observable<any> {
    return this.http.get(`${this.apiUrl}/profile`);
  }

  // Save profile to backend
  saveProfile(profile: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/profile`, profile);
  }

  // Upload target resume and convert
  convertResume(file: File, profile: any): Observable<any> {
    const formData = new FormData();
    formData.append('targetResume', file);
    formData.append('profile', JSON.stringify(profile));
    
    const key = this.getApiKey();
    if (key) {
      formData.append('apiKey', key);
    }

    return this.http.post(`${this.apiUrl}/convert`, formData, {
      headers: this.getHeaders()
    });
  }

  // Generate PDF from HTML content
  exportPdf(htmlContent: string): Observable<Blob> {
    return this.http.post(`${this.apiUrl}/pdf`, { htmlContent }, {
      responseType: 'blob'
    });
  }

  // Evaluate ATS Score and suggest optimizations
  checkAts(htmlContent: string, jobDescription?: string): Observable<any> {
    const payload: any = { htmlContent };
    if (jobDescription) {
      payload.jobDescription = jobDescription;
    }
    const key = this.getApiKey();
    if (key) {
      payload.apiKey = key;
    }
    
    return this.http.post(`${this.apiUrl}/ats`, payload, {
      headers: this.getHeaders()
    });
  }

  // Scrape job description from URL
  scrapeJd(url: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/scrape-jd`, { url }, {
      headers: this.getHeaders()
    });
  }

  // Align / Tailor resume to JD
  alignResume(htmlContent: string, jobDescription: string): Observable<any> {
    const payload: any = { htmlContent, jobDescription };
    const key = this.getApiKey();
    if (key) {
      payload.apiKey = key;
    }
    return this.http.post(`${this.apiUrl}/align-resume`, payload, {
      headers: this.getHeaders()
    });
  }

  // Get all profiles list
  getProfiles(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/profiles`);
  }

  // Set active profile
  activateProfile(profileId: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/profile/activate`, { profileId });
  }

  // Create a new profile
  createProfile(profileName: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/profile/create`, { profileName });
  }

  // Delete a profile
  deleteProfile(profileId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/profile/${profileId}`);
  }

  // Generate cover letter
  generateCoverLetter(profile: any, jobDescription: string): Observable<any> {
    const payload: any = { profile, jobDescription };
    const key = this.getApiKey();
    if (key) {
      payload.apiKey = key;
    }
    return this.http.post(`${this.apiUrl}/cover-letter`, payload, {
      headers: this.getHeaders()
    });
  }
}
