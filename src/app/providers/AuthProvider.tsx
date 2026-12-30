import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  googleProvider,
} from '@/src/services/firebase/config';
import {
  fetchAuthUserBundle,
  syncPrivateUserLoginMetadata,
} from '@/src/services/repositories/userRepository';
import type {
  PrivateUser,
  PublicProfile,
  UserRole,
  UserRoleRecord,
} from '@/src/types/domain';

interface AuthContextValue {
  authReady: boolean;
  profileLoading: boolean;
  firebaseUser: User | null;
  publicProfile: PublicProfile | null;
  privateUser: PrivateUser | null;
  roleRecord: UserRoleRecord | null;
  needsOnboarding: boolean;
  isSignedIn: boolean;
  isEmailVerified: boolean;
  isAdmin: boolean;
  isEditor: boolean;
  isContributor: boolean;
  isCorrespondent: boolean;
  roles: UserRole[];
  signInWithGoogle: () => Promise<User>;
  signInWithEmail: (email: string, password: string) => Promise<User>;
  registerWithEmail: (email: string, password: string) => Promise<User>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshUserRecords: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [publicProfile, setPublicProfile] = useState<PublicProfile | null>(null);
  const [privateUser, setPrivateUser] = useState<PrivateUser | null>(null);
  const [roleRecord, setRoleRecord] = useState<UserRoleRecord | null>(null);

  const loadUserRecords = useCallback(async (user: User | null) => {
    if (!user) {
      setPublicProfile(null);
      setPrivateUser(null);
      setRoleRecord(null);
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);
    try {
      const bundle = await fetchAuthUserBundle(user.uid);
      setPublicProfile(bundle.publicProfile);
      setPrivateUser(bundle.privateUser);
      setRoleRecord(bundle.roleRecord);

      if (bundle.privateUser && user.emailVerified) {
        syncPrivateUserLoginMetadata(user.uid, user.emailVerified).catch(() => {
          // Non-blocking login timestamp update
        });
      }
    } catch (error) {
      console.error('Failed loading user profile bundle:', error);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      void loadUserRecords(user);
    });
    return unsubscribe;
  }, [loadUserRecords]);

  const refreshUserRecords = useCallback(async () => {
    const current = auth.currentUser;
    if (current) {
      await current.reload();
      setFirebaseUser(auth.currentUser);
      await loadUserRecords(auth.currentUser);
    }
  }, [loadUserRecords]);

  const signInWithGoogle = useCallback(async () => {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    return result.user;
  }, []);

  const registerWithEmail = useCallback(async (email: string, password: string) => {
    const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
    try {
      await sendEmailVerification(result.user);
    } catch {
      // Verification email send failure shouldn't block account creation state
    }
    return result.user;
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setPublicProfile(null);
    setPrivateUser(null);
    setRoleRecord(null);
  }, []);

  const isEmailVerified = Boolean(firebaseUser?.emailVerified);
  const isBootstrappedAdmin =
    isEmailVerified &&
    Boolean(firebaseUser?.email) &&
    firebaseUser!.email!.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  const roles = useMemo<UserRole[]>(() => {
    if (roleRecord?.roles && roleRecord.roles.length > 0) {
      return roleRecord.roles;
    }
    if (isBootstrappedAdmin) {
      return ['member', 'contributor', 'editor', 'admin'];
    }
    return firebaseUser ? ['member'] : [];
  }, [roleRecord, isBootstrappedAdmin, firebaseUser]);

  const isAdmin = isEmailVerified && (isBootstrappedAdmin || Boolean(roleRecord?.globalAdmin));
  const isEditor = isEmailVerified && (isAdmin || roles.includes('editor'));
  const isCorrespondent = isEmailVerified && (isEditor || roles.includes('correspondent'));
  const isContributor = isEmailVerified && (isCorrespondent || roles.includes('contributor'));

  const needsOnboarding = Boolean(
    authReady && firebaseUser && !profileLoading && !publicProfile,
  );

  const value: AuthContextValue = {
    authReady,
    profileLoading,
    firebaseUser,
    publicProfile,
    privateUser,
    roleRecord,
    needsOnboarding,
    isSignedIn: Boolean(firebaseUser),
    isEmailVerified,
    isAdmin,
    isEditor,
    isContributor,
    isCorrespondent,
    roles,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    sendPasswordReset,
    resendVerificationEmail,
    signOutUser,
    refreshUserRecords,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
