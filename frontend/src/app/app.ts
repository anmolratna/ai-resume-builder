import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ResumeService } from './services/resume.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  protected resumeService = inject(ResumeService);

  title = 'ResuMorph AI';
  showSettings = signal<boolean>(false);
  apiKeyInput = '';
  geminiModelInput = '';

  ngOnInit() {
    // Sync the local input with whatever is in storage
    this.apiKeyInput = this.resumeService.getApiKey();
    this.geminiModelInput = this.resumeService.getGeminiModel();
  }

  toggleSettings() {
    this.showSettings.set(!this.showSettings());
    if (this.showSettings()) {
      this.apiKeyInput = this.resumeService.getApiKey();
      this.geminiModelInput = this.resumeService.getGeminiModel();
    }
  }

  saveApiKey() {
    this.resumeService.setApiKey(this.apiKeyInput.trim());
    this.resumeService.setGeminiModel(this.geminiModelInput.trim());
    this.showSettings.set(false);
  }
}
