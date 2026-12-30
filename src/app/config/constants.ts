import type {
  AccountType,
  Campus,
  Category,
  SemanticTone,
  SubmissionStatus,
  University,
  UserRole,
} from '@/src/types/domain';

export const BRAND = {
  name: 'Student Voice Media',
  shortName: 'SVM',
  tagline: 'Your Campus. Your Stories. Your Voice.',
} as const;

export const INITIAL_UNIVERSITY: University = {
  id: 'sdu',
  name: 'Southern Delta University',
  shortName: 'SDU',
  slug: 'southern-delta-university',
  description:
    'Launch institution for Student Voice Media, uniting student reporting and campus conversation across Delta State.',
  status: 'active',
};

export const INITIAL_CAMPUSES: Campus[] = [
  {
    id: 'ozoro',
    universityId: 'sdu',
    name: 'Ozoro',
    slug: 'ozoro',
    locationLabel: 'Ozoro Campus, Delta State',
    description: 'Stories, student perspectives, events, and campus life from Ozoro.',
    status: 'active',
  },
  {
    id: 'orerokpe',
    universityId: 'sdu',
    name: 'Orerokpe',
    slug: 'orerokpe',
    locationLabel: 'Orerokpe Campus, Delta State',
    description: 'Stories, student perspectives, events, and campus life from Orerokpe.',
    status: 'active',
  },
];

export const INITIAL_CATEGORIES: Category[] = [
  {
    id: 'campus-news',
    name: 'Campus News',
    shortLabel: 'Campus News',
    slug: 'campus-news',
    description:
      'Campus updates, student activities, education issues, university developments, and verified announcements.',
    sortOrder: 1,
    status: 'active',
  },
  {
    id: 'student-opinions',
    name: 'Student Opinions',
    shortLabel: 'Opinions',
    slug: 'student-opinions',
    description:
      'Student perspectives on academic, social, and everyday university experiences across Ozoro and Orerokpe.',
    sortOrder: 2,
    status: 'active',
  },
  {
    id: 'interviews-podcasts',
    name: 'Interviews & Podcasts',
    shortLabel: 'Interviews',
    slug: 'interviews-podcasts',
    description:
      'Conversations with students, campus leaders, creatives, entrepreneurs, and changemakers.',
    sortOrder: 3,
    status: 'active',
  },
  {
    id: 'entertainment-lifestyle',
    name: 'Entertainment & Lifestyle',
    shortLabel: 'Lifestyle',
    slug: 'entertainment-lifestyle',
    description:
      'Student culture, fashion, music, creativity, entertainment, and memorable campus moments.',
    sortOrder: 4,
    status: 'active',
  },
  {
    id: 'events-publicity',
    name: 'Events & Publicity',
    shortLabel: 'Events',
    slug: 'events-publicity',
    description:
      'Student events, associations, programmes, initiatives, and upcoming campus activities.',
    sortOrder: 5,
    status: 'active',
  },
  {
    id: 'student-businesses',
    name: 'Student Businesses',
    shortLabel: 'Businesses',
    slug: 'student-businesses',
    description:
      'Spotlights on student-owned businesses, services, products, and entrepreneurial ideas.',
    sortOrder: 6,
    status: 'active',
  },
];

export const ACCOUNT_TYPE_OPTIONS: { value: AccountType; label: string }[] = [
  { value: 'sdu_student', label: 'SDU Student' },
  { value: 'graduate_alumnus', label: 'Graduate / Alumnus' },
  { value: 'university_staff', label: 'University Staff' },
  { value: 'general_community', label: 'General Community Member' },
];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  member: 'Registered Member',
  contributor: 'Student Contributor',
  correspondent: 'Campus Correspondent',
  editor: 'Editor',
  admin: 'Administrator',
};

export interface StatusMetadata {
  label: string;
  tone: SemanticTone;
  description: string;
}

export const SUBMISSION_STATUS_META: Record<SubmissionStatus, StatusMetadata> = {
  draft: {
    label: 'Draft',
    tone: 'neutral',
    description: 'Saved privately and not yet sent for editorial review.',
  },
  submitted: {
    label: 'Submitted',
    tone: 'info',
    description: 'Received in the editorial queue and awaiting assignment.',
  },
  under_review: {
    label: 'Under Review',
    tone: 'info',
    description: 'Currently being reviewed by an editor.',
  },
  revision_requested: {
    label: 'Revision Requested',
    tone: 'warning',
    description: 'The editorial team has requested a few changes.',
  },
  approved: {
    label: 'Approved',
    tone: 'success',
    description: 'Approved by an editor and ready for final publication.',
  },
  rejected: {
    label: 'Rejected',
    tone: 'error',
    description: 'Not accepted for publication at this time.',
  },
  published: {
    label: 'Published',
    tone: 'success',
    description: 'Your story is now published on Student Voice Media.',
  },
};

export function getCampusById(campusId?: string): Campus | undefined {
  if (!campusId) return undefined;
  return INITIAL_CAMPUSES.find((c) => c.id === campusId || c.slug === campusId);
}

export function getCategoryBySlug(slug?: string): Category | undefined {
  if (!slug) return undefined;
  return INITIAL_CATEGORIES.find((c) => c.slug === slug || c.id === slug);
}
