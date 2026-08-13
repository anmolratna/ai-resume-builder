import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ResumeService } from '../../services/resume.service';

interface Checkpoint {
  name: string;
  passed: boolean;
  details: string;
}

interface KeywordMatch {
  keyword: string;
  found: boolean;
  suggestion?: string;
}

interface RephrasingSuggestion {
  originalText: string;
  improvedText: string;
  reason: string;
}

interface AtsResult {
  atsScore: number;
  checkpoints: Checkpoint[];
  keywordMatches: KeywordMatch[];
  rephrasingSuggestions: RephrasingSuggestion[];
}

@Component({
  selector: 'app-ats-checker',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ats-checker.html',
  styleUrl: './ats-checker.css'
})
export class AtsCheckerComponent implements OnInit {
  protected resumeService = inject(ResumeService);

  // Component states
  runningDiagnostic = signal<boolean>(false);
  errorMessage = signal<string>('');
  
  // Inputs
  jobDescription = signal<string>('');
  
  // Results
  atsResult = signal<AtsResult | null>(null);

  ngOnInit() {
    // Component initializes, reads the last generated resume from the service
  }

  runDiagnostic() {
    const htmlContent = this.resumeService.lastGeneratedHtml();
    if (!htmlContent) {
      this.errorMessage.set('No converted resume found. Please morph a resume first in the Resume Cloner tab.');
      return;
    }

    this.runningDiagnostic.set(true);
    this.errorMessage.set('');
    this.atsResult.set(null);

    this.resumeService.checkAts(htmlContent, this.jobDescription()).subscribe({
      next: (res) => {
        this.runningDiagnostic.set(false);
        if (res && typeof res.atsScore === 'number') {
          this.atsResult.set(res);
        } else {
          this.errorMessage.set('The server returned an invalid analysis. Please try again.');
        }
      },
      error: (err) => {
        console.error('ATS check failed:', err);
        this.runningDiagnostic.set(false);
        this.errorMessage.set(err.error?.error || err.message || 'An error occurred during the ATS diagnostic check.');
      }
    });
  }

  getScoreColorClass(score: number): string {
    if (score >= 80) return 'score-green';
    if (score >= 50) return 'score-yellow';
    return 'score-red';
  }
}
