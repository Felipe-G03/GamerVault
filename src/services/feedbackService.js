import {
  collection,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  arrayUnion,
  arrayRemove
} from 'firebase/firestore';
import { db } from '../config/firebase';

export const FEEDBACK_CATEGORIES = [
  { id: 'bug', label: 'Bug', color: '#f43f5e' },
  { id: 'sugestao', label: 'Sugestão', color: '#38bdf8' },
  { id: 'melhoria', label: 'Melhoria', color: '#a855f7' },
  { id: 'outro', label: 'Outro', color: '#a1a1aa' }
];

export const FEEDBACK_STATUSES = [
  { id: 'aberto', label: 'Aberto', color: '#10b981' },
  { id: 'em_analise', label: 'Em análise', color: '#f59e0b' },
  { id: 'resolvido', label: 'Resolvido', color: '#8b5cf6' }
];

const COLLECTION_NAME = 'feedback_issues';

export function subscribeFeedbackIssues(callback) {
  if (!db) {
    callback([]);
    return () => {};
  }
  const q = query(collection(db, COLLECTION_NAME), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(items);
    },
    (err) => {
      console.error('Erro ao ouvir feedback_issues:', err);
      callback([]);
    }
  );
}

export async function createFeedbackIssue({
  user,
  profile,
  title,
  description,
  category = 'bug',
  isPublic = true,
  appVersion = '3.0.0'
}) {
  if (!db || !user?.uid) throw new Error('Usuário não autenticado.');
  const payload = {
    title: title.trim(),
    description: description.trim(),
    category,
    status: 'aberto',
    isPublic: Boolean(isPublic),
    appVersion,
    authorId: user.uid,
    authorName: profile?.nickname || user.displayName || user.email?.split('@')[0] || 'Piloto',
    authorAvatar: profile?.customAvatarUrl || profile?.avatar || '',
    authorColor: profile?.accentColor || '#10b981',
    upvotes: [user.uid],
    replies: [],
    createdAt: new Date().toISOString()
  };
  const ref = await addDoc(collection(db, COLLECTION_NAME), payload);
  return { id: ref.id, ...payload };
}

export async function addFeedbackReply(issueId, { user, profile, text }) {
  if (!db || !user?.uid || !text?.trim()) return;
  const reply = {
    id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    authorId: user.uid,
    authorName: profile?.nickname || user.displayName || user.email?.split('@')[0] || 'Piloto',
    authorAvatar: profile?.customAvatarUrl || profile?.avatar || '',
    authorColor: profile?.accentColor || '#10b981',
    text: text.trim(),
    createdAt: new Date().toISOString()
  };
  await updateDoc(doc(db, COLLECTION_NAME, issueId), {
    replies: arrayUnion(reply)
  });
}

export async function toggleFeedbackUpvote(issueId, userId, alreadyUpvoted) {
  if (!db || !userId) return;
  await updateDoc(doc(db, COLLECTION_NAME, issueId), {
    upvotes: alreadyUpvoted ? arrayRemove(userId) : arrayUnion(userId)
  });
}

export async function updateFeedbackStatus(issueId, status) {
  if (!db) return;
  await updateDoc(doc(db, COLLECTION_NAME, issueId), { status });
}

export async function toggleFeedbackVisibility(issueId, isPublic) {
  if (!db) return;
  await updateDoc(doc(db, COLLECTION_NAME, issueId), { isPublic: Boolean(isPublic) });
}

export async function deleteFeedbackIssue(issueId) {
  if (!db) return;
  await deleteDoc(doc(db, COLLECTION_NAME, issueId));
}