import { IconStat } from "../enums";
import { JobApplicationItem } from "./job-application.models";
import { Role } from "./role.models";

export interface InfoDialogData {
  infoMessage: string;
  statusIcon: IconStat;
}

export interface AddJobDialogData {
  isEditing: boolean;
  jobApplicationData?: JobApplicationItem;
}

export interface JobStatChangeDialogData {
  jobItem: JobApplicationItem
}

export interface PolicyDialogData {
  title: string;
  content: string;
}

export interface ViewJobDialogData {
  jobApplication: JobApplicationItem;
  // Runs after an edit started from inside the view dialog succeeds, so the opener can refresh
  // the data it passed in — otherwise the next View/Edit reopens the pre-edit snapshot.
  onEditSuccess?: () => void;
}

export interface AddRoleDialogData {
  isEditing?: boolean;
  roleData?: Role;
}


