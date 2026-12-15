import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { JobViewDialogComponent } from './job-view-dialog.component';
import { ViewJobDialogData } from '../../core/models/interface/dialog-models';
import { JobApplicationItem } from '../../core/models/interface/job-application.models';
import { AttachedDocument } from '../../core/models/interface/profile.models';
import { ApplicationStatus } from '../../core/models/enums/shared.enums';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { DialogHelperService } from '../../core/services/dialog-helper.service';

describe('JobViewDialogComponent', () => {
  let component: JobViewDialogComponent;
  let fixture: ComponentFixture<JobViewDialogComponent>;
  let mockDialogRef: jasmine.SpyObj<MatDialogRef<JobViewDialogComponent>>;

  const mockJobApplication: JobApplicationItem = {
    id: '1',
    companyName: 'Test Company',
    position: 'Software Engineer',
    status: ApplicationStatus.Applied,
    applicationDate: new Date('2024-01-15'),
    jobLink: 'https://example.com/job',
    notes: 'Test notes',
    resumeId: 'resume-1',
    resumeFileName: 'MyCV-2026.pdf',
    resumeFileType: 'application/pdf',
    resumeFileSize: 54321
  };

  const mockDialogData: ViewJobDialogData = {
    jobApplication: mockJobApplication
  };

  beforeEach(async () => {
    const dialogRefSpy = jasmine.createSpyObj('MatDialogRef', ['close']);

    await TestBed.configureTestingModule({
      imports: [JobViewDialogComponent, NoopAnimationsModule],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: mockDialogData },
        { provide: MatDialogRef, useValue: dialogRefSpy },
        // Only used by "Edit Application"; the real one pulls in ApiService -> HttpClient.
        { provide: DialogHelperService, useValue: jasmine.createSpyObj('DialogHelperService', ['openEditApplicationDialog']) }
      ]
    }).compileComponents();

    mockDialogRef = TestBed.inject(MatDialogRef) as jasmine.SpyObj<MatDialogRef<JobViewDialogComponent>>;
    fixture = TestBed.createComponent(JobViewDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with job application data', () => {
    expect(component.jobApplication).toEqual(mockJobApplication);
  });

  it('should close dialog when closeDialog is called', () => {
    component.closeDialog();
    expect(mockDialogRef.close).toHaveBeenCalled();
  });

  it('should display job application details', () => {
    const compiled = fixture.nativeElement;
    expect(compiled.textContent).toContain('Test Company');
    expect(compiled.textContent).toContain('Software Engineer');
  });

  it('should display the resume file name from resumeFileName, not a hardcoded placeholder', () => {
    const compiled = fixture.nativeElement;
    expect(compiled.textContent).toContain('MyCV-2026.pdf');
    expect(compiled.textContent).not.toContain('Resume.pdf');
  });

  describe('documents used', () => {
    const attached = (overrides: Partial<AttachedDocument>): AttachedDocument => ({
      id: 'att-' + overrides.resumeId,
      resumeId: 'r',
      fileName: 'file.pdf',
      fileSize: 1024,
      fileType: 'application/pdf',
      documentType: 'Other',
      documentUrl: 'http://example.com/file.pdf',
      uploadedAt: new Date('2026-01-01'),
      ...overrides
    });

    const renderWith = (application: JobApplicationItem): HTMLElement => {
      component.jobApplication = application;
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };

    const cards = (root: HTMLElement): HTMLElement[] =>
      Array.from(root.querySelectorAll<HTMLElement>('.job-view-document-card'));

    const cardSummary = (card: HTMLElement) => ({
      name: card.querySelector('.job-view-document-name')!.textContent!.trim(),
      type: card.querySelector('app-document-type-chip .document-type-label')?.textContent?.trim()
    });

    it('should list the resume, cover letter and other documents, each with its type chip', () => {
      const root = renderWith({
        ...mockJobApplication,
        coverLetter: attached({ resumeId: 'cl', fileName: 'Letter.pdf', documentType: 'CoverLetter' }),
        otherDocuments: [
          attached({ resumeId: 'c1', fileName: 'AWS.pdf', documentType: 'Certificate' }),
          attached({ resumeId: 'o1', fileName: 'Portfolio.pdf', documentType: 'Other' })
        ]
      });

      expect(cards(root).map(cardSummary)).toEqual([
        { name: 'MyCV-2026.pdf', type: 'Resume' },
        { name: 'Letter.pdf', type: 'Cover Letter' },
        { name: 'AWS.pdf', type: 'Certificate' },
        { name: 'Portfolio.pdf', type: 'Other' }
      ]);
    });

    it('should show the section for a cover letter alone, when the application has no resume', () => {
      const root = renderWith({
        ...mockJobApplication,
        resumeId: undefined,
        resumeFileName: undefined,
        resumeFileType: undefined,
        resumeFileSize: undefined,
        coverLetter: attached({ resumeId: 'cl', fileName: 'Letter.pdf', documentType: 'CoverLetter' })
      });

      expect(cards(root).map(cardSummary)).toEqual([{ name: 'Letter.pdf', type: 'Cover Letter' }]);
    });

    it('should hide the section entirely when the application has no documents', () => {
      const root = renderWith({
        ...mockJobApplication,
        resumeId: undefined,
        resumeFileName: undefined,
        resumeFileType: undefined,
        resumeFileSize: undefined
      });

      expect(cards(root).length).toBe(0);
      expect(root.textContent).not.toContain('DOCUMENTS USED');
    });

    it('should title the section "DOCUMENTS USED" since it can list more than one document', () => {
      const root = renderWith(mockJobApplication);
      expect(root.textContent).toContain('DOCUMENTS USED');
    });

    it('should show a readable file type in the card meta, not the raw MIME type', () => {
      const root = renderWith(mockJobApplication);
      const meta = root.querySelector('.job-view-document-meta')!.textContent!;

      expect(meta).toContain('PDF');
      expect(meta).not.toContain('application/pdf');
    });
  });
});

// Separate TestBed: these tests need dialog data carrying an onEditSuccess callback, which the
// suite above deliberately doesn't provide.
describe('JobViewDialogComponent – editing from the view dialog', () => {
  let component: JobViewDialogComponent;
  let mockDialogHelper: jasmine.SpyObj<DialogHelperService>;
  let onEditSuccess: jasmine.Spy;

  const jobApplication: JobApplicationItem = {
    id: '1',
    companyName: 'Test Company',
    position: 'Software Engineer',
    status: ApplicationStatus.Applied
  };

  beforeEach(async () => {
    onEditSuccess = jasmine.createSpy('onEditSuccess');

    await TestBed.configureTestingModule({
      imports: [JobViewDialogComponent, NoopAnimationsModule],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: { jobApplication, onEditSuccess } },
        { provide: MatDialogRef, useValue: jasmine.createSpyObj('MatDialogRef', ['close']) },
        { provide: DialogHelperService, useValue: jasmine.createSpyObj('DialogHelperService', ['openEditApplicationDialog']) }
      ]
    }).compileComponents();

    mockDialogHelper = TestBed.inject(DialogHelperService) as jasmine.SpyObj<DialogHelperService>;
    const fixture = TestBed.createComponent(JobViewDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should run the caller\'s onEditSuccess after an edit started from the view dialog succeeds, so the list reloads', () => {
    component.editJobApplication();

    expect(mockDialogHelper.openEditApplicationDialog).toHaveBeenCalledWith(jobApplication, jasmine.any(Function));
    const onSuccessPassedToEdit = mockDialogHelper.openEditApplicationDialog.calls.mostRecent().args[1];
    onSuccessPassedToEdit();

    expect(onEditSuccess).toHaveBeenCalled();
  });
});
