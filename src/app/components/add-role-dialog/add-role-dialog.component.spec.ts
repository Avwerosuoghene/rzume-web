import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatAutocompleteHarness } from '@angular/material/autocomplete/testing';
import { of } from 'rxjs';
import { AddRoleDialogComponent } from './add-role-dialog.component';
import { DocumentHelperService } from '../../core/services/document-helper.service';
import { IndustryService } from '../../core/services/industry.service';
import { DialogCloseStatus } from '../../core/models/enums/dialog.enums';
import { Resume } from '../../core/models/interface/profile.models';
import { Industry } from '../../core/models/interface/industry.models';
import { Role } from '../../core/models/interface/role.models';
import { AddRoleDialogData } from '../../core/models/interface/dialog-models';

describe('AddRoleDialogComponent', () => {
  let component: AddRoleDialogComponent;
  let fixture: ComponentFixture<AddRoleDialogComponent>;
  let dialogRefSpy: jasmine.SpyObj<MatDialogRef<AddRoleDialogComponent>>;
  let documentHelperSpy: jasmine.SpyObj<DocumentHelperService>;
  let industryServiceSpy: jasmine.SpyObj<IndustryService>;
  let routerSpy: jasmine.SpyObj<Router>;
  let loader: HarnessLoader;

  const mockResume: Resume = {
    id: 'res-1',
    fileName: 'my-resume.pdf',
    uploadedAt: new Date('2026-01-01'),
    url: 'http://example.com/resume.pdf',
    fileType: 'application/pdf',
    documentType: 'Resume'
  };

  const mockResume2: Resume = {
    id: 'res-2',
    fileName: 'cover-letter.pdf',
    uploadedAt: new Date('2026-01-02'),
    url: 'http://example.com/cover.pdf',
    fileType: 'application/pdf',
    documentType: 'CoverLetter'
  };

  const mockIndustries: Industry[] = [
    { id: 1, name: 'Technology' },
    { id: 2, name: 'Healthcare' }
  ];

  const existingRole: Role = {
    id: 'role-1',
    title: 'Senior Backend Engineer',
    industryName: 'Technology',
    documents: [
      { id: 'rd-1', resumeId: 'res-1', fileName: 'my-resume.pdf', fileSize: 100, fileType: 'application/pdf', documentType: 'Resume', documentUrl: 'x', uploadedAt: new Date() }
    ],
    createdAt: new Date(),
    updatedAt: new Date()
  };

  // Same type chip as the Add Job Application dialog's selected-document cards.
  function selectedCardTypes(): string[] {
    fixture.detectChanges();
    const cards: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.selected-documents .document-card'));
    return cards.map(card => card.querySelector('.document-type-label')?.textContent?.trim() ?? '');
  }

  function setupComponent(dialogData: AddRoleDialogData) {
    dialogRefSpy = jasmine.createSpyObj('MatDialogRef', ['close']);
    documentHelperSpy = jasmine.createSpyObj(
      'DocumentHelperService',
      ['getResumes', 'fetchResumes'],
      { resumes$: of([mockResume, mockResume2]) }
    );
    documentHelperSpy.getResumes.and.returnValue([mockResume, mockResume2]);
    industryServiceSpy = jasmine.createSpyObj('IndustryService', ['getIndustries']);
    industryServiceSpy.getIndustries.and.returnValue(of({ success: true, statusCode: 200, message: 'ok', data: mockIndustries }));
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    TestBed.configureTestingModule({
      imports: [AddRoleDialogComponent, NoopAnimationsModule],
      providers: [
        { provide: MatDialogRef, useValue: dialogRefSpy },
        { provide: MAT_DIALOG_DATA, useValue: dialogData },
        { provide: DocumentHelperService, useValue: documentHelperSpy },
        { provide: IndustryService, useValue: industryServiceSpy },
        { provide: Router, useValue: routerSpy }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();

    fixture = TestBed.createComponent(AddRoleDialogComponent);
    component = fixture.componentInstance;
    loader = TestbedHarnessEnvironment.loader(fixture);
  }

  describe('create mode', () => {
    beforeEach(() => {
      setupComponent({});
      fixture.detectChanges();
    });

    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should load industries on init', () => {
      expect(component.industries).toEqual(mockIndustries);
    });

    it('should not fetch resumes on init when resumes already exist', () => {
      expect(documentHelperSpy.fetchResumes).not.toHaveBeenCalled();
    });

    it('should fetch resumes on init when none are already loaded', () => {
      TestBed.resetTestingModule();
      setupComponent({});
      documentHelperSpy.getResumes.and.returnValue([]);
      fixture.detectChanges();

      expect(documentHelperSpy.fetchResumes).toHaveBeenCalled();
    });

    it('should start with an invalid form and submit disabled', () => {
      expect(component.roleForm.invalid).toBe(true);
      expect(component.isSubmitDisabled).toBe(true);
    });

    it('should still disable submit when the form is valid but no documents are selected', () => {
      component.jobRoleControl.setValue('Software Engineer');
      component.industryControl.setValue('1');

      expect(component.roleForm.valid).toBe(true);
      expect(component.isSubmitDisabled).toBe(true);
    });

    it('should enable submit once the form is valid and at least one document is selected', () => {
      component.jobRoleControl.setValue('Software Engineer');
      component.industryControl.setValue('1');
      component.toggleDocument(mockResume);

      expect(component.isSubmitDisabled).toBe(false);
    });

    it('should use "Add Role" as the dialog title', () => {
      expect(component.dialogTitle).toBe('Add Role');
    });

    it('should use "Add Job Role" as the submit button text', () => {
      expect(component.submitButtonText).toBe('Add Job Role');
    });

    describe('document selection', () => {
      it('should select a document that is not yet selected', () => {
        component.toggleDocument(mockResume);
        expect(component.isDocumentSelected(mockResume.id)).toBe(true);
      });

      it('should deselect a document that is already selected', () => {
        component.toggleDocument(mockResume);
        component.toggleDocument(mockResume);
        expect(component.isDocumentSelected(mockResume.id)).toBe(false);
      });

      it('should allow selecting more than two documents (no cap client-side, matching the backend, which has none either)', () => {
        const thirdResume: Resume = { ...mockResume, id: 'res-3' };
        component.toggleDocument(mockResume);
        component.toggleDocument(mockResume2);
        component.toggleDocument(thirdResume);

        expect(component.selectedDocuments.length).toBe(3);
        expect(component.isDocumentSelected('res-3')).toBe(true);
      });

      it('should show each selected document\'s type chip on its card', () => {
        component.toggleDocument(mockResume);
        component.toggleDocument(mockResume2);

        expect(selectedCardTypes()).toEqual(['Resume', 'Cover Letter']);
      });

      it('should show no type chip for a selected document that has no type', () => {
        component.toggleDocument({ ...mockResume, id: 'res-untyped', documentType: null });

        expect(selectedCardTypes()).toEqual(['']);
      });

      it('should remove a document by index', () => {
        component.toggleDocument(mockResume);
        component.toggleDocument(mockResume2);

        component.removeDocument(0);

        expect(component.selectedDocuments).toEqual([mockResume2]);
      });
    });

    describe('search filtering', () => {
      it('should return all resumes when there is no search query', () => {
        expect(component.filteredResumes).toEqual([mockResume, mockResume2]);
      });

      it('should filter resumes by file name, case-insensitively', () => {
        component.documentSearchQuery = 'COVER';
        expect(component.filteredResumes).toEqual([mockResume2]);
      });
    });

    describe('dropdown', () => {
      it('should toggle the dropdown open and closed', () => {
        component.toggleDropdown();
        expect(component.isDropdownOpen).toBe(true);

        component.toggleDropdown();
        expect(component.isDropdownOpen).toBe(false);
      });

      it('should clear the search query when the dropdown closes', () => {
        component.toggleDropdown();
        component.documentSearchQuery = 'cover';

        component.toggleDropdown();

        expect(component.documentSearchQuery).toBe('');
      });

      it('should close the dropdown and clear the query via closeDropdown()', () => {
        component.toggleDropdown();
        component.documentSearchQuery = 'cover';

        component.closeDropdown();

        expect(component.isDropdownOpen).toBe(false);
        expect(component.documentSearchQuery).toBe('');
      });
    });

    describe('onSubmit', () => {
      it('should not close the dialog when the form is invalid', () => {
        component.onSubmit();
        expect(dialogRefSpy.close).not.toHaveBeenCalled();
      });

      it('should not close the dialog when no documents are selected', () => {
        component.jobRoleControl.setValue('Software Engineer');
        component.industryControl.setValue('1');

        component.onSubmit();

        expect(dialogRefSpy.close).not.toHaveBeenCalled();
      });

      it('should close the dialog with a Submitted status and the built payload (backend contract: documentType removed from POST/PUT /roles document items — see backend-contract-sync)', () => {
        component.jobRoleControl.setValue('Software Engineer');
        component.industryControl.setValue('1');
        component.toggleDocument(mockResume);

        component.onSubmit();

        expect(dialogRefSpy.close).toHaveBeenCalledWith({
          status: DialogCloseStatus.Submitted,
          data: {
            title: 'Software Engineer',
            industryId: 1,
            documents: [{ resumeId: 'res-1' }]
          }
        });
      });
    });

    it('should close the dialog with a Cancelled status on cancel', () => {
      component.onCancel();
      expect(dialogRefSpy.close).toHaveBeenCalledWith({ status: DialogCloseStatus.Cancelled });
    });

    it('should navigate to the documents tab and close the dialog as cancelled', () => {
      component.navigateToDocumentsPage();

      expect(routerSpy.navigate).toHaveBeenCalledWith(
        ['/main/profile-management'],
        { queryParams: { tab: jasmine.any(String) } }
      );
      expect(dialogRefSpy.close).toHaveBeenCalledWith({ status: DialogCloseStatus.Cancelled });
    });

    it('should clean up subscriptions on destroy without throwing', () => {
      expect(() => component.ngOnDestroy()).not.toThrow();
    });

    describe('industry field — searchable Material autocomplete (was a native <select>, hard to scroll/search)', () => {
      // Array.prototype.find can't await an async predicate (it always sees a truthy Promise and
      // returns the first element) — resolve every option's text up front instead.
      async function findOptionByText(options: Awaited<ReturnType<MatAutocompleteHarness['getOptions']>>, text: string) {
        const texts = await Promise.all(options.map(o => o.getText()));
        const index = texts.indexOf(text);
        return options[index];
      }

      it('should render a Material autocomplete, not a native select', () => {
        expect(fixture.nativeElement.querySelector('select')).toBeNull();
        expect(fixture.nativeElement.querySelector('input.mat-mdc-autocomplete-trigger')).not.toBeNull();
      });

      it('should show every industry as an option when nothing has been typed', async () => {
        const autocomplete = await loader.getHarness(MatAutocompleteHarness);
        await autocomplete.focus();
        const options = await autocomplete.getOptions();

        expect(options).toHaveSize(mockIndustries.length);
      });

      it('should filter industries by typed text, case-insensitively', async () => {
        const autocomplete = await loader.getHarness(MatAutocompleteHarness);
        await autocomplete.enterText('health');
        const options = await autocomplete.getOptions();

        expect(options).toHaveSize(1);
        expect(await options[0].getText()).toBe('Healthcare');
      });

      it('should set industryControl to the selected industry\'s id when an option is chosen', async () => {
        const autocomplete = await loader.getHarness(MatAutocompleteHarness);
        await autocomplete.focus();
        const options = await autocomplete.getOptions();
        await (await findOptionByText(options, 'Healthcare')).click();

        expect(component.industryControl.value).toBe('2');
      });

      it('should display the selected industry\'s name in the input after selection', async () => {
        const autocomplete = await loader.getHarness(MatAutocompleteHarness);
        await autocomplete.focus();
        const options = await autocomplete.getOptions();
        await (await findOptionByText(options, 'Healthcare')).click();

        expect(await autocomplete.getValue()).toBe('Healthcare');
      });

      it('should show a required error when the field is left empty and blurred', () => {
        const input: HTMLInputElement = fixture.nativeElement.querySelector('.industry-field input');
        input.dispatchEvent(new Event('blur'));
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('mat-error')?.textContent).toContain('required');
      });
    });

    describe('UI parity with job-add-dialog (see ui-parity-fix diagnosis)', () => {
      it('should give the documents multiselect trigger a real layout (currently unstyled — no CSS for it exists anywhere in the app)', () => {
        const trigger = fixture.nativeElement.querySelector('.multiselect-trigger');
        expect(trigger).not.toBeNull();
        expect(getComputedStyle(trigger).display).toBe('flex');
      });

      it('should render the open documents panel via CDK Overlay, not nested inside the scrollable dialog content, so mat-dialog-content\'s overflow:auto cannot clip it (bug: user had to scroll the modal to see the options)', () => {
        component.toggleDropdown();
        fixture.detectChanges();

        const panelInsideDialog = fixture.nativeElement.querySelector('.multiselect-panel');
        const panelInOverlay = document.querySelector('.cdk-overlay-container .multiselect-panel');

        expect(panelInsideDialog).toBeNull();
        expect(panelInOverlay).not.toBeNull();
      });
    });
  });

  describe('edit mode', () => {
    beforeEach(() => {
      setupComponent({ isEditing: true, roleData: existingRole });
      fixture.detectChanges();
    });

    it('should pre-fill the job role field from the existing role', () => {
      expect(component.jobRoleControl.value).toBe('Senior Backend Engineer');
    });

    it('should pre-select the industry matching the role\'s industryName once industries load', () => {
      expect(component.industryControl.value).toBe('1');
    });

    it('should show the pre-selected industry\'s name in the autocomplete input', async () => {
      const autocomplete = await loader.getHarness(MatAutocompleteHarness);
      expect(await autocomplete.getValue()).toBe('Technology');
    });

    it('should pre-select the role\'s currently-attached documents once resumes load', () => {
      expect(component.selectedDocuments).toEqual([mockResume]);
    });

    it('should show the type chip on the role\'s pre-selected document cards', () => {
      expect(selectedCardTypes()).toEqual(['Resume']);
    });

    it('should use "Edit Role" as the dialog title', () => {
      expect(component.dialogTitle).toBe('Edit Role');
    });

    it('should use "Save" as the submit button text', () => {
      expect(component.submitButtonText).toBe('Save');
    });

    it('should start with a valid, submit-enabled form (pre-population satisfies all requirements)', () => {
      expect(component.roleForm.valid).toBe(true);
      expect(component.isSubmitDisabled).toBe(false);
    });

    it('should allow removing a pre-selected document', () => {
      component.removeDocument(0);
      expect(component.selectedDocuments).toEqual([]);
      expect(component.isSubmitDisabled).toBe(true);
    });

    it('should allow adding another document alongside the pre-selected one', () => {
      component.toggleDocument(mockResume2);
      expect(component.selectedDocuments).toEqual([mockResume, mockResume2]);
    });

    it('should close the dialog with a Submitted status and the same payload shape as create mode', () => {
      component.onSubmit();

      expect(dialogRefSpy.close).toHaveBeenCalledWith({
        status: DialogCloseStatus.Submitted,
        data: {
          title: 'Senior Backend Engineer',
          industryId: 1,
          documents: [{ resumeId: 'res-1' }]
        }
      });
    });

    it('should reflect edited field values in the submitted payload', () => {
      component.jobRoleControl.setValue('Staff Backend Engineer');
      component.industryControl.setValue('2');

      component.onSubmit();

      expect(dialogRefSpy.close).toHaveBeenCalledWith({
        status: DialogCloseStatus.Submitted,
        data: {
          title: 'Staff Backend Engineer',
          industryId: 2,
          documents: [{ resumeId: 'res-1' }]
        }
      });
    });
  });
});
