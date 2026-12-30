export type RecordStatus = 'active' | 'inactive';

export interface University {
  id: string;
  name: string;
  shortName?: string;
  slug: string;
  description?: string;
  status: RecordStatus;
}

export interface Campus {
  id: string;
  universityId: string;
  name: string;
  slug: string;
  locationLabel?: string;
  description?: string;
  status: RecordStatus;
}

export type CampusFilterValue = 'all' | string;

export interface Category {
  id: string;
  name: string;
  shortLabel: string;
  slug: string;
  description: string;
  sortOrder: number;
  status: RecordStatus;
}

export type AccountType =
  | 'sdu_student'
  | 'graduate_alumnus'
  | 'university_staff'
  | 'general_community';

export type UserRole =
  | 'member'
  | 'contributor'
  | 'correspondent'
  | 'editor'
  | 'admin';

export type ProfileVisibility = 'public' | 'limited';

export type AccountStatus = 'active' | 'suspended' | 'pending_deletion' | 'deleted';

export type CorrespondentAssignmentStatus = 'active' | 'paused' | 'ended';

export interface PublicProfile {
  uid: string;
  username: string;
  usernameLower: string;
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  accountType: AccountType;
  universityId?: string;
  campusId?: string;
  profileVisibility: ProfileVisibility;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface PrivateUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  accountStatus: AccountStatus;
  termsAcceptedAt?: Date | null;
  createdAt?: Date | null;
  updatedAt?: Date | null;
  lastLoginAt?: Date | null;
}

export interface UserRoleRecord {
  uid: string;
  roles: UserRole[];
  universityScopes: string[];
  globalAdmin: boolean;
  updatedBy: string;
  updatedAt?: Date | null;
}

export interface CorrespondentAssignment {
  id: string;
  uid: string;
  universityId: string;
  campusId: string;
  status: CorrespondentAssignmentStatus;
  assignedBy: string;
  assignedAt?: Date | null;
  endedAt?: Date | null;
}

export interface EditorialAuditLog {
  id: string;
  actorUid: string;
  actorRoleSnapshot: string;
  universityId?: string;
  action: string;
  targetType: string;
  targetId: string;
  reason?: string;
  createdAt?: Date | null;
}

export type SubmissionStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'revision_requested'
  | 'approved'
  | 'rejected'
  | 'published';

export type ArticleStatus = 'draft' | 'published' | 'archived' | 'unpublished';

export type CommentStatus = 'pending' | 'visible' | 'hidden' | 'removed';

export type CommentAuthorType = 'member' | 'guest';

export type ReportStatus = 'open' | 'reviewing' | 'actioned' | 'dismissed';

export type ReportTargetType = 'article' | 'comment';

export type ReportReason =
  | 'harassment'
  | 'spam'
  | 'misinformation'
  | 'hate_speech'
  | 'privacy'
  | 'other';

export type ListingStatus = 'draft' | 'published' | 'archived';

export interface ArticleComment {
  id: string;
  articleId: string;
  universityId: string;
  campusId?: string;
  authorType: CommentAuthorType;
  authorUid?: string;
  authorUsernameSnapshot: string;
  body: string;
  status: CommentStatus;
  moderatedBy?: string;
  moderationReason?: string;
  moderatedAt?: Date | null;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface ArticleLike {
  id: string;
  articleId: string;
  universityId: string;
  uid: string;
  createdAt?: Date | null;
}

export interface ArticleBookmark {
  id: string;
  articleId: string;
  articleSlug: string;
  universityId: string;
  uid: string;
  createdAt?: Date | null;
}

export interface ContentReport {
  id: string;
  universityId: string;
  targetType: ReportTargetType;
  targetId: string;
  articleId: string;
  reason: ReportReason;
  details?: string;
  reporterUid?: string;
  status: ReportStatus;
  resolutionNote?: string;
  resolvedBy?: string;
  resolvedAt?: Date | null;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface CampusEvent {
  id: string;
  universityId: string;
  campusId?: string;
  title: string;
  summary: string;
  description?: string;
  organizer: string;
  venue: string;
  startAt?: Date | null;
  endAt?: Date | null;
  imageUrl?: string;
  publicContact?: string;
  registrationUrl?: string;
  status: ListingStatus;
  createdBy: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface StudentBusiness {
  id: string;
  universityId: string;
  campusId?: string;
  name: string;
  categoryLabel: string;
  summary: string;
  description?: string;
  locationLabel?: string;
  logoUrl?: string;
  publicContact?: string;
  websiteUrl?: string;
  status: ListingStatus;
  createdBy: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export type SemanticTone = 'neutral' | 'info' | 'warning' | 'success' | 'error';

export type ArticleMediaType = 'image' | 'video' | 'audio' | 'document';

export interface ArticleMediaItem {
  type: ArticleMediaType;
  url: string;
  caption?: string;
  altText?: string;
  sortOrder?: number;
  mimeType?: string;
}

export interface Article {
  id: string;
  universityId: string;
  campusId?: string;
  title: string;
  slug: string;
  summary: string;
  body: string;
  categoryId: string;
  authorUid: string;
  authorUsernameSnapshot: string;
  editorUid?: string;
  coverImageUrl?: string;
  coverImageCaption?: string;
  coverImageAlt?: string;
  media?: ArticleMediaItem[];
  status: ArticleStatus;
  featured: boolean;
  pinned: boolean;
  readingTimeMinutes: number;
  linkedSubmissionId?: string;
  publishedAt?: Date | null;
  createdAt?: Date | null;
  updatedAt?: Date | null;
  viewCount?: number;
  likeCount?: number;
  commentCount?: number;
}

export interface SubmissionSource {
  label: string;
  url?: string;
  note?: string;
}

export type SubmissionHistoryAction =
  | 'created_draft'
  | 'submitted'
  | 'resubmitted'
  | 'review_started'
  | 'revision_requested'
  | 'approved'
  | 'rejected'
  | 'published'
  | 'note';

export interface Submission {
  id: string;
  universityId: string;
  campusId?: string;
  authorUid: string;
  authorUsernameSnapshot: string;
  categoryId: string;
  title: string;
  summary?: string;
  body?: string;
  coverImageUrl?: string;
  coverImageAlt?: string;
  coverImageCaption?: string;
  media?: ArticleMediaItem[];
  sources?: SubmissionSource[];
  editorialDeclarationAccepted: boolean;
  status: SubmissionStatus;
  assignedEditorUid?: string;
  editorFeedback?: string;
  rejectionReason?: string;
  linkedArticleId?: string;
  submittedAt?: Date | null;
  reviewStartedAt?: Date | null;
  approvedAt?: Date | null;
  publishedAt?: Date | null;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface SubmissionHistoryEvent {
  id: string;
  submissionId: string;
  universityId: string;
  authorUid: string;
  actorUid: string;
  actorRoleSnapshot: string;
  action: SubmissionHistoryAction;
  fromStatus?: string;
  toStatus: SubmissionStatus;
  feedback?: string;
  createdAt?: Date | null;
}

export interface SubmissionInternalNote {
  id: string;
  submissionId: string;
  universityId: string;
  authorUid: string;
  authorUsernameSnapshot: string;
  body: string;
  createdAt?: Date | null;
}

export type NotificationType =
  | 'submission_review_started'
  | 'submission_revision'
  | 'submission_approved'
  | 'submission_rejected'
  | 'story_published';

export interface AppNotification {
  id: string;
  recipientUid: string;
  universityId: string;
  type: NotificationType;
  title: string;
  message: string;
  targetPath?: string;
  isRead: boolean;
  createdAt?: Date | null;
}

export interface StoryCardItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  categoryName: string;
  categorySlug: string;
  campusName?: string;
  campusId?: string;
  authorUsername: string;
  publishedDateLabel: string;
  readingTimeMinutes?: number;
  coverImageUrl?: string;
  coverImageAlt?: string;
  featured?: boolean;
  pinned?: boolean;
}
