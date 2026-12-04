import { Component, Inject, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { AngularMaterialModules } from '../../core/modules/material-modules';
import { ViewJobDialogData } from '../../core/models/interface/dialog-models';
import { JobApplicationItem } from '../../core/models/interface/job-application.models';
import { DialogCloseStatus } from '../../core/models/enums/dialog.enums';
import { DialogHelperService } from '../../core/services/dialog-helper.service';
import { DocumentHelper } from '../../core/helpers/document.helper';
import { DOCUMENT_TYPES } from '../../core/models/constants/profile.constants';
import { DocumentTypeChipComponent } from '../document-type-chip/document-type-chip.component';

// One row in "Documents Used". The resume arrives as flat resumeFileName/Type/Size fields on the
// application (no nested object, and no type field: its slot is the type), while the cover letter
// and other documents arrive as AttachedDocuments that carry their own documentType.
export interface JobViewDocument {
  key: string;
  fileName: string;
  fileType?: string;
  fileSize?: number;
  documentType: string;
}

@Component({
  selector: 'app-job-view-dialog',
  standalone: true,
  imports: [CommonModule, AngularMaterialModules, DocumentTypeChipComponent],
  templateUrl: './job-view-dialog.component.html',
  styleUrl: './job-view-dialog.component.scss'
})
export class JobViewDialogComponent {
  jobApplication: JobApplicationItem;
  private dialogHelperService = inject(DialogHelperService);

  constructor(
    private dialogRef: MatDialogRef<JobViewDialogComponent>,
    @Inject(MAT_DIALOG_DATA) private viewJobDialogData: ViewJobDialogData
  ) {
    this.jobApplication = this.viewJobDialogData.jobApplication;
  }

  closeDialog(): void {
    const closeData = {
      status: DialogCloseStatus.Cancelled
    };
    this.dialogRef.close(closeData);
  }

  editJobApplication(): void {
    this.dialogRef.close();
    this.dialogHelperService.openEditApplicationDialog(
      this.jobApplication,
      () => {
        // Reload handled by dashboard's existing callback
      }
    );
  }

  get attachedDocuments(): JobViewDocument[] {
    const { resumeId, resumeFileName, resumeFileType, resumeFileSize, coverLetter, otherDocuments } = this.jobApplication;
    const documents: JobViewDocument[] = [];

    if (resumeFileName || resumeId) {
      documents.push({
        key: `resume-${resumeId ?? resumeFileName}`,
        fileName: resumeFileName || 'Resume.pdf',
        fileType: resumeFileType,
        fileSize: resumeFileSize,
        documentType: DOCUMENT_TYPES.RESUME
      });
    }

    for (const doc of [coverLetter, ...(otherDocuments ?? [])]) {
      if (!doc) continue;
      documents.push({
        key: doc.id,
        fileName: doc.fileName,
        fileType: doc.fileType,
        fileSize: doc.fileSize,
        documentType: doc.documentType
      });
    }

    return documents;
  }

  readableFileType(mimeType: string): string {
    return DocumentHelper.getReadableFileType(mimeType);
  }

  formatFileSize(bytes: number): string {
    return DocumentHelper.formatFileSize(bytes);
  }
}
