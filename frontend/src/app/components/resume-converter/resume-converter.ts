import { Component, OnInit, inject, signal, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ResumeService } from '../../services/resume.service';
import { compileModernMinimalist, compileTwoColumnSlate, compileCreativeIndigo, compileClassicExecutive } from './templates';

@Component({
  selector: 'app-resume-converter',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './resume-converter.html',
  styleUrl: './resume-converter.css'
})
export class ResumeConverterComponent implements OnInit {
  private resumeService = inject(ResumeService);

  @ViewChild('previewIframe', { static: false }) iframeElement!: ElementRef<HTMLIFrameElement>;

  // Component state signals
  profile: any = null;
  loadingProfile = signal<boolean>(true);
  converting = signal<boolean>(false);
  downloadingPdf = signal<boolean>(false);
  
  // ATS Drawer signals
  showAtsDrawer = signal<boolean>(false);
  runningAts = signal<boolean>(false);
  atsResult = signal<any>(null);
  atsError = signal<string>('');
  jdInput = signal<string>('');
  
  // Job URL Scrape signals
  scrapingJd = signal<boolean>(false);
  jdUrlInput = signal<string>('');
  atsSourceTab = signal<'text' | 'url'>('text');

  // Tailoring Modal signals
  tailoringResume = signal<boolean>(false);
  showTailorModal = signal<boolean>(false);
  
  // File details
  selectedFile: File | null = null;
  dragOver = signal<boolean>(false);
  fileError = signal<string>('');

  // Conversion output
  convertedHtml = signal<string>('');
  styleNotes = signal<string>('');
  errorMessage = signal<string>('');

  // Sizing & styling sliders
  sliderFontSize = signal<number>(11);
  sliderLineHeight = signal<number>(1.4);
  sliderSectionGap = signal<number>(12);
  sliderMargin = signal<number>(15);
  themeColor = signal<string>('#3b82f6');
  selectedTemplate = signal<string>('ai_cloned');

  // Backups for switching layouts
  rawClonedHtml = '';
  restructuredData: any = null;

  // Workspace controls
  activeTab = signal<'preview' | 'html'>('preview');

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
        console.error('Failed to load profile for conversion:', err);
        this.loadingProfile.set(false);
      }
    });
  }

  // --- Drag and Drop Handlers ---
  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.dragOver.set(true);
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.dragOver.set(false);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.dragOver.set(false);
    this.fileError.set('');

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.handleFileSelection(files[0]);
    }
  }

  onFileSelected(event: Event) {
    this.fileError.set('');
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.handleFileSelection(input.files[0]);
    }
  }

  private handleFileSelection(file: File) {
    const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    if (ext !== '.pdf' && ext !== '.docx' && ext !== '.txt') {
      this.fileError.set('Unsupported file format. Please upload .pdf, .docx, or .txt files.');
      this.selectedFile = null;
      return;
    }
    this.selectedFile = file;
  }

  removeSelectedFile() {
    this.selectedFile = null;
    this.fileError.set('');
    this.errorMessage.set('');
  }

  // --- Resume Morph Trigger ---
  morphResume() {
    if (!this.selectedFile) return;

    this.converting.set(true);
    this.errorMessage.set('');
    this.convertedHtml.set('');

    this.resumeService.convertResume(this.selectedFile, this.profile).subscribe({
      next: (res) => {
        this.converting.set(false);
        if (res && res.htmlContent) {
          this.rawClonedHtml = res.htmlContent;
          this.restructuredData = res.restructuredData;
          this.selectedTemplate.set('ai_cloned');
          this.convertedHtml.set(res.htmlContent);
          this.resumeService.lastGeneratedHtml.set(res.htmlContent);
          this.styleNotes.set(res.styleNotes || '');
          
          // Allow render cycle to complete and update the iframe
          setTimeout(() => this.updateIframeContent(res.htmlContent), 100);
        } else {
          this.errorMessage.set('The server did not return a valid layout. Please verify details.');
        }
      },
      error: (err) => {
        console.error('Morphing error:', err);
        this.converting.set(false);
        this.errorMessage.set(err.error?.error || err.message || 'An error occurred during resume conversion.');
      }
    });
  }

  // --- Iframe Sandbox Management ---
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
      
      // Inject CSS variables
      const root = iframeDoc.documentElement;
      root.style.setProperty('--resume-font-size', `${this.sliderFontSize()}px`);
      root.style.setProperty('--resume-line-height', `${this.sliderLineHeight()}`);
      root.style.setProperty('--resume-section-gap', `${this.sliderSectionGap()}px`);
      root.style.setProperty('--resume-margin', `${this.sliderMargin()}mm`);
      root.style.setProperty('--resume-color-primary', this.themeColor());
      
      // Inject standard styling adjustments to hide scrollbars inside preview and add spacing
      const style = iframeDoc.createElement('style');
      style.textContent = `
        body { 
          padding: 10px; 
          min-height: 100vh;
        }
        /* Highlight sections hovered during custom visual editing */
        [contenteditable="true"]:hover {
          outline: 1.5px dashed #8b5cf6 !important;
          background-color: rgba(139, 92, 246, 0.04) !important;
        }
        [contenteditable="true"]:focus {
          outline: 2px solid #8b5cf6 !important;
          background-color: rgba(139, 92, 246, 0.08) !important;
        }
      `;
      iframeDoc.head.appendChild(style);

      // Listen for click/input changes inside the iframe to sync HTML back if they toggle tabs
      iframeDoc.body.addEventListener('input', () => {
        // Grab updated html content from doc
        const currentHtml = iframeDoc.documentElement.outerHTML;
        this.convertedHtml.set(currentHtml);
        this.resumeService.lastGeneratedHtml.set(currentHtml);
      });
    }
  }

  // Sync content if editing raw HTML code
  onHtmlCodeChange() {
    this.updateIframeContent(this.convertedHtml());
    this.resumeService.lastGeneratedHtml.set(this.convertedHtml());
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

  // Toggle editor tabs
  switchTab(tab: 'preview' | 'html') {
    this.activeTab.set(tab);
    if (tab === 'preview') {
      // Refresh iframe content with current code editor state
      setTimeout(() => this.updateIframeContent(this.convertedHtml()), 100);
    } else {
      // Read current iframe state to populate code editor
      if (this.iframeElement) {
        const iframe = this.iframeElement.nativeElement;
        const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
        if (iframeDoc) {
          this.convertedHtml.set(iframeDoc.documentElement.outerHTML);
          this.resumeService.lastGeneratedHtml.set(iframeDoc.documentElement.outerHTML);
        }
      }
    }
  }

  // --- Download Final PDF ---
  downloadPdf() {
    let htmlToRender = this.convertedHtml();
    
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

    this.downloadingPdf.set(true);
    this.resumeService.exportPdf(htmlToRender).subscribe({
      next: (blob) => {
        this.downloadingPdf.set(false);
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${this.profile?.personalInfo?.fullName || 'My'}_Morph_Resume.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      },
      error: (err) => {
        console.error('Failed to export PDF:', err);
        this.downloadingPdf.set(false);
        alert('Failed to generate PDF. Please try again.');
      }
    });
  }

  // --- Spacing Styles Injection & Sync ---
  injectDynamicStyles(html: string): string {
    const variablesCss = `
      :root {
        --resume-font-size: ${this.sliderFontSize()}px;
        --resume-line-height: ${this.sliderLineHeight()};
        --resume-section-gap: ${this.sliderSectionGap()}px;
        --resume-margin: ${this.sliderMargin()}mm;
        --resume-color-primary: ${this.themeColor()};
      }
    `;
    const styleTag = `<style id="dynamic-resume-variables">${variablesCss}</style>`;
    if (html.includes('</head>')) {
      const cleanHtml = html.replace(/<style id="dynamic-resume-variables">[\s\S]*?<\/style>/, '');
      return cleanHtml.replace('</head>', `${styleTag}</head>`);
    }
    return `${styleTag}${html}`;
  }

  // --- Live Spacing and Template Customization ---
  onSliderChange() {
    if (!this.iframeElement) return;
    const iframe = this.iframeElement.nativeElement;
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (iframeDoc) {
      const root = iframeDoc.documentElement;
      root.style.setProperty('--resume-font-size', `${this.sliderFontSize()}px`);
      root.style.setProperty('--resume-line-height', `${this.sliderLineHeight()}`);
      root.style.setProperty('--resume-section-gap', `${this.sliderSectionGap()}px`);
      root.style.setProperty('--resume-margin', `${this.sliderMargin()}mm`);
      root.style.setProperty('--resume-color-primary', this.themeColor());

      // Update the head style tag in iframe so it is serialized
      let styleTag = iframeDoc.getElementById('dynamic-resume-variables');
      const variablesCss = `
        :root {
          --resume-font-size: ${this.sliderFontSize()}px;
          --resume-line-height: ${this.sliderLineHeight()};
          --resume-section-gap: ${this.sliderSectionGap()}px;
          --resume-margin: ${this.sliderMargin()}mm;
          --resume-color-primary: ${this.themeColor()};
        }
      `;
      if (styleTag) {
        styleTag.textContent = variablesCss;
      } else {
        styleTag = iframeDoc.createElement('style');
        styleTag.id = 'dynamic-resume-variables';
        styleTag.textContent = variablesCss;
        iframeDoc.head.appendChild(styleTag);
      }
      
      const currentHtml = iframeDoc.documentElement.outerHTML;
      this.convertedHtml.set(currentHtml);
      this.resumeService.lastGeneratedHtml.set(currentHtml);
    }
  }

  selectTemplate(templateId: string) {
    this.selectedTemplate.set(templateId);
    let html = '';
    const activeData = this.restructuredData || this.profile;
    
    if (!activeData) {
      alert('Please save your profile data first or morph a resume to populate templates!');
      return;
    }
    
    try {
      if (templateId === 'ai_cloned') {
        html = this.rawClonedHtml || '<h3>Please morph a resume first to see AI dynamic cloning.</h3>';
      } else if (templateId === 'modern_minimal') {
        html = compileModernMinimalist(activeData, this.themeColor());
      } else if (templateId === 'two_column') {
        html = compileTwoColumnSlate(activeData, this.themeColor());
      } else if (templateId === 'creative_indigo') {
        html = compileCreativeIndigo(activeData, this.themeColor());
      } else if (templateId === 'classic_executive') {
        html = compileClassicExecutive(activeData, this.themeColor());
      }
    } catch (err) {
      console.error('Template compilation failed:', err);
      alert('Failed to compile template due to invalid formatting of profile fields.');
      return;
    }
    
    const styledHtml = this.injectDynamicStyles(html);
    this.convertedHtml.set(styledHtml);
    this.resumeService.lastGeneratedHtml.set(styledHtml);
    
    setTimeout(() => {
      this.updateIframeContent(styledHtml);
    }, 100);
  }

  // --- Auto-Squeeze Solver Algorithm ---
  autoSqueezeToSinglePage() {
    if (!this.iframeElement) return;
    const iframe = this.iframeElement.nativeElement;
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) return;

    // A4 height in pixels is approx 1123px at standard DPI. We want the content height to fit within this sheet.
    const maxA4Height = 1123;
    
    // Initial parameter state
    let fSize = 12.0;
    let lHeight = 1.45;
    let sGap = 14;
    let pMargin = 20;

    // Apply starting parameters
    const root = iframeDoc.documentElement;
    const apply = () => {
      root.style.setProperty('--resume-font-size', `${fSize}px`);
      root.style.setProperty('--resume-line-height', `${lHeight}`);
      root.style.setProperty('--resume-section-gap', `${sGap}px`);
      root.style.setProperty('--resume-margin', `${pMargin}mm`);
    };

    apply();

    // Check height
    let currentHeight = iframeDoc.body.scrollHeight;
    let iterations = 0;
    const maxIterations = 20;

    // Squeeze loop: reduce font-size, gaps, line-height, and margins incrementally until it fits!
    while (currentHeight > maxA4Height && iterations < maxIterations) {
      if (fSize > 9.5) {
        fSize -= 0.5;
      } else if (sGap > 5) {
        sGap -= 1;
      } else if (pMargin > 8) {
        pMargin -= 1;
      } else if (lHeight > 1.15) {
        lHeight -= 0.05;
      } else {
        break;
      }

      apply();
      currentHeight = iframeDoc.body.scrollHeight;
      iterations++;
    }

    // Sync variables back to Angular signals so UI sliders are aligned
    this.sliderFontSize.set(fSize);
    this.sliderLineHeight.set(parseFloat(lHeight.toFixed(2)));
    this.sliderSectionGap.set(sGap);
    this.sliderMargin.set(pMargin);

    // Sync final visual HTML string (ensuring variables style tag is injected)
    const finalHtml = this.injectDynamicStyles(iframeDoc.documentElement.outerHTML);
    this.convertedHtml.set(finalHtml);
    this.resumeService.lastGeneratedHtml.set(finalHtml);

    // Alert completion
    if (currentHeight <= maxA4Height) {
      alert(`Successfully optimized layout! Your resume has been compressed to fit on exactly 1 page.`);
    } else {
      alert(`Spacing has been squeezed to the absolute minimum limit. Please consider shortening text content if it still exceeds one page.`);
    }
  }

  // --- Inline ATS Optimizer Drawer ---
  openAtsDrawer() {
    this.showAtsDrawer.set(true);
    this.atsError.set('');
  }

  closeAtsDrawer() {
    this.showAtsDrawer.set(false);
  }

  runAtsDiagnostic() {
    let htmlContent = this.convertedHtml();
    
    // Read final state of the iframe before checking ATS
    if (this.iframeElement) {
      const iframe = this.iframeElement.nativeElement;
      const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
      if (iframeDoc) {
        htmlContent = iframeDoc.documentElement.outerHTML;
      }
    }

    if (!htmlContent) {
      this.atsError.set('No converted resume found. Please morph a resume first.');
      return;
    }

    this.runningAts.set(true);
    this.atsError.set('');
    this.atsResult.set(null);

    this.resumeService.checkAts(htmlContent, this.jdInput()).subscribe({
      next: (res) => {
        this.runningAts.set(false);
        if (res && typeof res.atsScore === 'number') {
          this.atsResult.set(res);
        } else {
          this.atsError.set('The server returned an invalid analysis. Please try again.');
        }
      },
      error: (err) => {
        console.error('ATS diagnostic check failed:', err);
        this.runningAts.set(false);
        this.atsError.set(err.error?.error || err.message || 'An error occurred during the ATS diagnostic.');
      }
    });
  }

  applyRephrasing(original: string, improved: string) {
    if (!this.iframeElement) return;
    const iframe = this.iframeElement.nativeElement;
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) return;
    
    const cleanOriginal = original.trim().replace(/\s+/g, ' ');
    let replaced = false;

    // DOM walker to search and replace text inline safely
    const walk = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.nodeValue || '';
        const cleanText = text.trim().replace(/\s+/g, ' ');
        if (cleanText.includes(cleanOriginal) || text.includes(original)) {
          node.nodeValue = text.replace(original, improved).replace(cleanOriginal, improved);
          replaced = true;
        }
      } else {
        for (let child of Array.from(node.childNodes)) {
          walk(child);
        }
      }
    };

    walk(iframeDoc.body);

    if (replaced) {
      const currentHtml = this.injectDynamicStyles(iframeDoc.documentElement.outerHTML);
      this.convertedHtml.set(currentHtml);
      this.resumeService.lastGeneratedHtml.set(currentHtml);
      
      // Update iframe body with the new serialized html
      setTimeout(() => this.updateIframeContent(currentHtml), 50);
      alert('Rephrased text applied successfully! Check your visual editor to review.');
    } else {
      alert('We could not find the exact text block in the resume to auto-apply. However, you can manually copy and paste the optimized text.');
    }
  }

  openTailorModal() {
    this.showTailorModal.set(true);
    this.atsError.set('');
  }

  closeTailorModal() {
    this.showTailorModal.set(false);
  }

  fetchScrapedJd(isForTailor: boolean = false) {
    const url = this.jdUrlInput().trim();
    if (!url) {
      alert('Please paste a valid Job URL.');
      return;
    }

    this.scrapingJd.set(true);
    this.atsError.set('');

    this.resumeService.scrapeJd(url).subscribe({
      next: (res) => {
        this.scrapingJd.set(false);
        if (res && res.jobDescription) {
          this.jdInput.set(res.jobDescription);
          this.atsSourceTab.set('text');
          alert('Job description successfully extracted from URL!');
        } else {
          this.atsError.set('Could not extract text from the URL. Please copy and paste manually.');
        }
      },
      error: (err) => {
        console.error('Failed to scrape Job URL:', err);
        this.scrapingJd.set(false);
        this.atsError.set(err.error?.error || err.message || 'An error occurred during URL scraping.');
      }
    });
  }

  autoTailorResume() {
    const jd = this.jdInput().trim();
    let htmlContent = this.convertedHtml();

    if (!htmlContent) {
      alert('Please morph a resume first.');
      return;
    }
    if (!jd) {
      alert('Please provide a target Job Description.');
      return;
    }

    // Read final state of the iframe before tailoring
    if (this.iframeElement) {
      const iframe = this.iframeElement.nativeElement;
      const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
      if (iframeDoc) {
        htmlContent = iframeDoc.documentElement.outerHTML;
      }
    }

    this.tailoringResume.set(true);
    this.atsError.set('');

    this.resumeService.alignResume(htmlContent, jd).subscribe({
      next: (res) => {
        this.tailoringResume.set(false);
        this.showTailorModal.set(false);
        if (res && res.tailoredHtml) {
          const finalHtml = this.injectDynamicStyles(res.tailoredHtml);
          this.convertedHtml.set(finalHtml);
          this.resumeService.lastGeneratedHtml.set(finalHtml);
          this.rawClonedHtml = finalHtml; // update backup
          
          setTimeout(() => this.updateIframeContent(finalHtml), 100);
          alert('Success! Your resume has been tailored and aligned with the Job Description. The experience bullets, summary, and skills list were updated.');
        } else {
          alert('Failed to tailor the resume. The server returned an empty result.');
        }
      },
      error: (err) => {
        console.error('Resume tailoring failed:', err);
        this.tailoringResume.set(false);
        alert(err.error?.error || err.message || 'An error occurred during resume tailoring.');
      }
    });
  }

  getScoreColorClass(score: number): string {
    if (score >= 80) return 'score-green';
    if (score >= 50) return 'score-yellow';
    return 'score-red';
  }
}
