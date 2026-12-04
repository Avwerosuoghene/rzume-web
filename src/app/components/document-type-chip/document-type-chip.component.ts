import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { DocumentHelper } from '../../core/helpers/document.helper';

// The small blue type label ("Resume", "Cover Letter", ...) shown next to a document wherever one
// is listed: the Add Job Application dialog's selected-document cards, the Documents tab, role
// cards, and the Application Details dialog. Renders nothing when the document has no type.
@Component({
  selector: 'app-document-type-chip',
  standalone: true,
  templateUrl: './document-type-chip.component.html',
  styleUrl: './document-type-chip.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DocumentTypeChipComponent {
  @Input() documentType?: string | null;

  get label(): string {
    return DocumentHelper.getDocumentTypeLabel(this.documentType);
  }
}
