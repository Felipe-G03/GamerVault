import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
  onSnapshot,
  getDoc,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

const VAULTPLAY_COLLECTION = 'vaultplay_sessions';

/**
 * Gera um código legível de 6 caracteres (ex: VP-7492)
 */
export function generateRoomCode() {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let result = 'VP-';
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Inicializa os slots padrões de uma sala (1 a 4 jogadores)
 */
function createInitialSlots(hostUser, profile) {
  return [
    {
      slotIndex: 1,
      role: 'host',
      userId: hostUser?.uid || 'host_local',
      userName: profile?.nickname || hostUser?.displayName || 'Piloto (Host)',
      isOccupied: true,
      ready: true,
      controllerType: 'Físico Local (Player 1)',
      pingMs: 0,
      permission: 'full',
    },
    {
      slotIndex: 2,
      role: 'guest',
      userId: null,
      userName: 'Aguardando Amigo...',
      isOccupied: false,
      ready: false,
      controllerType: 'Xbox 360 Virtual #1',
      pingMs: null,
      permission: 'gamepad_only',
    },
    {
      slotIndex: 3,
      role: 'guest',
      userId: null,
      userName: 'Aguardando Amigo...',
      isOccupied: false,
      ready: false,
      controllerType: 'Xbox 360 Virtual #2',
      pingMs: null,
      permission: 'gamepad_only',
    },
    {
      slotIndex: 4,
      role: 'guest',
      userId: null,
      userName: 'Aguardando Amigo...',
      isOccupied: false,
      ready: false,
      controllerType: 'Xbox 360 Virtual #3',
      pingMs: null,
      permission: 'gamepad_only',
    },
  ];
}

/**
 * Normaliza qualquer formato de código ou ID de sala para o padrão do Firestore (ex: "VP-3AJR" ou "3ajr" -> "room_VP_3AJR")
 */
export function normalizeRoomId(roomCodeOrId) {
  if (!roomCodeOrId) return '';
  const str = String(roomCodeOrId).trim();
  if (str.startsWith('room_')) return str;
  const clean = str.toUpperCase().replace(/^VP-?/, '').replace(/[^A-Z0-9]/g, '');
  return `room_VP_${clean}`;
}

/**
 * Cria uma nova sessão de VaultPlay Together
 */
export async function createVaultPlaySession({
  hostUser,
  profile,
  gameTitle = 'Jogo Local Co-op',
  gameImage = null,
  maxPlayers = 2,
  resolution = '1080p',
  fps = 60,
  engine = 'webrtc_p2p'
}) {
  const roomCode = generateRoomCode();
  const sessionDocId = normalizeRoomId(roomCode);

  const sessionData = {
    id: sessionDocId,
    roomCode,
    castId: sessionDocId,
    hostId: hostUser?.uid || 'local_user',
    hostName: profile?.nickname || hostUser?.displayName || 'Host',
    gameTitle,
    gameImage,
    maxPlayers,
    resolution,
    fps,
    engine,
    status: 'lobby', // 'lobby' | 'in_game' | 'ended'
    slots: createInitialSlots(hostUser, profile),
    settings: {
      blockKeyboardMouse: true, // Apenas gamepad é permitido aos convidados
      pauseOnAltTab: true,
      deadzone: 0.08,
      allowRumble: true,
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  if (db) {
    const docRef = doc(db, VAULTPLAY_COLLECTION, sessionDocId);
    await setDoc(docRef, sessionData);
  }

  return { sessionDocId, roomCode, sessionData };
}

/**
 * Entra em uma sala existente pelo código ou ID
 */
export async function joinVaultPlaySession({ roomCodeOrId, guestUser, profile }) {
  if (!db) return { success: false, error: 'Banco de dados não disponível' };

  try {
    const cleanId = normalizeRoomId(roomCodeOrId);

    const docRef = doc(db, VAULTPLAY_COLLECTION, cleanId);
    const snap = await getDoc(docRef);

    if (!snap.exists()) {
      return { success: false, error: 'Sala não encontrada. Verifique se o Host já clicou em Iniciar Sala.' };
    }

    const data = snap.data();
    if (data.status === 'ended') {
      return { success: false, error: 'Esta sessão de jogo já foi encerrada.' };
    }

    const currentUserId = guestUser?.uid || 'guest_temp';
    const slots = [...data.slots];

    // Se o jogador já estava ocupando um slot nessa sala, reutiliza em vez de criar um slot duplicado
    let targetSlotIdx = slots.findIndex(s => s.isOccupied && s.userId === currentUserId);

    // Se é um jogador novo, procura o primeiro slot vago de convidado
    if (targetSlotIdx === -1) {
      targetSlotIdx = slots.findIndex(s => !s.isOccupied && s.role === 'guest');
    }

    if (targetSlotIdx === -1) {
      return { success: false, error: 'A sala já atingiu o limite de jogadores.' };
    }

    slots[targetSlotIdx] = {
      ...slots[targetSlotIdx],
      userId: currentUserId,
      userName: profile?.nickname || guestUser?.displayName || `Jogador ${targetSlotIdx + 1}`,
      isOccupied: true,
      ready: true,
      pingMs: 14, // Estimativa inicial
    };

    await updateDoc(docRef, {
      slots,
      updatedAt: serverTimestamp()
    });

    return { 
      success: true, 
      sessionDocId: cleanId, 
      slotAssigned: targetSlotIdx + 1,
      sessionData: { ...data, slots }
    };
  } catch (err) {
    console.error('Erro ao entrar na sala do VaultPlay:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Escuta atualizações de uma sala específica em tempo real
 */
export function listenToVaultPlaySession(sessionDocId, onUpdate) {
  if (!db || !sessionDocId) return () => {};

  const docRef = doc(db, VAULTPLAY_COLLECTION, sessionDocId);
  return onSnapshot(docRef, (snap) => {
    if (snap.exists()) {
      onUpdate(snap.data());
    } else {
      onUpdate(null);
    }
  }, (err) => {
    console.error('Erro no listener da sessão do VaultPlay:', err);
  });
}

/**
 * Atualiza status da sala (ex: de lobby para in_game)
 */
export async function updateVaultPlayStatus(sessionDocId, status) {
  if (!db || !sessionDocId) return;
  try {
    const docRef = doc(db, VAULTPLAY_COLLECTION, sessionDocId);
    await updateDoc(docRef, {
      status,
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    console.error('Erro ao atualizar status da sessão:', err);
  }
}

/**
 * Atualiza opções de controle de um slot (ex: permissão, desconexão)
 */
export async function updateSlotOptions(sessionDocId, slotIndex, partialOptions) {
  if (!db || !sessionDocId) return;
  try {
    const docRef = doc(db, VAULTPLAY_COLLECTION, sessionDocId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return;

    const data = snap.data();
    const slots = data.slots.map(s => {
      if (s.slotIndex === slotIndex) {
        return { ...s, ...partialOptions };
      }
      return s;
    });

    await updateDoc(docRef, {
      slots,
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    console.error('Erro ao atualizar opções do slot:', err);
  }
}

/**
 * Remove um jogador de um slot específico (Kick / Liberar Slot travado)
 */
export async function kickVaultPlaySlot(sessionDocId, slotIndex) {
  if (!db || !sessionDocId) return { success: false };
  try {
    const docRef = doc(db, VAULTPLAY_COLLECTION, sessionDocId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return { success: false };

    const data = snap.data();
    const slots = data.slots.map(s => {
      if (s.slotIndex === slotIndex) {
        return {
          ...s,
          userId: null,
          userName: 'Aguardando Amigo...',
          isOccupied: false,
          ready: false,
          pingMs: null
        };
      }
      return s;
    });

    await updateDoc(docRef, {
      slots,
      updatedAt: serverTimestamp()
    });
    return { success: true };
  } catch (err) {
    console.error('Erro ao kickar jogador do slot:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Encerra a sessão do VaultPlay
 */
export async function endVaultPlaySession(sessionDocId) {
  if (!db || !sessionDocId) return;
  try {
    const docRef = doc(db, VAULTPLAY_COLLECTION, sessionDocId);
    await deleteDoc(docRef);
  } catch (err) {
    console.error('Erro ao encerrar sessão do VaultPlay:', err);
  }
}

/**
 * Formata um pacote de input ultraleve para transmissão via WebRTC DataChannel
 */
export function packGamepadInput(slotIndex, padState) {
  // Converte os 17 botões booleanos para um bitmask de 32 bits (4 bytes)
  let bitmask = 0;
  for (let i = 0; i < 17; i++) {
    if (padState.buttons[i]) {
      bitmask |= (1 << i);
    }
  }

  return {
    type: 'GP_INPUT',
    slot: slotIndex,
    btn: bitmask,
    axes: [
      Math.round(padState.axes.lx * 1000) / 1000,
      Math.round(padState.axes.ly * 1000) / 1000,
      Math.round(padState.axes.rx * 1000) / 1000,
      Math.round(padState.axes.ry * 1000) / 1000,
    ],
    lt: Math.round(padState.triggerValues.lt * 1000) / 1000,
    rt: Math.round(padState.triggerValues.rt * 1000) / 1000,
    ts: performance.now(),
  };
}
