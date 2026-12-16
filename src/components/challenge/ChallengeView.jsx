import React, { useState, useEffect, useMemo } from 'react';
import {
  Trophy,
  Plus,
  Send,
  ArrowLeftRight,
  Ban,
  Users,
  Dices,
  Gamepad2,
  AlertTriangle
} from 'lucide-react';
import {
  calculateChallengePot,
  getFriendBalanceRules,
  isChallengeLocked,
  getDaysUntilDeadline,
  toggleGridSelection,
  vetoNomination,
  unvetoNomination,
  setPrimaryNomination,
  removeNomination,
  setChallengeGridGameCompleted,
  toggleChallengeLock,
  deleteChallengePool,
  addFriendToChallenge,
  removeParticipantFromChallenge,
  normalizeTitle
} from '../../services/challengeService';
import { getProfile } from '../../services/profileService';
import { saveRouletteItems } from '../../services/rouletteStorageService';
import HubFinishModal from '../hub/HubFinishModal';
import ChallengeHeroBanner from './ChallengeHeroBanner';
import ChallengeGridSection from './ChallengeGridSection';
import ChallengeNominationsSection from './ChallengeNominationsSection';
import ChallengePoolSection from './ChallengePoolSection';
import CreateJoinPoolModal from './CreateJoinPoolModal';
import NominateGameModal from './NominateGameModal';
import SwapCardModal from './SwapCardModal';
import PotRaffleModal from './PotRaffleModal';

export default function ChallengeView({
  user,
  profile,
  games = [],
  challenges = [],
  selectedChallengeId,
  onSelectChallengeId,
  onAddGame,
  onUpdateGame,
  onGoToRoulette
}) {
  const [subTab, setSubTab] = useState('grid');
  const [showCreateJoin, setShowCreateJoin] = useState(false);
  const [nominateModalTarget, setNominateModalTarget] = useState(null);
  const [showSwapModal, setShowSwapModal] = useState(false);
  const [showRaffleModal, setShowRaffleModal] = useState(false);
  const [finishTarget, setFinishTarget] = useState(null);
  const [actionError, setActionError] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [friendProfiles, setFriendProfiles] = useState([]);

  const activeChallenge = useMemo(() => {
    if (!challenges.length) return null;
    return challenges.find((c) => c.id === selectedChallengeId) || challenges[0];
  }, [challenges, selectedChallengeId]);

  useEffect(() => {
    const ids = profile?.friends || [];
    if (!ids.length) {
      setFriendProfiles([]);
      return;
    }
    let mounted = true;
    Promise.all(ids.map((id) => getProfile(id).catch(() => null))).then((res) => {
      if (mounted) setFriendProfiles(res.filter(Boolean));
    });
    return () => {
      mounted = false;
    };
  }, [profile?.friends]);

  const potInfo = useMemo(() => calculateChallengePot(activeChallenge), [activeChallenge]);
  const locked = useMemo(() => isChallengeLocked(activeChallenge), [activeChallenge]);
  const daysLeft = useMemo(
    () => getDaysUntilDeadline(activeChallenge?.deadline),
    [activeChallenge?.deadline]
  );
  const balanceRules = useMemo(
    () => getFriendBalanceRules(activeChallenge, user?.uid),
    [activeChallenge, user?.uid]
  );

  const vaultGamesByNorm = useMemo(() => {
    const map = new Map();
    games.forEach((g) => {
      const norm = normalizeTitle(g.title);
      if (norm) map.set(norm, g);
    });
    return map;
  }, [games]);

  const me = activeChallenge?.participants?.[user?.uid];
  const myGrid = Array.isArray(me?.grid) ? me.grid : [];
  const gridSize = Number(activeChallenge?.gridSize ?? 8);
  const maxVetoes = Number(activeChallenge?.maxVetoes ?? 2);
  const vetoesLeft = Math.max(0, maxVetoes - Number(me?.vetoesUsed || 0));
  const isCreator = activeChallenge?.creatorId === user?.uid;

  const allNoms = Array.isArray(activeChallenge?.nominations) ? activeChallenge.nominations : [];
  const receivedNoms = useMemo(
    () => allNoms.filter((n) => n.targetUid === user?.uid),
    [allNoms, user?.uid]
  );
  const sentNoms = useMemo(
    () => allNoms.filter((n) => n.fromUid === user?.uid),
    [allNoms, user?.uid]
  );

  const pendingReplacements = useMemo(() => {
    const maxNom = Number(activeChallenge?.maxNominationsPerFriend ?? 4);
    const byTarget = {};
    sentNoms.forEach((n) => {
      if (!byTarget[n.targetUid]) byTarget[n.targetUid] = { active: 0, vetoed: 0 };
      if (n.status === 'vetoed') byTarget[n.targetUid].vetoed += 1;
      else byTarget[n.targetUid].active += 1;
    });
    return Object.entries(byTarget)
      .filter(([, counts]) => counts.vetoed > 0 && counts.active < maxNom)
      .map(([uid]) => activeChallenge?.participants?.[uid]?.nickname || 'Amigo');
  }, [sentNoms, activeChallenge]);

  const myBreakdown = potInfo.participantBreakdown.find((p) => p.uid === user?.uid);

  const runAction = async (fn) => {
    setActionError('');
    setActionBusy(true);
    try {
      await fn();
    } catch (err) {
      setActionError(err.message || 'Ocorreu um erro.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleCardCheckClick = (slotIndex, game) => {
    if (game.completed) {
      runAction(() => setChallengeGridGameCompleted(activeChallenge.id, user.uid, slotIndex, false, null));
      return;
    }
    setFinishTarget({ slotIndex, game });
  };

  const handleConfirmFinishModal = async (payload, existingVaultId) => {
    if (!finishTarget || !activeChallenge) return;
    let savedId = existingVaultId || null;
    if (existingVaultId && onUpdateGame) {
      await onUpdateGame(existingVaultId, payload);
      savedId = existingVaultId;
    } else if (onAddGame) {
      const created = await onAddGame(payload);
      savedId = created?.id || null;
    }
    await setChallengeGridGameCompleted(
      activeChallenge.id,
      user.uid,
      finishTarget.slotIndex,
      true,
      savedId
    );
    setFinishTarget(null);
  };

  const handleSendPendingToRoulette = () => {
    const pending = myGrid.filter((g) => !g.completed);
    if (!pending.length) return;
    const rouletteItems = pending.map((g, i) => ({
      id: `d27_${g.nominationId || i}`,
      title: g.title,
      imageUrl: g.imageUrl || '',
      genres: g.genres || '',
      source: 'Desafio 2027'
    }));
    saveRouletteItems(rouletteItems);
    onGoToRoulette?.();
  };

  if (!activeChallenge) {
    return (
      <div className="space-y-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#161209] via-surface-container to-[#0d1514] border border-amber-500/30 p-8 sm:p-10 shadow-2xl">
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
          <div className="relative max-w-2xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-mono font-bold tracking-wider uppercase">
              <Trophy className="w-3.5 h-3.5" />
              Evento Anual da Rapaziada
            </div>

            <h2 className="text-3xl sm:text-4xl font-gamer font-extrabold tracking-wide text-white leading-tight">
              Desafio <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400">2027</span>
            </h2>

            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
              Fecha uma pool com a rapaziada: todo mundo indica uns jogos pros outros,
              você monta seu <strong>grid de 8 jogos</strong> pegando um pouco de cada amigo, tem direito a{' '}
              <strong>2 Vetos</strong> e <strong>1 Carta Troca</strong> até o prazo limite, e cada jogo
              que ficar sem zerar engorda o <strong>Pote de Gift Card Steam</strong> pro sorteio no fim do ano!
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-3.5 rounded-2xl bg-black/30 border border-white/10">
                <div className="text-amber-400 font-gamer font-bold text-sm">8 Jogos no Grid</div>
                <div className="text-xs text-zinc-400 mt-1">Sem data fixa. Vai zerando no seu ritmo ao longo de 2027.</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-black/30 border border-white/10">
                <div className="text-purple-400 font-gamer font-bold text-sm">2 Vetos + 1 Troca</div>
                <div className="text-xs text-zinc-400 mt-1">Veta o que não quiser ou troca 1 jogo obrigatório com um amigo.</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-black/30 border border-white/10">
                <div className="text-emerald-400 font-gamer font-bold text-sm">Pote Steam</div>
                <div className="text-xs text-zinc-400 mt-1">R$ 20 pra entrar + R$ 10 por jogo não zerado no sorteio final!</div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowCreateJoin(true)}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-gamer font-bold text-sm tracking-wide shadow-lg shadow-amber-500/25 transition-all active:scale-95 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Criar Pool ou Entrar com Código
              </button>
            </div>
          </div>
        </div>

        {showCreateJoin && (
          <CreateJoinPoolModal
            user={user}
            profile={profile}
            onClose={() => setShowCreateJoin(false)}
            onSuccess={(id) => onSelectChallengeId?.(id)}
          />
        )}
      </div>
    );
  }

  const existingVaultForFinish = finishTarget
    ? vaultGamesByNorm.get(normalizeTitle(finishTarget.game.title)) || null
    : null;

  const friendsNotInPool = friendProfiles.filter(
    (fp) => !(activeChallenge.participantIds || []).includes(fp.id)
  );

  return (
    <div className="space-y-6">
      <ChallengeHeroBanner
        challenges={challenges}
        activeChallenge={activeChallenge}
        potInfo={potInfo}
        locked={locked}
        daysLeft={daysLeft}
        isCreator={isCreator}
        actionBusy={actionBusy}
        onSelectChallengeId={onSelectChallengeId}
        onToggleLock={() => runAction(() => toggleChallengeLock(activeChallenge.id, !activeChallenge.locked))}
        onDeletePool={() => runAction(() => deleteChallengePool(activeChallenge.id, user.uid))}
        onOpenCreateJoin={() => setShowCreateJoin(true)}
        onOpenRaffle={() => setShowRaffleModal(true)}
        onOpenNominate={() => setNominateModalTarget({ targetUid: null })}
      />

      {actionError && (
        <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-center justify-between">
          <span>{actionError}</span>
          <button onClick={() => setActionError('')} className="text-rose-200 hover:text-white font-bold ml-3 cursor-pointer">
            OK
          </button>
        </div>
      )}

      {!locked && pendingReplacements.length > 0 && (
        <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Você teve indicação <strong>vetada</strong> por <strong>{pendingReplacements.join(', ')}</strong>! Envie outro jogo no lugar.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setNominateModalTarget({ targetUid: null })}
            className="px-3 py-1 rounded-lg bg-amber-500 text-black font-gamer font-bold text-[11px] cursor-pointer"
          >
            Repor Agora
          </button>
        </div>
      )}

      {/* SUB-NAVEGAÇÃO + CARTAS ESPECIAIS */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1.5 p-1 rounded-2xl bg-surface-container border border-border">
          <button
            type="button"
            onClick={() => setSubTab('grid')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-gamer font-bold transition-all cursor-pointer ${
              subTab === 'grid'
                ? 'bg-accent-subtle text-accent-bright border border-accent/40'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
            Meu Grid ({myGrid.length}/{gridSize})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('nominations')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-gamer font-bold transition-all cursor-pointer ${
              subTab === 'nominations'
                ? 'bg-accent-subtle text-accent-bright border border-accent/40'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Send className="w-4 h-4" />
            Indicações ({receivedNoms.filter((n) => n.status !== 'vetoed').length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('pool')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-gamer font-bold transition-all cursor-pointer ${
              subTab === 'pool'
                ? 'bg-accent-subtle text-accent-bright border border-accent/40'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            Pool & Placar
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container border border-border text-xs font-mono">
            <Ban className="w-3.5 h-3.5 text-rose-400" />
            <span className="text-zinc-400">Vetos:</span>
            <strong className={vetoesLeft > 0 ? 'text-white' : 'text-zinc-500'}>
              {vetoesLeft}/{maxVetoes}
            </strong>
          </div>

          <button
            type="button"
            disabled={locked || Boolean(me?.swapUsed)}
            onClick={() => setShowSwapModal(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-gamer font-bold transition-all ${
              locked || me?.swapUsed
                ? 'bg-surface/40 border-border text-zinc-500 cursor-not-allowed'
                : 'bg-purple-500/15 hover:bg-purple-500/25 border-purple-500/40 text-purple-300 cursor-pointer'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            {me?.swapUsed ? 'Troca Usada' : 'Carta Troca (1)'}
          </button>

          {myGrid.some((g) => !g.completed) && (
            <button
              type="button"
              onClick={handleSendPendingToRoulette}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-gamer font-bold transition-all cursor-pointer"
            >
              <Dices className="w-3.5 h-3.5" />
              Roletar Pendentes
            </button>
          )}
        </div>
      </div>

      {subTab === 'grid' && (
        <ChallengeGridSection
          activeChallenge={activeChallenge}
          currentUserId={user?.uid}
          receivedNoms={receivedNoms}
          myGrid={myGrid}
          gridSize={gridSize}
          locked={locked}
          actionBusy={actionBusy}
          myBreakdown={myBreakdown}
          balanceRules={balanceRules}
          vaultGamesByNorm={vaultGamesByNorm}
          onOpenNominations={() => setSubTab('nominations')}
          onCardCheckClick={handleCardCheckClick}
          onSyncVaultCompleted={(idx, vaultId) =>
            runAction(() => setChallengeGridGameCompleted(activeChallenge.id, user.uid, idx, true, vaultId))
          }
          vetoesLeft={vetoesLeft}
          onVetoSlot={(nomId) => runAction(() => vetoNomination(activeChallenge.id, user.uid, nomId))}
          onUnveto={(nomId) => runAction(() => unvetoNomination(activeChallenge.id, user.uid, nomId))}
          onSelectNominationForGrid={(nom) => runAction(() => toggleGridSelection(activeChallenge.id, user.uid, nom))}
          onRemoveFromGrid={(slot) =>
            runAction(() =>
              toggleGridSelection(activeChallenge.id, user.uid, {
                id: slot.nominationId,
                title: slot.title
              })
            )
          }
        />
      )}

      {subTab === 'nominations' && (
        <ChallengeNominationsSection
          activeChallenge={activeChallenge}
          myGrid={myGrid}
          gridSize={gridSize}
          receivedNoms={receivedNoms}
          sentNoms={sentNoms}
          locked={locked}
          actionBusy={actionBusy}
          vetoesLeft={vetoesLeft}
          onToggleGrid={(nom) => runAction(() => toggleGridSelection(activeChallenge.id, user.uid, nom))}
          onVeto={(nomId) => runAction(() => vetoNomination(activeChallenge.id, user.uid, nomId))}
          onOpenNominate={(uid) => setNominateModalTarget({ targetUid: uid })}
          onRemoveNomination={(nomId) => runAction(() => removeNomination(activeChallenge.id, nomId, user.uid))}
          onTogglePrimary={(nomId) => runAction(() => setPrimaryNomination(activeChallenge.id, user.uid, nomId))}
          onUnveto={(nomId) => runAction(() => unvetoNomination(activeChallenge.id, user.uid, nomId))}
        />
      )}

      {subTab === 'pool' && (
        <ChallengePoolSection
          activeChallenge={activeChallenge}
          user={user}
          potInfo={potInfo}
          gridSize={gridSize}
          locked={locked}
          isCreator={isCreator}
          actionBusy={actionBusy}
          friendsNotInPool={friendsNotInPool}
          onAddFriend={(fid) => runAction(() => addFriendToChallenge(activeChallenge.id, fid))}
          onOpenNominate={(uid) => setNominateModalTarget({ targetUid: uid })}
          onRemoveParticipant={(uid) => runAction(() => removeParticipantFromChallenge(activeChallenge.id, uid, user.uid))}
        />
      )}

      {showCreateJoin && (
        <CreateJoinPoolModal
          user={user}
          profile={profile}
          onClose={() => setShowCreateJoin(false)}
          onSuccess={(id) => onSelectChallengeId?.(id)}
        />
      )}

      {nominateModalTarget !== null && (
        <NominateGameModal
          challenge={activeChallenge}
          currentUser={user}
          currentProfile={profile}
          initialTargetUid={nominateModalTarget.targetUid}
          onClose={() => setNominateModalTarget(null)}
        />
      )}

      {showSwapModal && (
        <SwapCardModal
          challenge={activeChallenge}
          currentUser={user}
          onClose={() => setShowSwapModal(false)}
        />
      )}

      {showRaffleModal && (
        <PotRaffleModal
          challenge={activeChallenge}
          isCreator={isCreator}
          onClose={() => setShowRaffleModal(false)}
        />
      )}

      {finishTarget && (
        <HubFinishModal
          game={finishTarget.game}
          existingVaultGame={existingVaultForFinish}
          onClose={() => setFinishTarget(null)}
          onConfirm={handleConfirmFinishModal}
        />
      )}
    </div>
  );
}