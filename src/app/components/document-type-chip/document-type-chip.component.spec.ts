import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DocumentTypeChipComponent } from './document-type-chip.component';
import { DOCUMENT_TYPES } from '../../core/models/constants/profile.constants';

describe('DocumentTypeChipComponent', () => {
  let fixture: ComponentFixture<DocumentTypeChipComponent>;

  const render = (documentType: string | null | undefined): HTMLElement | null => {
    fixture.componentRef.setInput('documentType', documentType);
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('.document-type-label');
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DocumentTypeChipComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(DocumentTypeChipComponent);
  });

  it('should show the readable label for each known document type', () => {
    expect(render(DOCUMENT_TYPES.RESUME)?.textContent?.trim()).toBe('Resume');
    expect(render(DOCUMENT_TYPES.COVER_LETTER)?.textContent?.trim()).toBe('Cover Letter');
    expect(render(DOCUMENT_TYPES.CERTIFICATE)?.textContent?.trim()).toBe('Certificate');
    expect(render(DOCUMENT_TYPES.OTHER)?.textContent?.trim()).toBe('Other');
  });

  it('should fall back to the raw value when the type is not one of the known types (the API accepts any string)', () => {
    expect(render('Portfolio')?.textContent?.trim()).toBe('Portfolio');
  });

  it('should render nothing when the document has no type', () => {
    expect(render(null)).toBeNull();
    expect(render(undefined)).toBeNull();
    expect(render('')).toBeNull();
  });
});
