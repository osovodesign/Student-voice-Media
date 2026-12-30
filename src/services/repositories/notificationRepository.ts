import {
  Timestamp,
  collection,
  doc,
  getDocs,
  limit,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '@/src/services/firebase/config';
import { OperationType, handleFirestoreError } from '@/src/services/firebase/errors';
import type { AppNotification, NotificationType } from '@/src/types/domain';

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

export async function fetchOwnNotifications(
  recipientUid: string,
  maxItems = 50,
): Promise<AppNotification[]> {
  try {
    const q = query(
      collection(db, 'notifications'),
      where('recipientUid', '==', recipientUid),
      limit(Math.min(maxItems, 100)),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          recipientUid: String(data.recipientUid ?? ''),
          universityId: String(data.universityId ?? 'sdu'),
          type: String(data.type ?? 'submission_review_started') as NotificationType,
          title: String(data.title ?? ''),
          message: String(data.message ?? ''),
          targetPath:
            typeof data.targetPath === 'string' && data.targetPath.startsWith('/')
              ? data.targetPath
              : undefined,
          isRead: Boolean(data.isRead),
          createdAt: toDate(data.createdAt),
        };
      })
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'notifications');
    return [];
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
    throw err;
  }
}

export async function markAllNotificationsRead(notifications: AppNotification[]): Promise<void> {
  const unread = notifications.filter((n) => !n.isRead);
  if (unread.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const item of unread.slice(0, 50)) {
      batch.update(doc(db, 'notifications', item.id), { isRead: true });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'notifications/batch-read');
    throw err;
  }
}
