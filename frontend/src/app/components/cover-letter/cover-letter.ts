import { Component, OnInit, inject, signal, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ResumeService } from '../../services/resume.service';

@Component({
  selector: 'app-cover-letter',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cover-letter.html',
  styleUrl: './cover-letter.css'
})
export class CoverLetterComponent implements OnInit {
  private resumeService = inject(ResumeService);

  @ViewChild('previewIframe', { static: false }) iframeElement!: ElementRef<HTMLIFrameElement>;

  // Component state
  profile: any = null;
  loadingProfile = signal<boolean>(true);
  generating = signal<boolean>(false);
  coverLetterHtml = signal<string>('');
  errorMessage = signal<string>('');
  
  // Job Description Inputs
  jdInput = signal<string>('');
  jdUrlInput = signal<string>('');
  scrapingJd = signal<boolean>(false);
  downloading = signal<boolean>(false);

  ngOnInit() {
    this.loadProfile();
  }

  loadProfile() {
    this.loadingProfile.set(true);
    this.resumeService.getProfile().subscribe({
      next: (data) => {
        this.profile = data;
        this.loadingProfile.set(false);
      },
      error: (err) => {
        console.error('Failed to load profile for cover letter:', err);
        this.loadingProfile.set(false);
      }
    });
  }

  fetchScrapedJd() {
    const url = this.jdUrlInput().trim();
    if (!url) {
      alert('Please paste a valid Job URL.');
      return;
    }

    this.scrapingJd.set(true);
    this.errorMessage.set('');

    this.resumeService.scrapeJd(url).subscribe({
      next: (res) => {
        this.scrapingJd.set(false);
        if (res && res.jobDescription) {
          if (res.jobDescription.startsWith('ERROR:')) {
            alert(res.jobDescription.replace('ERROR:', '').trim());
          } else {
            this.jdInput.set(res.jobDescription);
            alert('Job description successfully extracted and structured by AI!');
          }
        } else {
          this.errorMessage.set('Could not extract text from the URL. Please copy and paste manually.');
        }
      },
      error: (err) => {
        console.error('Failed to scrape Job URL:', err);
        this.scrapingJd.set(false);
        this.errorMessage.set(err.error?.error || err.message || 'An error occurred during URL scraping.');
      }
    });
  }

  generateCoverLetter() {
    const jd = this.jdInput().trim();
    if (!jd) {
      alert('Please enter or scrape a Job Description first.');
      return;
    }

    this.generating.set(true);
    this.errorMessage.set('');
    this.coverLetterHtml.set('');

    this.resumeService.generateCoverLetter(this.profile, jd).subscribe({
      next: (res) => {
        this.generating.set(false);
        if (res && res.coverLetterHtml) {
          this.coverLetterHtml.set(res.coverLetterHtml);
          setTimeout(() => this.updateIframeContent(res.coverLetterHtml), 100);
        } else {
          this.errorMessage.set('Failed to generate cover letter. Please try again.');
        }
      },
      error: (err) => {
        console.error('Failed to generate cover letter:', err);
        this.generating.set(false);
        this.errorMessage.set(err.error?.error || err.message || 'An error occurred during cover letter generation.');
      }
    });
  }

  private updateIframeContent(html: string) {
    if (!this.iframeElement) return;

    const iframe = this.iframeElement.nativeElement;
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;

    if (iframeDoc) {
      iframeDoc.open();
      iframeDoc.write(html);
      iframeDoc.close();

      // Enable inline editing directly in the iframe
      iframeDoc.body.contentEditable = 'true';

      // Inject standard styling adjustments to highlight elements
      const style = iframeDoc.createElement('style');
      style.textContent = `
        [contenteditable="true"]:hover {
          outline: 1.5px dashed #8b5cf6 !important;
          background-color: rgba(139, 92, 246, 0.03) !important;
        }
        [contenteditable="true"]:focus {
          outline: 2px solid #8b5cf6 !important;
          background-color: rgba(139, 92, 246, 0.05) !important;
        }
      `;
      iframeDoc.head.appendChild(style);

      // Listen for click/input changes inside the iframe to sync HTML back
      iframeDoc.body.addEventListener('input', () => {
        const currentHtml = iframeDoc.documentElement.outerHTML;
        this.coverLetterHtml.set(currentHtml);
      });
    }
  }

  execFormat(command: string, value: string = '') {
    if (!this.iframeElement) return;
    const iframe = this.iframeElement.nativeElement;
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (iframeDoc) {
      iframe.contentWindow?.focus();
      iframeDoc.execCommand(command, false, value);
      
      // Trigger input event to sync edited HTML content
      const event = new Event('input', { bubbles: true });
      iframeDoc.body.dispatchEvent(event);
    }
  }

  insertLink() {
    const url = prompt('Enter the link URL (e.g. https://linkedin.com/in/username):');
    if (url) {
      this.execFormat('createLink', url);
    }
  }

  insertDate() {
    const dateStr = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    this.execFormat('insertText', dateStr);
  }

  insertSymbol(symbol: string) {
    this.execFormat('insertText', symbol);
  }

  changeCase(caseType: 'upper' | 'lower' | 'title') {
    if (!this.iframeElement) return;
    const iframe = this.iframeElement.nativeElement;
    const iframeWindow = iframe.contentWindow;
    const iframeDoc = iframe.contentDocument || iframeWindow?.document;
    if (iframeDoc && iframeWindow) {
      const selection = iframeWindow.getSelection();
      if (selection && selection.toString()) {
        let text = selection.toString();
        if (caseType === 'upper') {
          text = text.toUpperCase();
        } else if (caseType === 'lower') {
          text = text.toLowerCase();
        } else if (caseType === 'title') {
          text = text.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substring(1).toLowerCase());
        }
        iframeWindow.focus();
        iframeDoc.execCommand('insertText', false, text);
        
        // Trigger input event
        const event = new Event('input', { bubbles: true });
        iframeDoc.body.dispatchEvent(event);
      } else {
        alert('Please select some text inside the editor first to change its case!');
      }
    }
  }

  downloadPdf() {
    let htmlToRender = this.coverLetterHtml();
    
    // Read final state of the iframe before exporting
    if (this.iframeElement) {
      const iframe = this.iframeElement.nativeElement;
      const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
      if (iframeDoc) {
        // Remove contenteditable attribute before printing
        const cleanDoc = iframeDoc.documentElement.cloneNode(true) as HTMLElement;
        const body = cleanDoc.querySelector('body');
        if (body) {
          body.removeAttribute('contenteditable');
        }
        htmlToRender = cleanDoc.outerHTML;
      }
    }

    this.downloading.set(true);
    this.resumeService.exportPdf(htmlToRender).subscribe({
      next: (blob) => {
        this.downloading.set(false);
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${this.profile?.personalInfo?.fullName || 'My'}_Cover_Letter.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      },
      error: (err) => {
        console.error('Failed to export PDF:', err);
        this.downloading.set(false);
        alert('Failed to generate PDF. Please try again.');
      }
    });
  }
}
