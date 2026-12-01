export interface PipelineStageDTO {
  id: string;
  jobId: string;
  name: string;
  slug: string;
  position: number;
  color: string;
  isDefault: boolean;
  isTerminal: boolean;
  emailTemplateSubject: string | null;
  emailTemplateBody: string | null;
  _count?: {
    currentApplications: number;
  };
}

export interface JobDTO {
  id: string;
  slug: string;
  title: string;
  department: string;
  location: string;
  status: string;
  stages: PipelineStageDTO[];
  _count: {
    applications: number;
  };
}

export interface TagDTO {
  id: string;
  name: string;
  color: string;
  _count?: {
    applications: number;
  };
}

export interface ApplicationListItemDTO {
  id: string;
  applicantId: string;
  jobId: string;
  currentStageId: string;
  resumeOriginalName: string;
  resumeMimeType: string;
  resumeSizeBytes: number;
  coverLetter: string | null;
  appliedAt: string;
  updatedAt: string;
  applicant: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };
  job: {
    id: string;
    slug: string;
    title: string;
    department: string;
    location: string;
  };
  currentStage: PipelineStageDTO;
  tags: Array<{
    tag: TagDTO;
  }>;
  _count: {
    notes: number;
    stageHistory: number;
  };
}

export interface StageHistoryDTO {
  id: string;
  applicationId: string;
  fromStageId: string | null;
  toStageId: string;
  changedBy: string;
  comment: string | null;
  changedAt: string;
  fromStage: PipelineStageDTO | null;
  toStage: PipelineStageDTO;
}

export interface NoteDTO {
  id: string;
  applicationId: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface EmailLogDTO {
  id: string;
  applicationId: string;
  recipientEmail: string;
  subject: string;
  bodyPreview: string;
  trigger: string;
  triggeredBy: string;
  loggedAt: string;
}

export interface ApplicationDetailDTO {
  id: string;
  applicantId: string;
  jobId: string;
  currentStageId: string;
  resumeOriginalName: string;
  resumeStoredName: string;
  resumeMimeType: string;
  resumeSizeBytes: number;
  coverLetter: string | null;
  appliedAt: string;
  updatedAt: string;
  applicant: {
    id: string;
    name: string;
    email: string;
    phone: string;
    applications: Array<{
      id: string;
      appliedAt: string;
      job: {
        id: string;
        title: string;
        department: string;
      };
      currentStage: {
        id: string;
        name: string;
        color: string;
      };
    }>;
  };
  job: {
    id: string;
    slug: string;
    title: string;
    department: string;
    location: string;
    stages: PipelineStageDTO[];
  };
  currentStage: PipelineStageDTO;
  stageHistory: StageHistoryDTO[];
  notes: NoteDTO[];
  tags: Array<{
    tag: TagDTO;
  }>;
  emailLogs: EmailLogDTO[];
}
