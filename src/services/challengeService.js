import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { getUserGames } from './gamesService';
import { getProfile } from './profileService';
import { isFinished, isDropped } from '../utils/gameUtils';

export function normalizeTitle(title) {
  if (!title) return '';
  return String(title)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function generateInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `D27${suffix}`;
}

export function isChallengeLocked(challenge) {
  if (!challenge) return false;
  if (challenge.locked) return true;
  if (!challenge.deadline) return false;
  const deadlineEnd = new Date(`${challenge.deadline}T23:59:59`);
  return !Number.isNaN(deadlineEnd.getTime()) && Date.now() > deadlineEnd.getTime();
}

export function getDaysUntilDeadline(deadline) {
  if (!deadline) return null;
  const deadlineEnd = new Date(`${deadline}T23:59:59`);
  if (Number.isNaN(deadlineEnd.getTime())) return null;
  const diffMs = deadlineEnd.getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function calculateChallengePot(challenge) {
  if (!challenge) {
    return {
      entryFee: 20,
      penaltyPerMissing: 10,
      gridSize: 8,
      basePot: 0,
      penaltyPot: 0,
      totalPot: 0,
      completedAllCount: 0,
      participantBreakdown: []
    };
  }

  const entryFee = Number(challenge.entryFee ?? 20);
  const penaltyPerMissing = Number(challenge.penaltyPerMissing ?? 10);
  const gridSize = Number(challenge.gridSize ?? 8);
  const raffleMode = challenge.raffleMode || 'weighted_tickets';
  const participantsObj = challenge.participants || {};
  const ids = Array.isArray(challenge.participantIds)
    ? challenge.participantIds
    : Object.keys(participantsObj);

  let basePot = 0;
  let penaltyPot = 0;
  let completedAllCount = 0;

  const participantBreakdown = ids.map((uid) => {
    const p = participantsObj[uid] || { uid, nickname: 'Piloto', grid: [] };
    const grid = Array.isArray(p.grid) ? p.grid : [];
    const completedCount = grid.filter((g) => g.completed).length;
    const missingCount = Math.max(0, gridSize - completedCount);
    const isComplete = completedCount >= gridSize && gridSize > 0;
    const penalty = missingCount * penaltyPerMissing;

    basePot += entryFee;
    penaltyPot += penalty;
    if (isComplete) completedAllCount += 1;

    let tickets = 0;
    if (raffleMode === 'only_completed') {
      tickets = isComplete ? 1 : 0;
    } else {
      // weighted_tickets: 1 bilhete por jogo zerado, bônus 2x se completar todos
      tickets = isComplete ? gridSize * 2 : completedCount;
    }

    return {
      uid,
      nickname: p.nickname || 'Piloto',
      photoURL: p.photoURL || '',
      auraColor: p.auraColor || '#10b981',
      gridCount: grid.length,
      completedCount,
      missingCount,
      penalty,
      totalContribution: entryFee + penalty,
      isComplete,
      tickets,
      vetoesUsed: p.vetoesUsed || 0,
      swapUsed: Boolean(p.swapUsed),
      wasSwappedTarget: Boolean(p.wasSwappedTarget)
    };
  });

  // Fallback se o modo for only_completed mas ninguém completou os 8
  if (raffleMode === 'only_completed' && completedAllCount === 0) {
    participantBreakdown.forEach((p) => {
      p.tickets = p.completedCount;
    });
  }

  participantBreakdown.sort((a, b) => {
    if (b.completedCount !== a.completedCount) return b.completedCount - a.completedCount;
    return a.nickname.localeCompare(b.nickname);
  });

  return {
    entryFee,
    penaltyPerMissing,
    gridSize,
    basePot,
    penaltyPot,
    totalPot: basePot + penaltyPot,
    completedAllCount,
    participantBreakdown
  };
}

export function getFriendBalanceRules(challenge, uid) {
  if (!challenge || !uid) {
    return { minPerFriend: 0, byFriend: [], allSatisfied: true };
  }

  const gridSize = Number(challenge.gridSize ?? 8);
  const maxNom = Number(challenge.maxNominationsPerFriend ?? 4);
  const participantsObj = challenge.participants || {};
  const myData = participantsObj[uid] || { grid: [] };
  const myGrid = Array.isArray(myData.grid) ? myData.grid : [];
  const allNoms = Array.isArray(challenge.nominations) ? challenge.nominations : [];

  const otherIds = (challenge.participantIds || Object.keys(participantsObj)).filter((id) => id !== uid);

  // Amigos que de fato enviaram indicações ativas para mim
  const activeNomsForMe = allNoms.filter(
    (n) => n.targetUid === uid && n.status !== 'vetoed'
  );

  const activeFriends = otherIds.filter((fid) =>
    activeNomsForMe.some((n) => n.fromUid === fid)
  );

  const count = activeFriends.length;
  const rawMin = count > 0 ? Math.floor(gridSize / count) : 0;
  const minPerFriend = count > 0 ? Math.max(1, Math.min(rawMin, maxNom)) : 0;

  const byFriend = otherIds.map((fid) => {
    const friendInfo = participantsObj[fid] || { uid: fid, nickname: 'Amigo' };
    const availableCount = activeNomsForMe.filter((n) => n.fromUid === fid).length;
    const selectedCount = myGrid.filter((g) => g.nominatedBy === fid).length;
    const targetMin = availableCount > 0 ? Math.min(minPerFriend, availableCount) : 0;

    return {
      uid: fid,
      nickname: friendInfo.nickname || 'Amigo',
      availableCount,
      selectedCount,
      targetMin,
      satisfied: selectedCount >= targetMin
    };
  });

  const allSatisfied = byFriend.every((f) => f.satisfied) && myGrid.length === gridSize;

  return { minPerFriend, byFriend, allSatisfied };
}

export function listenToUserChallenges(userId, callback) {
  if (!db || !userId) {
    callback([]);
    return () => {};
  }

  const q = query(
    collection(db, 'challenges'),
    where('participantIds', 'array-contains', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data()
      }));
      list.sort((a, b) => (b.year || 2027) - (a.year || 2027));
      callback(list);
    },
    (err) => {
      console.error('Erro ao escutar desafios:', err);
      callback([]);
    }
  );
}

export async function createChallengePool(user, profile, config = {}) {
  if (!db || !user?.uid) throw new Error('Usuário não autenticado.');

  const code = generateInviteCode();
  const participantEntry = {
    uid: user.uid,
    nickname: profile?.nickname || user.email?.split('@')[0] || 'Piloto',
    photoURL: profile?.photoURL || '',
    auraColor: profile?.auraColor || '#10b981',
    joinedAt: new Date().toISOString(),
    vetoesUsed: 0,
    swapUsed: false,
    wasSwappedTarget: false,
    grid: []
  };

  const payload = {
    name: (config.name || 'Desafio 2027').trim(),
    year: Number(config.year || 2027),
    code,
    creatorId: user.uid,
    deadline: config.deadline || '2026-12-31',
    locked: false,
    gridSize: Number(config.gridSize || 8),
    maxNominationsPerFriend: Number(config.maxNominationsPerFriend || 4),
    maxVetoes: Number(config.maxVetoes ?? 2),
    maxSwaps: Number(config.maxSwaps ?? 1),
    entryFee: Number(config.entryFee ?? 20),
    penaltyPerMissing: Number(config.penaltyPerMissing ?? 10),
    raffleMode: config.raffleMode || 'weighted_tickets',
    prizeSplit: config.prizeSplit || 'winner_takes_all',
    participantIds: [user.uid],
    participants: {
      [user.uid]: participantEntry
    },
    nominations: [],
    raffleResult: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  const docRef = await addDoc(collection(db, 'challenges'), payload);
  return { id: docRef.id, ...payload };
}

export async function joinChallengeByCode(rawCode, user, profile) {
  if (!db || !user?.uid) throw new Error('Usuário não autenticado.');
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) throw new Error('Informe o código da pool.');

  const q = query(collection(db, 'challenges'), where('code', '==', code));
  const snap = await getDocs(q);
  if (snap.empty) {
    throw new Error('Nenhuma pool encontrada com esse código.');
  }

  const docSnap = snap.docs[0];
  const challenge = { id: docSnap.id, ...docSnap.data() };

  if ((challenge.participantIds || []).includes(user.uid)) {
    return challenge;
  }

  if (isChallengeLocked(challenge)) {
    throw new Error('Esta pool já encerrou o prazo de entrada e está travada.');
  }

  const participantEntry = {
    uid: user.uid,
    nickname: profile?.nickname || user.email?.split('@')[0] || 'Piloto',
    photoURL: profile?.photoURL || '',
    auraColor: profile?.auraColor || '#10b981',
    joinedAt: new Date().toISOString(),
    vetoesUsed: 0,
    swapUsed: false,
    wasSwappedTarget: false,
    grid: []
  };

  await updateDoc(doc(db, 'challenges', docSnap.id), {
    participantIds: [...(challenge.participantIds || []), user.uid],
    [`participants.${user.uid}`]: participantEntry,
    updatedAt: serverTimestamp()
  });

  return { ...challenge, id: docSnap.id };
}

export async function addFriendToChallenge(challengeId, friendUid) {
  if (!db || !challengeId || !friendUid) throw new Error('Parâmetros inválidos.');
  const ref = doc(db, 'challenges', challengeId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Pool não encontrada.');

  const challenge = snap.data();
  if (isChallengeLocked(challenge)) {
    throw new Error('A pool já está travada.');
  }

  if ((challenge.participantIds || []).includes(friendUid)) {
    throw new Error('Este amigo já está participando da pool.');
  }

  const friendProfile = await getProfile(friendUid);
  if (!friendProfile) {
    throw new Error('Perfil do amigo não encontrado.');
  }

  const participantEntry = {
    uid: friendUid,
    nickname: friendProfile.nickname || friendProfile.email?.split('@')[0] || 'Piloto',
    photoURL: friendProfile.photoURL || '',
    auraColor: friendProfile.auraColor || '#10b981',
    joinedAt: new Date().toISOString(),
    vetoesUsed: 0,
    swapUsed: false,
    wasSwappedTarget: false,
    grid: []
  };

  await updateDoc(ref, {
    participantIds: [...(challenge.participantIds || []), friendUid],
    [`participants.${friendUid}`]: participantEntry,
    updatedAt: serverTimestamp()
  });

  return true;
}

export async function removeParticipantFromChallenge(challengeId, targetUid, requesterUid = null) {
  if (!db || !challengeId || !targetUid) throw new Error('Parâmetros inválidos.');
  const ref = doc(db, 'challenges', challengeId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Pool não encontrada.');

  const challenge = snap.data();
  if (requesterUid && challenge.creatorId !== requesterUid) {
    throw new Error('Apenas o criador da pool pode remover participantes.');
  }

  const nextIds = (challenge.participantIds || []).filter((id) => id !== targetUid);
  if (nextIds.length === 0) {
    await deleteDoc(ref);
    return true;
  }

  const nextParticipants = {};
  Object.entries(challenge.participants || {}).forEach(([uid, pData]) => {
    if (uid === targetUid) return;
    // Remove dos grids dos outros jogos indicados pelo participante removido (se não foram concluídos)
    const cleanedGrid = Array.isArray(pData.grid)
      ? pData.grid.filter((g) => g.nominatedBy !== targetUid || g.completed)
      : [];
    nextParticipants[uid] = { ...pData, grid: cleanedGrid };
  });

  const nextNominations = (challenge.nominations || []).filter(
    (n) => n.targetUid !== targetUid && n.fromUid !== targetUid
  );

  await updateDoc(ref, {
    participantIds: nextIds,
    participants: nextParticipants,
    nominations: nextNominations,
    updatedAt: serverTimestamp()
  });

  return true;
}

export async function getBlockedTitlesForUser(targetUid) {
  const games = await getUserGames(targetUid);
  const finishedSet = new Set();
  const droppedSet = new Set();

  games.forEach((g) => {
    const norm = normalizeTitle(g.title);
    if (!norm) return;
    if (isFinished(g.status, g.dateFinished)) {
      finishedSet.add(norm);
    } else if (isDropped(g.status)) {
      droppedSet.add(norm);
    }
  });

  return { finishedSet, droppedSet, games };
}

export async function nominateGameForFriend(challengeId, fromUid, fromName, targetUid, gameData, pitch, isPrimary = false) {
  if (!db || !challengeId || !fromUid || !targetUid) throw new Error('Parâmetros inválidos.');
  if (fromUid === targetUid) throw new Error('Você não pode indicar um jogo para si mesmo.');
  if (!gameData?.title?.trim()) throw new Error('Selecione um jogo válido.');

  const ref = doc(db, 'challenges', challengeId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Pool não encontrada.');

  const challenge = snap.data();
  if (isChallengeLocked(challenge)) {
    throw new Error('O prazo de indicações já encerrou.');
  }

  const maxNom = Number(challenge.maxNominationsPerFriend ?? 4);
  const nominations = Array.isArray(challenge.nominations) ? [...challenge.nominations] : [];

  const activeFromMeToTarget = nominations.filter(
    (n) => n.fromUid === fromUid && n.targetUid === targetUid && n.status !== 'vetoed'
  );
  if (activeFromMeToTarget.length >= maxNom) {
    throw new Error(`Você já atingiu o limite de ${maxNom} indicações ativas para este amigo.`);
  }

  const normTitle = normalizeTitle(gameData.title);

  // Verifica duplicata entre indicações ativas para o mesmo alvo
  const alreadyNominated = nominations.some(
    (n) => n.targetUid === targetUid && n.status !== 'vetoed' && normalizeTitle(n.title) === normTitle
  );
  if (alreadyNominated) {
    throw new Error('Este jogo já foi indicado para este amigo.');
  }

  // Verifica se o alvo já zerou ou dropou
  const { finishedSet, droppedSet } = await getBlockedTitlesForUser(targetUid);
  if (finishedSet.has(normTitle)) {
    throw new Error('Este amigo já ZEROU esse jogo no GamerVault!');
  }
  if (droppedSet.has(normTitle)) {
    throw new Error('Este amigo já DROPOU esse jogo no GamerVault!');
  }

  const newNomination = {
    id: `nom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    targetUid,
    fromUid,
    fromName: fromName || 'Amigo',
    rawgId: gameData.id || gameData.rawgId || null,
    title: gameData.title.trim(),
    imageUrl: gameData.imageUrl || '',
    released: gameData.released || '',
    genres: gameData.genres || gameData.genre || '',
    metacritic: gameData.metacritic || null,
    pitch: (pitch || '').trim(),
    status: 'active',
    isPrimary: Boolean(isPrimary),
    createdAt: new Date().toISOString()
  };

  if (isPrimary) {
    nominations.forEach((n, idx) => {
      if (n.fromUid === fromUid && n.targetUid === targetUid && n.isPrimary) {
        nominations[idx] = { ...n, isPrimary: false };
      }
    });
  }

  nominations.push(newNomination);

  const updates = {
    nominations,
    updatedAt: serverTimestamp()
  };

  if (isPrimary && challenge.participants?.[targetUid]) {
    const gridSize = Number(challenge.gridSize ?? 8);
    let targetGrid = Array.isArray(challenge.participants[targetUid].grid)
      ? [...challenge.participants[targetUid].grid]
      : [];

    // Remove principal anterior desse amigo que foi adicionada automaticamente (mantém se o amigo escolheu manualmente)
    targetGrid = targetGrid
      .filter((g) => !(g.nominatedBy === fromUid && g.isPrimaryNomination && g.autoAddedByPrimary !== false))
      .map((g) =>
        g.nominatedBy === fromUid && g.isPrimaryNomination
          ? { ...g, isPrimaryNomination: false }
          : g
      );

    const alreadyInGrid = targetGrid.findIndex((g) => normalizeTitle(g.title) === normTitle);
    if (alreadyInGrid >= 0) {
      targetGrid[alreadyInGrid] = { ...targetGrid[alreadyInGrid], isPrimaryNomination: true };
    } else {
      const slotObj = {
        nominationId: newNomination.id,
        rawgId: newNomination.rawgId,
        title: newNomination.title,
        imageUrl: newNomination.imageUrl,
        released: newNomination.released,
        genres: newNomination.genres,
        metacritic: newNomination.metacritic,
        pitch: newNomination.pitch,
        nominatedBy: fromUid,
        nominatedByName: newNomination.fromName,
        isMandatorySwap: false,
        isPrimaryNomination: true,
        autoAddedByPrimary: true,
        completed: false,
        completedAt: null,
        vaultGameId: null
      };
      if (targetGrid.length < gridSize) {
        targetGrid.push(slotObj);
      } else {
        const revIdx = [...targetGrid].reverse().findIndex((g) => !g.isMandatorySwap && !g.isPrimaryNomination);
        if (revIdx >= 0) {
          targetGrid[targetGrid.length - 1 - revIdx] = slotObj;
        }
      }
    }
    updates[`participants.${targetUid}.grid`] = targetGrid;
  }

  await updateDoc(ref, updates);

  return newNomination;
}

export async function removeNomination(challengeId, nominationId, requesterUid) {
  if (!db || !challengeId || !nominationId) throw new Error('Parâmetros inválidos.');
  const ref = doc(db, 'challenges', challengeId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Pool não encontrada.');

  const challenge = snap.data();
  if (isChallengeLocked(challenge)) {
    throw new Error('A pool está travada.');
  }

  const nominations = Array.isArray(challenge.nominations) ? [...challenge.nominations] : [];
  const targetNom = nominations.find((n) => n.id === nominationId);
  if (!targetNom) return true;
  if (targetNom.fromUid !== requesterUid && challenge.creatorId !== requesterUid) {
    throw new Error('Apenas quem indicou pode remover esta indicação.');
  }

  // Se o alvo já escolheu no grid, não pode remover se for obrigatório
  const targetParticipant = challenge.participants?.[targetNom.targetUid];
  const targetGrid = Array.isArray(targetParticipant?.grid) ? targetParticipant.grid : [];
  const inGrid = targetGrid.find((g) => g.nominationId === nominationId);
  if (inGrid?.isMandatorySwap) {
    throw new Error('Este jogo faz parte de uma Troca obrigatória e não pode ser removido.');
  }

  const nextNominations = nominations.filter((n) => n.id !== nominationId);
  const nextGrid = targetGrid.filter((g) => g.nominationId !== nominationId);

  const updates = {
    nominations: nextNominations,
    updatedAt: serverTimestamp()
  };

  if (targetParticipant) {
    updates[`participants.${targetNom.targetUid}.grid`] = nextGrid;
  }

  await updateDoc(ref, updates);
  return true;
}

export async function toggleGridSelection(challengeId, uid, nomination) {
  if (!db || !challengeId || !uid || !nomination) throw new Error('Parâmetros inválidos.');
  const ref = doc(db, 'challenges', challengeId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Pool não encontrada.');

  const challenge = snap.data();
  if (isChallengeLocked(challenge)) {
    throw new Error('O prazo encerrou e o grid está travado.');
  }

  const gridSize = Number(challenge.gridSize ?? 8);
  const participant = challenge.participants?.[uid];
  if (!participant) throw new Error('Participante não encontrado na pool.');

  const grid = Array.isArray(participant.grid) ? [...participant.grid] : [];
  const existingIdx = grid.findIndex(
    (g) => g.nominationId === nomination.id || normalizeTitle(g.title) === normalizeTitle(nomination.title)
  );

  if (existingIdx >= 0) {
    if (grid[existingIdx].isMandatorySwap) {
      throw new Error('Jogos recebidos via Carta Troca são obrigatórios e não podem ser removidos!');
    }
    if (grid[existingIdx].isPrimaryNomination) {
      throw new Error('Indicação Principal é obrigatória! Use um Veto ou a Carta Troca para tirá-la do grid.');
    }
    grid.splice(existingIdx, 1);
  } else {
    if (grid.length >= gridSize) {
      throw new Error(`Seu grid já está cheio (${gridSize}/${gridSize}). Remova um jogo antes de adicionar outro.`);
    }
    grid.push({
      nominationId: nomination.id,
      rawgId: nomination.rawgId || null,
      title: nomination.title,
      imageUrl: nomination.imageUrl || '',
      released: nomination.released || '',
      genres: nomination.genres || '',
      metacritic: nomination.metacritic || null,
      pitch: nomination.pitch || '',
      nominatedBy: nomination.fromUid,
      nominatedByName: nomination.fromName || 'Amigo',
      isMandatorySwap: false,
      isPrimaryNomination: false,
      autoAddedByPrimary: false,
      completed: false,
      completedAt: null,
      vaultGameId: null
    });
  }

  await updateDoc(ref, {
    [`participants.${uid}.grid`]: grid,
    updatedAt: serverTimestamp()
  });

  return grid;
}

export async function vetoNomination(challengeId, uid, nominationId) {
  if (!db || !challengeId || !uid || !nominationId) throw new Error('Parâmetros inválidos.');
  const ref = doc(db, 'challenges', challengeId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Pool não encontrada.');

  const challenge = snap.data();
  if (isChallengeLocked(challenge)) {
    throw new Error('O prazo encerrou e não é mais possível usar vetos.');
  }

  const maxVetoes = Number(challenge.maxVetoes ?? 2);
  const participant = challenge.participants?.[uid];
  if (!participant) throw new Error('Participante não encontrado.');

  const vetoesUsed = Number(participant.vetoesUsed || 0);
  if (vetoesUsed >= maxVetoes) {
    throw new Error(`Você já usou todos os seus ${maxVetoes} vetos.`);
  }

  const nominations = Array.isArray(challenge.nominations) ? [...challenge.nominations] : [];
  const nomIdx = nominations.findIndex((n) => n.id === nominationId && n.targetUid === uid);
  if (nomIdx < 0) throw new Error('Indicação não encontrada.');
  if (nominations[nomIdx].status === 'vetoed') {
    throw new Error('Esta indicação já foi vetada.');
  }

  const grid = Array.isArray(participant.grid) ? [...participant.grid] : [];
  const inGrid = grid.find((g) => g.nominationId === nominationId);
  if (inGrid?.isMandatorySwap) {
    throw new Error('Jogos recebidos via Carta Troca não podem ser vetados!');
  }

  nominations[nomIdx] = {
    ...nominations[nomIdx],
    status: 'vetoed',
    wasPrimaryBeforeVeto: Boolean(nominations[nomIdx].isPrimary),
    isPrimary: false,
    vetoedAt: new Date().toISOString()
  };

  const nextGrid = grid.filter((g) => g.nominationId !== nominationId);

  await updateDoc(ref, {
    nominations,
    [`participants.${uid}.grid`]: nextGrid,
    [`participants.${uid}.vetoesUsed`]: vetoesUsed + 1,
    updatedAt: serverTimestamp()
  });

  return true;
}

export async function executeSwapCard(challengeId, myUid, mySlotIndex, targetUid, targetSlotIndex) {
  if (!db || !challengeId || !myUid || !targetUid) throw new Error('Parâmetros inválidos.');
  if (myUid === targetUid) throw new Error('Escolha outro amigo para trocar.');

  const ref = doc(db, 'challenges', challengeId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Pool não encontrada.');

  const challenge = snap.data();
  if (isChallengeLocked(challenge)) {
    throw new Error('O prazo encerrou e a Carta Troca não pode mais ser usada.');
  }

  const me = challenge.participants?.[myUid];
  const target = challenge.participants?.[targetUid];
  if (!me || !target) throw new Error('Participante não encontrado.');

  if (me.swapUsed) {
    throw new Error('Você já usou sua Carta Troca neste desafio.');
  }
  if (target.wasSwappedTarget) {
    throw new Error(`${target.nickname} já recebeu uma troca de outro amigo e está protegido!`);
  }

  const myGrid = Array.isArray(me.grid) ? [...me.grid] : [];
  const targetGrid = Array.isArray(target.grid) ? [...target.grid] : [];

  const myGame = myGrid[mySlotIndex];
  const targetGame = targetGrid[targetSlotIndex];

  if (!myGame || !targetGame) {
    throw new Error('Selecione um jogo válido no seu grid e no grid do amigo.');
  }
  if (myGame.isMandatorySwap || targetGame.isMandatorySwap) {
    throw new Error('Jogos que já vieram de uma Troca são bloqueados e não podem ser trocados novamente.');
  }

  const myGameNorm = normalizeTitle(myGame.title);
  const targetGameNorm = normalizeTitle(targetGame.title);

  // Checa duplicatas nos grids
  if (myGrid.some((g, i) => i !== mySlotIndex && normalizeTitle(g.title) === targetGameNorm)) {
    throw new Error(`Você já tem "${targetGame.title}" no seu grid.`);
  }
  if (targetGrid.some((g, i) => i !== targetSlotIndex && normalizeTitle(g.title) === myGameNorm)) {
    throw new Error(`${target.nickname} já tem "${myGame.title}" no grid dele.`);
  }

  // Checa zerados/dropados de ambos os lados
  const [myBlocked, targetBlocked] = await Promise.all([
    getBlockedTitlesForUser(myUid),
    getBlockedTitlesForUser(targetUid)
  ]);

  if (myBlocked.finishedSet.has(targetGameNorm) || myBlocked.droppedSet.has(targetGameNorm)) {
    throw new Error(`Você já zerou ou dropou "${targetGame.title}"!`);
  }
  if (targetBlocked.finishedSet.has(myGameNorm) || targetBlocked.droppedSet.has(myGameNorm)) {
    throw new Error(`${target.nickname} já zerou ou dropou "${myGame.title}"!`);
  }

  // Efetua a troca: ambos ficam obrigatórios
  myGrid[mySlotIndex] = {
    ...targetGame,
    isMandatorySwap: true,
    isPrimaryNomination: false,
    swappedFromUid: targetUid,
    swappedFromName: target.nickname || 'Amigo',
    completed: false,
    completedAt: null
  };

  targetGrid[targetSlotIndex] = {
    ...myGame,
    isMandatorySwap: true,
    isPrimaryNomination: false,
    swappedFromUid: myUid,
    swappedFromName: me.nickname || 'Amigo',
    completed: false,
    completedAt: null
  };

  await updateDoc(ref, {
    [`participants.${myUid}.grid`]: myGrid,
    [`participants.${myUid}.swapUsed`]: true,
    [`participants.${targetUid}.grid`]: targetGrid,
    [`participants.${targetUid}.wasSwappedTarget`]: true,
    updatedAt: serverTimestamp()
  });

  return true;
}

export async function setChallengeGridGameCompleted(challengeId, uid, slotIndex, completed, vaultGameId = null) {
  if (!db || !challengeId || !uid) throw new Error('Parâmetros inválidos.');
  const ref = doc(db, 'challenges', challengeId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Pool não encontrada.');

  const challenge = snap.data();
  const participant = challenge.participants?.[uid];
  if (!participant) throw new Error('Participante não encontrado.');

  const grid = Array.isArray(participant.grid) ? [...participant.grid] : [];
  if (!grid[slotIndex]) throw new Error('Jogo não encontrado no grid.');

  grid[slotIndex] = {
    ...grid[slotIndex],
    completed: Boolean(completed),
    completedAt: completed ? new Date().toISOString() : null,
    vaultGameId: completed ? (vaultGameId || grid[slotIndex].vaultGameId || null) : null
  };

  await updateDoc(ref, {
    [`participants.${uid}.grid`]: grid,
    updatedAt: serverTimestamp()
  });

  return grid;
}

export async function toggleChallengeLock(challengeId, locked) {
  if (!db || !challengeId) throw new Error('Parâmetros inválidos.');
  await updateDoc(doc(db, 'challenges', challengeId), {
    locked: Boolean(locked),
    updatedAt: serverTimestamp()
  });
  return true;
}

export async function updateChallengeSettings(challengeId, updates) {
  if (!db || !challengeId) throw new Error('Parâmetros inválidos.');
  await updateDoc(doc(db, 'challenges', challengeId), {
    ...updates,
    updatedAt: serverTimestamp()
  });
  return true;
}

export async function saveRaffleResult(challengeId, raffleResult) {
  if (!db || !challengeId) throw new Error('Parâmetros inválidos.');
  await updateDoc(doc(db, 'challenges', challengeId), {
    raffleResult,
    updatedAt: serverTimestamp()
  });
  return true;
}

export async function deleteChallengePool(challengeId, requesterUid) {
  if (!db || !challengeId || !requesterUid) throw new Error('Parâmetros inválidos.');
  const ref = doc(db, 'challenges', challengeId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return true;
  const data = snap.data();
  if (data.creatorId !== requesterUid) {
    throw new Error('Apenas o criador da pool pode excluí-la.');
  }
  await deleteDoc(ref);
  return true;
}

export async function setPrimaryNomination(challengeId, fromUid, nominationId) {
  if (!db || !challengeId || !fromUid || !nominationId) throw new Error('Parâmetros inválidos.');
  const ref = doc(db, 'challenges', challengeId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Pool não encontrada.');

  const challenge = snap.data();
  if (isChallengeLocked(challenge)) {
    throw new Error('A pool está travada.');
  }

  const nominations = Array.isArray(challenge.nominations) ? [...challenge.nominations] : [];
  const nomIdx = nominations.findIndex((n) => n.id === nominationId);
  if (nomIdx < 0) throw new Error('Indicação não encontrada.');

  const nom = nominations[nomIdx];
  if (nom.fromUid !== fromUid) {
    throw new Error('Apenas quem fez a indicação pode defini-la como Principal.');
  }
  if (nom.status === 'vetoed') {
    throw new Error('Não é possível tornar Principal uma indicação já vetada.');
  }

  const targetUid = nom.targetUid;
  const gridSize = Number(challenge.gridSize ?? 8);
  const turningOn = !nom.isPrimary;

  // Atualiza flags isPrimary nas indicações do mesmo remetente para o mesmo alvo
  nominations.forEach((n, idx) => {
    if (n.fromUid === fromUid && n.targetUid === targetUid) {
      nominations[idx] = { ...n, isPrimary: idx === nomIdx ? turningOn : false };
    }
  });

  const targetParticipant = challenge.participants?.[targetUid];
  const updates = {
    nominations,
    updatedAt: serverTimestamp()
  };

  if (targetParticipant) {
    let targetGrid = Array.isArray(targetParticipant.grid) ? [...targetParticipant.grid] : [];

    // Remove do grid a principal anterior auto-adicionada por esse amigo (mantém se o amigo escolheu manualmente)
    targetGrid = targetGrid
      .filter((g) => !(g.nominatedBy === fromUid && g.isPrimaryNomination && g.autoAddedByPrimary !== false))
      .map((g) =>
        g.nominatedBy === fromUid && g.isPrimaryNomination
          ? { ...g, isPrimaryNomination: false }
          : g
      );

    if (turningOn) {
      const existingIdx = targetGrid.findIndex(
        (g) => g.nominationId === nom.id || normalizeTitle(g.title) === normalizeTitle(nom.title)
      );
      if (existingIdx >= 0) {
        targetGrid[existingIdx] = { ...targetGrid[existingIdx], isPrimaryNomination: true };
      } else {
        const slotObj = {
          nominationId: nom.id,
          rawgId: nom.rawgId || null,
          title: nom.title,
          imageUrl: nom.imageUrl || '',
          released: nom.released || '',
          genres: nom.genres || '',
          metacritic: nom.metacritic || null,
          pitch: nom.pitch || '',
          nominatedBy: nom.fromUid,
          nominatedByName: nom.fromName || 'Amigo',
          isMandatorySwap: false,
          isPrimaryNomination: true,
          autoAddedByPrimary: true,
          completed: false,
          completedAt: null,
          vaultGameId: null
        };
        if (targetGrid.length < gridSize) {
          targetGrid.push(slotObj);
        } else {
          const revIdx = [...targetGrid].reverse().findIndex((g) => !g.isMandatorySwap && !g.isPrimaryNomination);
          if (revIdx < 0) {
            throw new Error('O grid desse amigo já está cheio apenas com jogos obrigatórios.');
          }
          targetGrid[targetGrid.length - 1 - revIdx] = slotObj;
        }
      }
    }

    updates[`participants.${targetUid}.grid`] = targetGrid;
  }

  await updateDoc(ref, updates);
  return turningOn;
}

export async function unvetoNomination(challengeId, uid, nominationId) {
  if (!db || !challengeId || !uid || !nominationId) throw new Error('Parâmetros inválidos.');
  const ref = doc(db, 'challenges', challengeId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Pool não encontrada.');

  const challenge = snap.data();
  if (isChallengeLocked(challenge)) {
    throw new Error('O prazo encerrou e não é mais possível alterar vetos.');
  }

  const participant = challenge.participants?.[uid];
  if (!participant) throw new Error('Participante não encontrado.');

  const nominations = Array.isArray(challenge.nominations) ? [...challenge.nominations] : [];
  const nomIdx = nominations.findIndex((n) => n.id === nominationId && n.targetUid === uid);
  if (nomIdx < 0) throw new Error('Indicação não encontrada.');

  const nom = nominations[nomIdx];
  if (nom.status !== 'vetoed') {
    throw new Error('Esta indicação não está vetada.');
  }

  // Se era Principal antes do veto e o amigo não definiu outra Principal nesse meio tempo, restaura como Principal
  const friendAlreadyHasAnotherPrimary = nominations.some(
    (n, i) => i !== nomIdx && n.fromUid === nom.fromUid && n.targetUid === uid && n.status !== 'vetoed' && n.isPrimary
  );
  const restorePrimary = Boolean(nom.wasPrimaryBeforeVeto) && !friendAlreadyHasAnotherPrimary;

  nominations[nomIdx] = {
    ...nom,
    status: 'active',
    isPrimary: restorePrimary,
    wasPrimaryBeforeVeto: false,
    vetoedAt: null
  };

  const nextVetoesUsed = Math.max(0, Number(participant.vetoesUsed || 0) - 1);
  const updates = {
    nominations,
    [`participants.${uid}.vetoesUsed`]: nextVetoesUsed,
    updatedAt: serverTimestamp()
  };

  if (restorePrimary) {
    const gridSize = Number(challenge.gridSize ?? 8);
    const grid = Array.isArray(participant.grid) ? [...participant.grid] : [];
    const exists = grid.some(
      (g) => g.nominationId === nom.id || normalizeTitle(g.title) === normalizeTitle(nom.title)
    );
    if (!exists && grid.length < gridSize) {
      grid.push({
        nominationId: nom.id,
        rawgId: nom.rawgId || null,
        title: nom.title,
        imageUrl: nom.imageUrl || '',
        released: nom.released || '',
        genres: nom.genres || '',
        metacritic: nom.metacritic || null,
        pitch: nom.pitch || '',
        nominatedBy: nom.fromUid,
        nominatedByName: nom.fromName || 'Amigo',
        isMandatorySwap: false,
        isPrimaryNomination: true,
        autoAddedByPrimary: true,
        completed: false,
        completedAt: null,
        vaultGameId: null
      });
      updates[`participants.${uid}.grid`] = grid;
    }
  }

  await updateDoc(ref, updates);
  return true;
}