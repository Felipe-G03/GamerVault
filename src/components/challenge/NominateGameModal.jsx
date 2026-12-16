import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Search,
  Send,
  Loader2,
  Ban,
  CheckCircle2,
  Sparkles,
  AlertTriangle,
  Gamepad2,
  MessageSquareQuote,
  Star
} from 'lucide-react';
import { searchRawgGames } from '../../config/rawg';
import {
  getBlockedTitlesForUser,
  nominateGameForFriend,
  normalizeTitle
} from '../../services/challengeService';

export default function NominateGameModal({
  challenge,
  currentUser,
  currentProfile,
  initialTargetUid = null,
  onClose
}) {
  const otherParticipants = useMemo(() => {
    const obj = challenge?.participants || {};
    return (challenge?.participantIds || Object.keys(obj))
      .filter((uid) => uid !== currentUser?.uid)
      .map((uid) => obj[uid] || { uid, nickname: 'Amigo' });
  }, [challenge, currentUser]);

  const [targetUid, setTargetUid] = useState(
    initialTargetUid || otherParticipants[0]?.uid || ''
  );
  const [blockedInfo, setBlockedInfo] = useState({
    loading: false,
    finishedSet: new Set(),
    droppedSet: new Set()
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedGame, setSelectedGame] = useState(null);
  const [manualTitle, setManualTitle] = useState('');
  const [manualMode, setManualMode] = useState(false);
  const [pitch, setPitch] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Carrega jogos zerados e dropados do amigo selecionado
  useEffect(() => {
    if (!targetUid) return;
    let active = true;
    setBlockedInfo((prev) => ({ ...prev, loading: true }));
    getBlockedTitlesForUser(targetUid)
      .then((res) => {
        if (active) {
          setBlockedInfo({
            loading: false,
            finishedSet: res.finishedSet,
            droppedSet: res.droppedSet
          });
        }
      })
      .catch(() => {
        if (active) {
          setBlockedInfo({
            loading: false,
            finishedSet: new Set(),
            droppedSet: new Set()
          });
        }
      });
    return () => {
      active = false;
    };
  }, [targetUid]);

  // Busca na RAWG com debounce
  useEffect(() => {
    if (manualMode) return;
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await searchRawgGames(q, 1);
        setSearchResults(res || []);
      } catch (err) {
        console.warn('Erro busca RAWG:', err);
      } finally {
        setIsSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery, manualMode]);

  if (typeof document === 'undefined') return null;

  const maxNom = Number(challenge?.maxNominationsPerFriend ?? 4);
  const allNoms = Array.isArray(challenge?.nominations) ? challenge.nominations : [];

  const activeNomsForTarget = allNoms.filter(
    (n) => n.targetUid === targetUid && n.status !== 'vetoed'
  );
  const myActiveNomsForTarget = activeNomsForTarget.filter(
    (n) => n.fromUid === currentUser?.uid
  );
  const myVetoedNomsForTarget = allNoms.filter(
    (n) => n.targetUid === targetUid && n.fromUid === currentUser?.uid && n.status === 'vetoed'
  );

  const alreadyNominatedSet = new Set(
    activeNomsForTarget.map((n) => normalizeTitle(n.title))
  );

  const getBlockReason = (title) => {
    const norm = normalizeTitle(title);
    if (!norm) return null;
    if (blockedInfo.finishedSet.has(norm)) return 'Já Zerou';
    if (blockedInfo.droppedSet.has(norm)) return 'Dropado';
    if (alreadyNominatedSet.has(norm)) return 'Já Indicado';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const gameToSend = manualMode
      ? { title: manualTitle.trim(), imageUrl: '', released: '2027', genres: 'Lançamento / Manual' }
      : selectedGame;

    if (!targetUid) {
      setError('Selecione um amigo da pool.');
      return;
    }
    if (!gameToSend?.title) {
      setError('Selecione um jogo na busca ou digite o nome manualmente.');
      return;
    }

    setSubmitting(true);
    try {
      const fromName = currentProfile?.nickname || currentUser?.email?.split('@')[0] || 'Amigo';
      await nominateGameForFriend(
        challenge.id,
        currentUser.uid,
        fromName,
        targetUid,
        gameToSend,
        pitch,
        isPrimary
      );
      setSuccessMsg(`"${gameToSend.title}" indicado com sucesso!`);
      setSelectedGame(null);
      setManualTitle('');
      setPitch('');
      setIsPrimary(false);
      setSearchQuery('');
      setSearchResults([]);
    } catch (err) {
      setError(err.message || 'Erro ao indicar jogo.');
    } finally {
      setSubmitting(false);
    }
  };

  const targetFriend = otherParticipants.find((p) => p.uid === targetUid);
  const remainingSlots = Math.max(0, maxNom - myActiveNomsForTarget.length);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-surface-container border border-border shadow-2xl text-white overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/60 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-gamer font-bold tracking-wide">
                Indicar Jogo para Amigo
              </h2>
              <p className="text-xs text-zinc-400">
                Jogos já zerados ou dropados pelo amigo são bloqueados automaticamente
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-surface transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 overflow-y-auto custom-scrollbar">
          {otherParticipants.length === 0 ? (
            <div className="p-6 text-center rounded-xl bg-surface border border-border text-zinc-400 text-sm">
              Ainda não há outros amigos na pool. Convide amigos usando o código da pool primeiro!
            </div>
          ) : (
            <>
              {/* Seleção do Amigo */}
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-2">
                  Indicar para qual amigo?
                </label>
                <div className="flex flex-wrap gap-2">
                  {otherParticipants.map((p) => {
                    const activeCount = allNoms.filter(
                      (n) => n.targetUid === p.uid && n.fromUid === currentUser?.uid && n.status !== 'vetoed'
                    ).length;
                    const vetoedCount = allNoms.filter(
                      (n) => n.targetUid === p.uid && n.fromUid === currentUser?.uid && n.status === 'vetoed'
                    ).length;
                    const isSelected = p.uid === targetUid;
                    return (
                      <button
                        key={p.uid}
                        type="button"
                        onClick={() => {
                          setTargetUid(p.uid);
                          setSelectedGame(null);
                          setError('');
                          setSuccessMsg('');
                        }}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                            : 'bg-surface border-border text-zinc-300 hover:border-white/20'
                        }`}
                      >
                        <span>{p.nickname}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                            activeCount >= maxNom
                              ? 'bg-emerald-500/25 text-emerald-300'
                              : 'bg-white/10 text-zinc-300'
                          }`}
                        >
                          {activeCount}/{maxNom}
                        </span>
                        {vetoedCount > 0 && activeCount < maxNom && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-rose-500/25 text-rose-300 font-mono">
                            Repor!
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Alerta de reposição de veto */}
              {myVetoedNomsForTarget.length > 0 && remainingSlots > 0 && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>{targetFriend?.nickname}</strong> vetou{' '}
                    {myVetoedNomsForTarget.map((n) => `"${n.title}"`).join(', ')}. Indique outro jogo no lugar!
                  </span>
                </div>
              )}

              {remainingSlots === 0 ? (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Você já completou suas {maxNom} indicações para <strong>{targetFriend?.nickname}</strong>!
                    Se ele usar um Veto em alguma, uma vaga abre automaticamente aqui.
                  </span>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Toggle busca RAWG vs Manual */}
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                      Buscar Jogo (lançados ou previstos para 2027)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setManualMode(!manualMode);
                        setSelectedGame(null);
                      }}
                      className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 underline cursor-pointer"
                    >
                      {manualMode ? 'Voltar para busca RAWG' : 'Jogo ainda não está na RAWG? Digitar nome'}
                    </button>
                  </div>

                  {manualMode ? (
                    <div>
                      <input
                        type="text"
                        value={manualTitle}
                        onChange={(e) => setManualTitle(e.target.value)}
                        placeholder="Ex: GTA VI, Hollow Knight: Silksong..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border focus:border-emerald-500/60 focus:outline-none text-sm text-white"
                      />
                      {manualTitle.trim() && getBlockReason(manualTitle) && (
                        <p className="mt-1.5 text-xs text-rose-400 flex items-center gap-1.5">
                          <Ban className="w-3.5 h-3.5" />
                          Bloqueado: {getBlockReason(manualTitle)} por {targetFriend?.nickname}
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      {/* Campo de busca */}
                      <div className="relative">
                        <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Digite o nome do jogo..."
                          className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-surface border border-border focus:border-emerald-500/60 focus:outline-none text-sm text-white"
                        />
                        {(isSearching || blockedInfo.loading) && (
                          <Loader2 className="w-4 h-4 text-emerald-400 animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
                        )}
                      </div>

                      {/* Jogo selecionado */}
                      {selectedGame && (
                        <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/40">
                          {selectedGame.imageUrl ? (
                            <img
                              src={selectedGame.imageUrl}
                              alt={selectedGame.title}
                              className="w-16 h-11 rounded-lg object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-16 h-11 rounded-lg bg-surface flex items-center justify-center shrink-0">
                              <Gamepad2 className="w-5 h-5 text-zinc-500" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-white truncate">
                              {selectedGame.title}
                            </div>
                            <div className="text-[11px] text-zinc-400 truncate">
                              {selectedGame.released || 'A anunciar'} {selectedGame.genres ? `• ${selectedGame.genres}` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedGame(null)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      {/* Resultados da busca */}
                      {!selectedGame && searchResults.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
                          {searchResults.map((g) => {
                            const blockReason = getBlockReason(g.title);
                            return (
                              <button
                                key={g.id}
                                type="button"
                                disabled={Boolean(blockReason)}
                                onClick={() => setSelectedGame(g)}
                                className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all ${
                                  blockReason
                                    ? 'bg-surface/40 border-rose-500/20 opacity-55 cursor-not-allowed'
                                    : 'bg-surface border-border hover:border-emerald-500/50 hover:bg-white/5 cursor-pointer'
                                }`}
                              >
                                {g.imageUrl ? (
                                  <img
                                    src={g.imageUrl}
                                    alt={g.title}
                                    className="w-14 h-10 rounded-lg object-cover shrink-0"
                                  />
                                ) : (
                                  <div className="w-14 h-10 rounded-lg bg-zinc-900 flex items-center justify-center shrink-0">
                                    <Gamepad2 className="w-4 h-4 text-zinc-600" />
                                  </div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <div className="text-xs font-bold text-white truncate">
                                    {g.title}
                                  </div>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className="text-[10px] font-mono text-zinc-500">
                                      {g.released ? g.released.slice(0, 4) : 'TBA'}
                                    </span>
                                    {blockReason && (
                                      <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                                        <Ban className="w-2.5 h-2.5" />
                                        {blockReason}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}

                  {/* Pitch */}
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                      <MessageSquareQuote className="w-3.5 h-3.5 text-amber-400" />
                      Recado opcional para {targetFriend?.nickname}
                    </label>
                    <textarea
                      rows={2}
                      maxLength={180}
                      value={pitch}
                      onChange={(e) => setPitch(e.target.value)}
                      placeholder='Ex: "Confia no pai, a trilha sonora e o plot twist valem cada minuto!"'
                      className="w-full px-3.5 py-2 rounded-xl bg-surface border border-border focus:border-amber-500/60 focus:outline-none text-sm text-white resize-none"
                    />
                    <div className="text-right text-[10px] font-mono text-zinc-500">
                      {pitch.length}/180
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isPrimary}
                      onChange={(e) => setIsPrimary(e.target.checked)}
                      className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                    />
                    <Star className={`w-4 h-4 shrink-0 ${isPrimary ? 'fill-amber-400 text-amber-400' : 'text-amber-400'}`} />
                    <div className="text-xs">
                      <strong className="text-amber-200">Marcar como Indicação Principal</strong>
                      <span className="block text-[11px] text-zinc-400">
                        Entra direto no grid de {targetFriend?.nickname}. Só sai com Veto ou Carta Troca!
                      </span>
                    </div>
                  </label>

                  {error && (
                    <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs">
                      {error}
                    </div>
                  )}

                  {successMsg && (
                    <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>{successMsg}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-border/60">
                    <span className="text-xs font-mono text-zinc-400">
                      Restam <strong className="text-emerald-400">{remainingSlots}</strong> indicações para {targetFriend?.nickname}
                    </span>
                    <button
                      type="submit"
                      disabled={submitting || (!manualMode && !selectedGame) || (manualMode && !manualTitle.trim())}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-gamer font-bold text-xs tracking-wide disabled:opacity-40 transition-all cursor-pointer"
                    >
                      {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      Enviar Indicação
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}