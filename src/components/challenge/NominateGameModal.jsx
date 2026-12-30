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
  Gamepad2,
  Star,
  Trash2,
  Check
} from 'lucide-react';
import { searchRawgGames } from '../../config/rawg';
import {
  getBlockedTitlesForUser,
  nominateGameForFriend,
  removeNomination,
  setPrimaryNomination,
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
  const [isPrimary, setIsPrimary] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [managingId, setManagingId] = useState(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const maxPerFriend = challenge?.maxNominationsPerFriend || 4;
  const allNominations = challenge?.nominations || [];

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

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
        const list = Array.isArray(res) ? res : res?.results || [];
        setSearchResults(list.slice(0, 12));
      } catch (err) {
        console.warn('Erro ao buscar no RAWG:', err);
      } finally {
        setIsSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery, manualMode]);

  const targetParticipant = otherParticipants.find((p) => p.uid === targetUid);

  // Indicações já enviadas por mim para o amigo selecionado
  const sentToTarget = useMemo(() => {
    return allNominations.filter(
      (n) => n.fromUid === currentUser?.uid && n.targetUid === targetUid
    );
  }, [allNominations, currentUser, targetUid]);

  const activeSentCount = useMemo(
    () => sentToTarget.filter((n) => n.status !== 'vetoed').length,
    [sentToTarget]
  );

  const alreadySentTitles = useMemo(() => {
    const set = new Set();
    allNominations
      .filter((n) => n.targetUid === targetUid && n.status !== 'vetoed')
      .forEach((n) => set.add(normalizeTitle(n.title)));
    return set;
  }, [allNominations, targetUid]);

  const countForFriend = (uid) =>
    allNominations.filter(
      (n) => n.fromUid === currentUser?.uid && n.targetUid === uid && n.status !== 'vetoed'
    ).length;

  const getBlockReason = (title) => {
    const norm = normalizeTitle(title);
    if (!norm) return null;
    if (blockedInfo.finishedSet.has(norm)) return 'Já zerado';
    if (blockedInfo.droppedSet.has(norm)) return 'Já dropado';
    if (alreadySentTitles.has(norm)) return 'Já indicado';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!targetUid) {
      setError('Selecione um amigo primeiro.');
      return;
    }
    if (activeSentCount >= maxPerFriend) {
      setError(`Você já enviou ${maxPerFriend}/${maxPerFriend} indicações para ${targetParticipant?.nickname || 'esse amigo'}.`);
      return;
    }

    const title = manualMode ? manualTitle.trim() : selectedGame?.name || selectedGame?.title || '';
    if (!title) {
      setError('Escolha um jogo antes de enviar.');
      return;
    }

    const reason = getBlockReason(title);
    if (reason) {
      setError(`Não é possível indicar "${title}": ${reason.toLowerCase()}.`);
      return;
    }

    setSubmitting(true);
    try {
      const rawGenres = selectedGame?.genres;
      const normalizedGenres = Array.isArray(rawGenres)
        ? rawGenres.map((g) => (typeof g === 'string' ? g : g?.name)).filter(Boolean).join(', ')
        : typeof rawGenres === 'string'
          ? rawGenres
          : '';
      const gamePayload = manualMode
        ? { title, imageUrl: '', released: '2027', genres: 'Lançamento / Manual' }
        : {
            title,
            rawgId: selectedGame?.id || null,
            imageUrl: selectedGame?.background_image || selectedGame?.imageUrl || '',
            released: selectedGame?.released || '',
            metacritic: selectedGame?.metacritic || null,
            genres: normalizedGenres
          };
      await nominateGameForFriend(
        challenge.id,
        currentUser.uid,
        currentProfile?.nickname || currentUser.displayName || 'Piloto',
        targetUid,
        gamePayload,
        '',
        isPrimary
      );
      setSuccessMsg(`"${title}" enviado para ${targetParticipant?.nickname || 'o amigo'}!`);
      setSelectedGame(null);
      setManualTitle('');
      setIsPrimary(false);
    } catch (err) {
      setError(err?.message || 'Erro ao enviar indicação.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePrimary = async (nomId) => {
    setManagingId(nomId);
    setError('');
    try {
      await setPrimaryNomination(challenge.id, currentUser.uid, nomId);
    } catch (err) {
      setError(err?.message || 'Erro ao atualizar indicação principal.');
    } finally {
      setManagingId(null);
    }
  };

  const handleRemoveSent = async (nomId) => {
    setManagingId(nomId);
    setError('');
    try {
      await removeNomination(challenge.id, nomId, currentUser.uid);
    } catch (err) {
      setError(err?.message || 'Erro ao remover indicação.');
    } finally {
      setManagingId(null);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-3xl bg-surface-container text-white overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Hero */}
        <div
          className="px-6 py-4 flex items-center justify-between gap-4 shrink-0"
          style={{
            background:
              'radial-gradient(ellipse 75% 120% at 15% 0%, color-mix(in srgb, var(--accent-bright) 18%, transparent), transparent 70%)'
          }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-accent-dim/55 text-accent-bright flex items-center justify-center shrink-0">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-gamer font-extrabold text-white tracking-tight">
                Indicar Jogos pra Rapaziada
              </h2>
              <p className="text-xs text-zinc-400">
                Escolha o amigo, busque os jogos e acompanhe ao lado o que você já mandou.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Seletor Horizontal de Amigos com Contador */}
        <div className="px-6 py-3 bg-black/20 flex items-center gap-2 overflow-x-auto shrink-0">
          {otherParticipants.map((p) => {
            const active = p.uid === targetUid;
            const cnt = countForFriend(p.uid);
            const full = cnt >= maxPerFriend;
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
                className={`px-3.5 py-2 rounded-xl text-xs font-gamer font-bold flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
                  active
                    ? 'bg-accent-bright text-black shadow-md'
                    : 'bg-surface-low text-zinc-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <span>{p.nickname || 'Amigo'}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-extrabold ${
                    active
                      ? 'bg-black/20 text-black'
                      : full
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-white/[0.08] text-zinc-400'
                  }`}
                >
                  {cnt}/{maxPerFriend}
                </span>
              </button>
            );
          })}
        </div>

        {/* Corpo 2 Colunas: Esquerda (Buscar & Enviar) | Direita (Já Enviadas) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Coluna Esquerda (7 cols) */}
          <div className="lg:col-span-7 overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex p-1 rounded-xl bg-surface-low gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setManualMode(false);
                    setError('');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-gamer font-bold transition-colors cursor-pointer ${
                    !manualMode ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Buscar no Catálogo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setManualMode(true);
                    setSelectedGame(null);
                    setError('');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-gamer font-bold transition-colors cursor-pointer ${
                    manualMode ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Digitar Manualmente
                </button>
              </div>

              {blockedInfo.loading && (
                <span className="text-[11px] font-mono text-zinc-500 flex items-center gap-1.5">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Checando Vault de {targetParticipant?.nickname}...
                </span>
              )}
            </div>

            {!manualMode ? (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setError('');
                      setSuccessMsg('');
                    }}
                    placeholder={`Buscar jogo para indicar a ${targetParticipant?.nickname || 'seu amigo'}...`}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-low text-sm text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
                  />
                </div>

                {isSearching ? (
                  <div className="h-44 flex items-center justify-center text-xs text-zinc-400 gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-accent-bright" />
                    Buscando jogos...
                  </div>
                ) : searchQuery.trim().length < 2 ? (
                  <div className="h-44 rounded-2xl bg-surface-low/50 flex flex-col items-center justify-center text-center px-6 gap-2">
                    <Gamepad2 className="w-7 h-7 text-zinc-600" />
                    <span className="text-xs text-zinc-400">
                      Digite o nome de um jogo acima. Jogos que {targetParticipant?.nickname || 'o amigo'} já zerou ou dropou são bloqueados automaticamente.
                    </span>
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className="h-36 rounded-2xl bg-surface-low/50 flex items-center justify-center text-xs text-zinc-500">
                    Nenhum jogo encontrado. Você pode usar "Digitar Manualmente".
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[250px] overflow-y-auto pr-1">
                    {searchResults.map((g) => {
                      const titleVal = g.name || g.title;
                      const coverVal = g.background_image || g.imageUrl || '';
                      const block = getBlockReason(titleVal);
                      const picked = selectedGame?.id === g.id;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          disabled={Boolean(block)}
                          onClick={() => {
                            setSelectedGame(g);
                            setError('');
                            setSuccessMsg('');
                          }}
                          className={`group relative aspect-[16/10] rounded-xl overflow-hidden text-left transition-all ${
                            block
                              ? 'opacity-40 cursor-not-allowed'
                              : picked
                                ? 'ring-2 ring-accent-bright scale-[0.98] cursor-pointer'
                                : 'hover:ring-1 hover:ring-white/35 cursor-pointer'
                          }`}
                        >
                          {coverVal ? (
                            <img
                              src={coverVal}
                              alt={titleVal}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-surface-low" />
                          )}
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent p-2">
                            <div className="text-[11px] font-gamer font-bold text-white truncate">
                              {titleVal}
                            </div>
                          </div>
                          {block && (
                            <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/85 text-rose-400 text-[9px] font-mono font-bold flex items-center gap-1">
                              <Ban className="w-2.5 h-2.5" />
                              {block}
                            </div>
                          )}
                          {picked && !block && (
                            <div className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-accent-bright text-black flex items-center justify-center shadow">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase text-zinc-400">
                  Nome do Jogo (lançamento futuro ou indie)
                </label>
                <input
                  type="text"
                  value={manualTitle}
                  onChange={(e) => {
                    setManualTitle(e.target.value);
                    setError('');
                  }}
                  placeholder="Ex: Hollow Knight: Silksong"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-low text-sm text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
                />
              </div>
            )}

            {/* Painel de Confirmação + Toggle Principal */}
            {(selectedGame || (manualMode && manualTitle.trim())) && (
              <form
                onSubmit={handleSubmit}
                className="p-4 rounded-2xl bg-surface-low space-y-3.5"
              >
                <div className="flex items-center gap-3">
                  {!manualMode && (selectedGame?.background_image || selectedGame?.imageUrl) && (
                    <img
                      src={selectedGame.background_image || selectedGame.imageUrl}
                      alt={selectedGame.name || selectedGame.title}
                      className="w-20 h-12 rounded-xl object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-mono uppercase text-accent-bright">
                      Pronto para enviar para {targetParticipant?.nickname}
                    </div>
                    <div className="text-sm font-gamer font-extrabold text-white truncate">
                      {manualMode ? manualTitle.trim() : selectedGame?.name || selectedGame?.title}
                    </div>
                  </div>
                </div>

                {/* Toggle Indicação Principal */}
                <button
                  type="button"
                  onClick={() => setIsPrimary((v) => !v)}
                  className={`w-full p-3 rounded-xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    isPrimary ? 'bg-amber-500/15 ring-1 ring-amber-400/45' : 'bg-black/30 hover:bg-black/45'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Star
                      className={`w-4 h-4 shrink-0 ${
                        isPrimary ? 'fill-amber-400 text-amber-400' : 'text-zinc-400'
                      }`}
                    />
                    <div>
                      <div className="text-xs font-gamer font-bold text-white">
                        Marcar como Indicação Principal
                      </div>
                      <div className="text-[10px] text-zinc-400">
                        Vai direto pro grid de {targetParticipant?.nickname || 'seu amigo'} (só sai com Veto ou Troca).
                      </div>
                    </div>
                  </div>
                  <div
                    className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                      isPrimary ? 'bg-amber-400' : 'bg-zinc-700'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-black transition-transform ${
                        isPrimary ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </div>
                </button>

                <button
                  type="submit"
                  disabled={submitting || activeSentCount >= maxPerFriend}
                  className="w-full py-2.5 rounded-xl bg-accent-bright hover:brightness-110 text-black text-xs font-gamer font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-45"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  Enviar Indicação ({activeSentCount}/{maxPerFriend})
                </button>
              </form>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/15 text-rose-300 text-xs font-medium">
                {error}
              </div>
            )}
            {successMsg && (
              <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-300 text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {successMsg}
              </div>
            )}
          </div>

          {/* Coluna Direita (5 cols): Jogos Já Enviados para esse Amigo */}
          <div className="lg:col-span-5 bg-black/20 p-5 overflow-y-auto space-y-3 border-t lg:border-t-0 lg:border-l border-white/[0.05]">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  Suas Indicações Enviadas
                </div>
                <h3 className="text-sm font-gamer font-extrabold text-white">
                  Para {targetParticipant?.nickname || 'Amigo'}{' '}
                  <span className="text-accent-bright">
                    ({activeSentCount}/{maxPerFriend})
                  </span>
                </h3>
              </div>
              <Sparkles className="w-4 h-4 text-accent-bright opacity-70" />
            </div>

            {sentToTarget.length === 0 ? (
              <div className="p-6 rounded-2xl bg-surface-low/50 text-center space-y-1.5">
                <div className="text-xs font-gamer font-bold text-zinc-300">
                  Nenhuma indicação enviada ainda
                </div>
                <p className="text-[11px] text-zinc-500">
                  Os jogos que você enviar pra {targetParticipant?.nickname || 'esse amigo'} vão aparecer aqui na hora.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {sentToTarget.map((nom) => {
                  const isVetoed = nom.status === 'vetoed';
                  const busy = managingId === nom.id;
                  return (
                    <div
                      key={nom.id}
                      className={`p-2.5 rounded-2xl flex items-center gap-3 transition-colors ${
                        isVetoed
                          ? 'bg-rose-950/25 opacity-75'
                          : nom.isPrimary
                            ? 'bg-amber-500/12 ring-1 ring-amber-400/35'
                            : 'bg-surface-low/85'
                      }`}
                    >
                      <div className="w-16 h-10 rounded-lg overflow-hidden bg-black shrink-0 flex items-center justify-center">
                        {nom.imageUrl ? (
                          <img
                            src={nom.imageUrl}
                            alt={nom.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Gamepad2 className="w-4 h-4 text-zinc-600" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-gamer font-bold text-white truncate">
                          {nom.title}
                        </div>
                        <div className="text-[10px] font-mono mt-0.5">
                          {isVetoed ? (
                            <span className="text-rose-400 font-bold">Vetado (precisa repor)</span>
                          ) : nom.isPrimary ? (
                            <span className="text-amber-400 font-bold">★ Principal no Grid</span>
                          ) : (
                            <span className="text-zinc-500">Indicação opcional</span>
                          )}
                        </div>
                      </div>

                      {!isVetoed && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleTogglePrimary(nom.id)}
                            title={
                              nom.isPrimary
                                ? 'Desmarcar Principal'
                                : 'Tornar Indicação Principal'
                            }
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              nom.isPrimary
                                ? 'bg-amber-400/20 text-amber-400'
                                : 'bg-white/[0.05] text-zinc-400 hover:text-amber-300'
                            }`}
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${nom.isPrimary ? 'fill-amber-400' : ''}`}
                            />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRemoveSent(nom.id)}
                            title="Remover indicação"
                            className="p-1.5 rounded-lg bg-white/[0.05] text-zinc-400 hover:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}