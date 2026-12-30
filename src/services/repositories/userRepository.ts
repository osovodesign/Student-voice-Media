import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { INITIAL_UNIVERSITY } from '@/src/app/config/constants';
import { BOOTSTRAPPED_ADMIN_EMAIL, db } from '@/src/services/firebase/config';
import { handleFirestoreError, OperationType } from '@/src/services/firebase/errors';
import { isSafeMediaUrl } from '@/src/services/repositories/articleRepository';
import type {
  AccountStatus,
  AccountType,
  CorrespondentAssignment,
  EditorialAuditLog,
  PrivateUser,
  ProfileVisibility,
  PublicProfile,
  UserRole,
  UserRoleRecord,
} from '@/src/types/domain';

export const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,24}$/;

const RESERVED_USERNAMES = new Set([
  'admin',
  'administrator',
  'editor',
  'editorial',
  'moderator',
  'support',
  'system',
  'svm',
  'studentvoicemedia',
  'sdu',
  'ozoro',
  'orerokpe',
  'staff',
  'help',
  'login',
  'register',
  'account',
]);

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  return null;
}

export function validateUsernameFormat(username: string): string | null {
  const trimmed = username.trim();
  if (!USERNAME_REGEX.test(trimmed)) {
    return 'Use 3–24 characters with letters, numbers, or underscores only.';
  }
  if (RESERVED_USERNAMES.has(trimmed.toLowerCase())) {
    return 'That username is reserved. Please choose a different username.';
  }
  return null;
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const lower = username.trim().toLowerCase();
  if (!USERNAME_REGEX.test(username.trim()) || RESERVED_USERNAMES.has(lower)) {
    return false;
  }
  const path = `usernames/${lower}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', lower));
    return !snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface AuthUserBundle {
  publicProfile: PublicProfile | null;
  privateUser: PrivateUser | null;
  roleRecord: UserRoleRecord | null;
}

function mapPublicProfile(id: string, data: Record<string, unknown>): PublicProfile {
  return {
    uid: String(data.uid ?? id),
    username: String(data.username ?? ''),
    usernameLower: String(data.usernameLower ?? ''),
    displayName: data.displayName ? String(data.displayName) : undefined,
    bio: data.bio ? String(data.bio) : undefined,
    avatarUrl:
      typeof data.avatarUrl === 'string' && isSafeMediaUrl(data.avatarUrl)
        ? data.avatarUrl
        : undefined,
    accountType: (data.accountType as AccountType) ?? 'general_community',
    universityId: data.universityId ? String(data.universityId) : undefined,
    campusId: data.campusId ? String(data.campusId) : undefined,
    profileVisibility: (data.profileVisibility as ProfileVisibility) ?? 'public',
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapPrivateUser(id: string, data: Record<string, unknown>): PrivateUser {
  return {
    uid: String(data.uid ?? id),
    email: String(data.email ?? ''),
    emailVerified: Boolean(data.emailVerified),
    accountStatus: (data.accountStatus as AccountStatus) ?? 'active',
    termsAcceptedAt: toDate(data.termsAcceptedAt),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
    lastLoginAt: toDate(data.lastLoginAt),
  };
}

function mapUserRoleRecord(id: string, data: Record<string, unknown>): UserRoleRecord {
  return {
    uid: String(data.uid ?? id),
    roles: Array.isArray(data.roles) ? (data.roles as UserRole[]) : ['member'],
    universityScopes: Array.isArray(data.universityScopes)
      ? (data.universityScopes as string[])
      : [],
    globalAdmin: Boolean(data.globalAdmin),
    updatedBy: String(data.updatedBy ?? ''),
    updatedAt: toDate(data.updatedAt),
  };
}

export async function fetchAuthUserBundle(uid: string): Promise<AuthUserBundle> {
  try {
    const [publicSnap, privateSnap, roleSnap] = await Promise.all([
      getDoc(doc(db, 'publicProfiles', uid)),
      getDoc(doc(db, 'privateUsers', uid)),
      getDoc(doc(db, 'userRoles', uid)),
    ]);

    return {
      publicProfile: publicSnap.exists()
        ? mapPublicProfile(publicSnap.id, publicSnap.data())
        : null,
      privateUser: privateSnap.exists()
        ? mapPrivateUser(privateSnap.id, privateSnap.data())
        : null,
      roleRecord: roleSnap.exists() ? mapUserRoleRecord(roleSnap.id, roleSnap.data()) : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `publicProfiles/${uid}`);
  }
}

export async function fetchPublicProfileByUsername(
  username: string,
): Promise<PublicProfile | null> {
  const lower = username.trim().toLowerCase();
  if (!/^[a-z0-9_]{3,24}$/.test(lower)) {
    return null;
  }

  try {
    const claimSnap = await getDoc(doc(db, 'usernames', lower));
    if (!claimSnap.exists()) return null;

    const uid = String(claimSnap.data()?.uid ?? '');
    if (!uid) return null;

    const profileSnap = await getDoc(doc(db, 'publicProfiles', uid));
    if (!profileSnap.exists()) return null;

    return mapPublicProfile(profileSnap.id, profileSnap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `usernames/${lower}`);
  }
}

export interface OnboardingInput {
  uid: string;
  email: string;
  emailVerified: boolean;
  username: string;
  displayName?: string;
  bio?: string;
  accountType: AccountType;
  campusId?: string;
  universityId?: string;
}

export async function completeUserOnboarding(input: OnboardingInput): Promise<void> {
  const trimmedUsername = input.username.trim();
  const formatError = validateUsernameFormat(trimmedUsername);
  if (formatError) {
    throw new Error(formatError);
  }

  const usernameLower = trimmedUsername.toLowerCase();
  const isBootstrappedAdmin =
    input.emailVerified && input.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  try {
    await runTransaction(db, async (transaction) => {
      const claimRef = doc(db, 'usernames', usernameLower);
      const profileRef = doc(db, 'publicProfiles', input.uid);
      const privateRef = doc(db, 'privateUsers', input.uid);
      const roleRef = doc(db, 'userRoles', input.uid);

      const [existingClaim, existingProfile] = await Promise.all([
        transaction.get(claimRef),
        transaction.get(profileRef),
      ]);

      if (existingProfile.exists()) {
        throw new Error('Your profile has already been initialized.');
      }
      if (existingClaim.exists()) {
        throw new Error('That username is already taken. Please choose another.');
      }

      const now = serverTimestamp();

      const publicPayload: Record<string, unknown> = {
        uid: input.uid,
        username: trimmedUsername,
        usernameLower,
        accountType: input.accountType,
        profileVisibility: 'public',
        createdAt: now,
        updatedAt: now,
      };

      const cleanDisplayName = input.displayName?.trim().slice(0, 60);
      if (cleanDisplayName) publicPayload.displayName = cleanDisplayName;

      const cleanBio = input.bio?.trim().slice(0, 300);
      if (cleanBio) publicPayload.bio = cleanBio;

      if (input.campusId && input.universityId) {
        publicPayload.universityId = input.universityId;
        publicPayload.campusId = input.campusId;
      } else if (input.universityId) {
        publicPayload.universityId = input.universityId;
      }

      transaction.set(claimRef, {
        uid: input.uid,
        createdAt: now,
      });

      transaction.set(profileRef, publicPayload);

      transaction.set(privateRef, {
        uid: input.uid,
        email: input.email,
        emailVerified: input.emailVerified,
        accountStatus: 'active',
        termsAcceptedAt: now,
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now,
      });

      transaction.set(roleRef, {
        uid: input.uid,
        roles: isBootstrappedAdmin
          ? (['member', 'contributor', 'editor', 'admin'] as UserRole[])
          : (['member'] as UserRole[]),
        universityScopes: [INITIAL_UNIVERSITY.id],
        globalAdmin: isBootstrappedAdmin,
        updatedBy: input.uid,
        updatedAt: now,
      });
    });
  } catch (error) {
    if (error instanceof Error && (error.message.includes('taken') || error.message.includes('initialized'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `publicProfiles/${input.uid}`);
  }
}

export interface UpdateProfileInput {
  displayName?: string;
  bio?: string;
  accountType: AccountType;
  universityId?: string;
  campusId?: string;
  profileVisibility: ProfileVisibility;
}

export async function updateOwnPublicProfile(
  uid: string,
  updates: UpdateProfileInput,
): Promise<void> {
  const path = `publicProfiles/${uid}`;
  try {
    const payload: Record<string, unknown> = {
      displayName: (updates.displayName ?? '').trim().slice(0, 60),
      bio: (updates.bio ?? '').trim().slice(0, 300),
      accountType: updates.accountType,
      universityId: updates.campusId ? updates.universityId || INITIAL_UNIVERSITY.id : updates.universityId || '',
      campusId: updates.campusId || '',
      profileVisibility: updates.profileVisibility,
      updatedAt: serverTimestamp(),
    };

    await updateDoc(doc(db, 'publicProfiles', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function changeOwnUsername(
  uid: string,
  currentUsernameLower: string,
  nextUsername: string,
): Promise<void> {
  const trimmed = nextUsername.trim();
  const formatError = validateUsernameFormat(trimmed);
  if (formatError) {
    throw new Error(formatError);
  }
  const nextLower = trimmed.toLowerCase();
  if (nextLower === currentUsernameLower) {
    throw new Error('Enter a different username to update it.');
  }

  try {
    await runTransaction(db, async (transaction) => {
      const nextClaimRef = doc(db, 'usernames', nextLower);
      const oldClaimRef = doc(db, 'usernames', currentUsernameLower);
      const profileRef = doc(db, 'publicProfiles', uid);

      const nextClaimSnap = await transaction.get(nextClaimRef);
      if (nextClaimSnap.exists()) {
        throw new Error('That username is already taken.');
      }

      const now = serverTimestamp();
      transaction.set(nextClaimRef, { uid, createdAt: now });
      transaction.update(profileRef, {
        username: trimmed,
        usernameLower: nextLower,
        updatedAt: now,
      });
      transaction.delete(oldClaimRef);
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('taken')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `usernames/${nextLower}`);
  }
}

export async function syncPrivateUserLoginMetadata(
  uid: string,
  emailVerified: boolean,
): Promise<void> {
  const path = `privateUsers/${uid}`;
  try {
    await updateDoc(doc(db, 'privateUsers', uid), {
      emailVerified,
      lastLoginAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface AdminUserDirectoryRow {
  uid: string;
  profile: PublicProfile;
  roleRecord: UserRoleRecord | null;
  accountStatus: AccountStatus;
  emailVerified: boolean;
}

export interface AdminUsersPayload {
  users: AdminUserDirectoryRow[];
  assignments: CorrespondentAssignment[];
  recentAuditLogs: EditorialAuditLog[];
}

export async function fetchAdminUsersDirectory(): Promise<AdminUsersPayload> {
  try {
    const [profilesSnap, rolesSnap, privateSnap, assignmentsSnap, logsSnap] = await Promise.all([
      getDocs(query(collection(db, 'publicProfiles'), limit(50))),
      getDocs(query(collection(db, 'userRoles'), limit(50))),
      getDocs(query(collection(db, 'privateUsers'), limit(50))),
      getDocs(query(collection(db, 'correspondentAssignments'), limit(50))),
      getDocs(
        query(collection(db, 'editorialAuditLogs'), orderBy('createdAt', 'desc'), limit(25)),
      ),
    ]);

    const roleMap = new Map<string, UserRoleRecord>();
    rolesSnap.docs.forEach((d) => roleMap.set(d.id, mapUserRoleRecord(d.id, d.data())));

    const privateMap = new Map<string, PrivateUser>();
    privateSnap.docs.forEach((d) => privateMap.set(d.id, mapPrivateUser(d.id, d.data())));

    const users: AdminUserDirectoryRow[] = profilesSnap.docs.map((d) => {
      const profile = mapPublicProfile(d.id, d.data());
      const priv = privateMap.get(d.id);
      return {
        uid: d.id,
        profile,
        roleRecord: roleMap.get(d.id) ?? null,
        accountStatus: priv?.accountStatus ?? 'active',
        emailVerified: priv?.emailVerified ?? false,
      };
    });

    const assignments: CorrespondentAssignment[] = assignmentsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: String(data.uid ?? ''),
        universityId: String(data.universityId ?? ''),
        campusId: String(data.campusId ?? ''),
        status: (data.status as CorrespondentAssignment['status']) ?? 'active',
        assignedBy: String(data.assignedBy ?? ''),
        assignedAt: toDate(data.assignedAt),
        endedAt: toDate(data.endedAt),
      };
    });

    const recentAuditLogs: EditorialAuditLog[] = logsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        actorUid: String(data.actorUid ?? ''),
        actorRoleSnapshot: String(data.actorRoleSnapshot ?? 'admin'),
        universityId: data.universityId ? String(data.universityId) : undefined,
        action: String(data.action ?? ''),
        targetType: String(data.targetType ?? ''),
        targetId: String(data.targetId ?? ''),
        reason: data.reason ? String(data.reason) : undefined,
        createdAt: toDate(data.createdAt),
      };
    });

    return { users, assignments, recentAuditLogs };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin/users');
  }
}

export async function adminUpdateUserRoles(
  actorUid: string,
  targetUid: string,
  roles: UserRole[],
  universityScopes: string[],
  globalAdmin: boolean,
  reason: string,
): Promise<void> {
  const safeRoles: UserRole[] = Array.from(new Set<UserRole>(['member', ...roles]));
  const roleRef = doc(db, 'userRoles', targetUid);
  const auditRef = doc(collection(db, 'editorialAuditLogs'));

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(
      roleRef,
      {
        uid: targetUid,
        roles: safeRoles,
        universityScopes: universityScopes.length > 0 ? universityScopes : [INITIAL_UNIVERSITY.id],
        globalAdmin,
        updatedBy: actorUid,
        updatedAt: now,
      },
      { merge: false },
    );

    batch.set(auditRef, {
      actorUid,
      actorRoleSnapshot: 'admin',
      universityId: INITIAL_UNIVERSITY.id,
      action: 'update_user_roles',
      targetType: 'user',
      targetId: targetUid,
      reason: reason.trim().slice(0, 400) || `Updated roles to [${safeRoles.join(', ')}]`,
      createdAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `userRoles/${targetUid}`);
  }
}

export async function adminUpdateAccountStatus(
  actorUid: string,
  targetUid: string,
  nextStatus: AccountStatus,
  reason: string,
): Promise<void> {
  const privateRef = doc(db, 'privateUsers', targetUid);
  const auditRef = doc(collection(db, 'editorialAuditLogs'));

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.update(privateRef, {
      accountStatus: nextStatus,
      updatedAt: now,
    });

    batch.set(auditRef, {
      actorUid,
      actorRoleSnapshot: 'admin',
      universityId: INITIAL_UNIVERSITY.id,
      action: nextStatus === 'suspended' ? 'suspend_user' : 'update_account_status',
      targetType: 'user',
      targetId: targetUid,
      reason: reason.trim().slice(0, 400) || `Set accountStatus to ${nextStatus}`,
      createdAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `privateUsers/${targetUid}`);
  }
}

export async function adminCreateCorrespondentAssignment(
  actorUid: string,
  targetUid: string,
  universityId: string,
  campusId: string,
): Promise<void> {
  const assignmentRef = doc(collection(db, 'correspondentAssignments'));
  const auditRef = doc(collection(db, 'editorialAuditLogs'));

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(assignmentRef, {
      uid: targetUid,
      universityId,
      campusId,
      status: 'active',
      assignedBy: actorUid,
      assignedAt: now,
    });

    batch.set(auditRef, {
      actorUid,
      actorRoleSnapshot: 'admin',
      universityId,
      action: 'assign_campus_correspondent',
      targetType: 'correspondentAssignment',
      targetId: assignmentRef.id,
      reason: `Assigned user ${targetUid} as correspondent for campus ${campusId}`,
      createdAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'correspondentAssignments');
  }
}

export async function adminEndCorrespondentAssignment(
  actorUid: string,
  assignmentId: string,
): Promise<void> {
  const assignmentRef = doc(db, 'correspondentAssignments', assignmentId);
  const auditRef = doc(collection(db, 'editorialAuditLogs'));

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.update(assignmentRef, {
      status: 'ended',
      endedAt: now,
    });

    batch.set(auditRef, {
      actorUid,
      actorRoleSnapshot: 'admin',
      universityId: INITIAL_UNIVERSITY.id,
      action: 'end_campus_correspondent',
      targetType: 'correspondentAssignment',
      targetId: assignmentId,
      reason: 'Ended campus correspondent assignment',
      createdAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `correspondentAssignments/${assignmentId}`);
  }
}

export async function fetchOwnCorrespondentAssignments(
  uid: string,
): Promise<CorrespondentAssignment[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'correspondentAssignments'), where('uid', '==', uid), limit(10)),
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: String(data.uid ?? ''),
        universityId: String(data.universityId ?? ''),
        campusId: String(data.campusId ?? ''),
        status: (data.status as CorrespondentAssignment['status']) ?? 'active',
        assignedBy: String(data.assignedBy ?? ''),
        assignedAt: toDate(data.assignedAt),
        endedAt: toDate(data.endedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'correspondentAssignments');
  }
}

export async function ensureBootstrappedAdminRole(uid: string): Promise<void> {
  const roleRef = doc(db, 'userRoles', uid);
  try {
    const snap = await getDoc(roleRef);
    if (!snap.exists()) {
      await setDoc(roleRef, {
        uid,
        roles: ['member', 'contributor', 'editor', 'admin'],
        universityScopes: [INITIAL_UNIVERSITY.id],
        globalAdmin: true,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `userRoles/${uid}`);
  }
}
