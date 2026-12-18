import React, { useState, useEffect, useMemo } from 'react';
import {
  Copy,
  Check,
  UserPlus,
  Trash2,
  Loader2,
  Gamepad2,
  AlertCircle,
  Layers,
  Edit3,
  Plus,
  Trophy,
  Heart,
  Image as ImageIcon,
  Users
} from 'lucide-react';
import {
  updateFullProfile,
  addFriend,
  removeFriend,
  getFriendsDetails,
  BANNER_THEMES,
  calculateVaultLevel
} from '../../services/profileService';
import { isFinished, isWishlist } from '../../utils/gameUtils';
import ShowcaseEditModal from './ShowcaseEditModal';
import FriendProfileModal from './FriendProfileModal';
import ProfileAvatar from './ProfileAvatar';
import ProfileCustomizationPanel from './ProfileCustomizationPanel';
import ProfileSidebar from './ProfileSidebar';
import VaultLevelBadge from './VaultLevelBadge';

export default function ProfileView({ user, profile, games = [], onProfileUpdated }) {
  const [nickname, setNickname] = useState(profile?.nickname || '');
  const [customTitle, setCustomTitle] = useState(profile?.customTitle || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [avatar, setAvatar] = useState(profile?.avatar || 'cyber-samurai');
  const [customAvatarUrl, setCustomAvatarUrl] = useState(profile?.customAvatarUrl || '');
  const [avatarFrame, setAvatarFrame] = useState(profile?.avatarFrame || 'none');
  const [bannerTheme, setBannerTheme] = useState(profile?.bannerTheme || 'cyber-grid');
  const [customBannerUrl, setCustomBannerUrl] = useState(profile?.customBannerUrl || '');
  const [accentColor, setAccentColor] = useState(profile?.accentColor || '#10b981');
  const [featuredArtworkUrl, setFeaturedArtworkUrl] = useState(profile?.featuredArtworkUrl || '');
  const [featuredArtworkCaption, setFeaturedArtworkCaption] = useState(profile?.featuredArtworkCaption || '');
  const [favoriteGameTitle, setFavoriteGameTitle] = useState(profile?.favoriteGameTitle || '');

  const [showcases, setShowcases] = useState(profile?.showcases || []);
  const [editingShowcase, setEditingShowcase] = useState(null);
  const [isCreatingShowcase, setIsCreatingShowcase] = useState(false);

  const [activeTab, setActiveTab] = useState('vitrines');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [copiedPilotId, setCopiedPilotId] = useState(false);

  const [friendPilotId, setFriendPilotId] = useState('');
  const [isAddingFriend, setIsAddingFriend] = useState(false);
  const [friendError, setFriendError] = useState(null);
  const [friendSuccess, setFriendSuccess] = useState(null);
  const [friendsList, setFriendsList] = useState([]);
  const [isLoadingFriends, setIsLoadingFriends] = useState(false);
  const [selectedFriendId, setSelectedFriendId] = useState(null);

  useEffect(() => {
    if (profile) {
      setNickname(profile.nickname || '');
      setCustomTitle(profile.customTitle || '');
      setBio(profile.bio || '');
      setAvatar(profile.avatar || 'cyber-samurai');
      setCustomAvatarUrl(profile.customAvatarUrl || '');
      setAvatarFrame(profile.avatarFrame || 'none');
      setBannerTheme(profile.bannerTheme || 'cyber-grid');
      setCustomBannerUrl(profile.customBannerUrl || '');
      setAccentColor(profile.accentColor || '#10b981');
      setFeaturedArtworkUrl(profile.featuredArtworkUrl || '');
      setFeaturedArtworkCaption(profile.featuredArtworkCaption || '');
      setFavoriteGameTitle(profile.favoriteGameTitle || '');
      setShowcases(profile.showcases || []);
    }
    loadFriends();
  }, [profile]);

  const loadFriends = async () => {
    if (!profile?.friends || profile.friends.length === 0) {
      setFriendsList([]);
      return;
    }
    setIsLoadingFriends(true);
    try {
      const details = await getFriendsDetails(profile.friends);
      setFriendsList(details || []);
    } catch (err) {
      console.error('Erro ao carregar amigos:', err);
    } finally {
      setIsLoadingFriends(false);
    }
  };

  const completedGames = useMemo(
    () =>
      games
        .filter((g) => isFinished(g.status, g.dateFinished))
        .sort((a, b) => String(b.dateFinished || '').localeCompare(String(a.dateFinished || ''))),
    [games]
  );

  const wishlistCount = useMemo(() => games.filter((g) => isWishlist(g.status)).length, [games]);
  const levelInfo = useMemo(() => calculateVaultLevel(completedGames), [completedGames]);
  const effectiveAvatarFrame = levelInfo.unlockedFrames.includes(avatarFrame) ? avatarFrame : 'none';

  const avgRating = useMemo(() => {
    const rated = completedGames.filter((g) => Number(g.rating) > 0);
    if (!rated.length) return '-';
    return (rated.reduce((acc, g) => acc + Number(g.rating), 0) / rated.length).toFixed(1);
  }, [completedGames]);

  const favoriteGame = useMemo(() => {
    if (!completedGames.length) return null;
    if (favoriteGameTitle) {
      const match = completedGames.find(
        (g) => g.title?.toLowerCase() === favoriteGameTitle.toLowerCase()
      );
      if (match) return match;
    }
    return [...completedGames].sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0))[0];
  }, [completedGames, favoriteGameTitle]);

  const handleSaveProfile = async (e) => {
    e?.preventDefault();
    if (!user?.uid) return;
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      await updateFullProfile(user.uid, {
        nickname,
        customTitle,
        bio,
        avatar,
        customAvatarUrl,
        avatarFrame: effectiveAvatarFrame,
        bannerTheme,
        customBannerUrl,
        accentColor,
        featuredArtworkUrl,
        featuredArtworkCaption,
        favoriteGameTitle,
        showcases
      });
      setSaveSuccess(true);
      onProfileUpdated?.();
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      console.error('Erro ao salvar perfil:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveShowcases = async (updatedShowcases) => {
    setShowcases(updatedShowcases);
    if (!user?.uid) return;
    try {
      await updateFullProfile(user.uid, { showcases: updatedShowcases });
      onProfileUpdated?.();
    } catch (err) {
      console.error('Erro ao salvar vitrines:', err);
    }
  };

  const handleAddFriend = async (e) => {
    e.preventDefault();
    if (!friendPilotId.trim() || !user?.uid) return;
    setIsAddingFriend(true);
    setFriendError(null);
    setFriendSuccess(null);
    try {
      await addFriend(user.uid, friendPilotId.trim());
      setFriendPilotId('');
      setFriendSuccess('Amigo adicionado à sua Guilda!');
      onProfileUpdated?.();
      setTimeout(() => setFriendSuccess(null), 3000);
    } catch (err) {
      setFriendError(err.message || 'Erro ao adicionar amigo.');
    } finally {
      setIsAddingFriend(false);
    }
  };

  const handleRemoveFriend = async (friendId) => {
    if (!user?.uid) return;
    try {
      await removeFriend(user.uid, friendId);
      setFriendsList((prev) => prev.filter((f) => f.id !== friendId));
      onProfileUpdated?.();
    } catch (err) {
      console.error('Erro ao remover amigo:', err);
    }
  };

  const handleCopyPilotId = () => {
    if (!user?.uid) return;
    navigator.clipboard?.writeText(user.uid);
    setCopiedPilotId(true);
    setTimeout(() => setCopiedPilotId(false), 1800);
  };

  const aura = accentColor || '#10b981';
  const activeBannerObj = BANNER_THEMES.find((b) => b.id === bannerTheme) || BANNER_THEMES[0];
  const fullBleedWallpaper = customBannerUrl || favoriteGame?.imageUrl || completedGames[0]?.imageUrl || '';

  return (
    <div className="relative w-screen left-1/2 -translate-x-1/2 -mt-6 min-h-[calc(100vh-110px)] pb-14">
      {/* WALLPAPER FULL-BLEED ESTILO STEAM (VIVO E NÍTIDO NAS LATERAIS) */}
      <div aria-hidden="true" className="fixed inset-0 top-[88px] pointer-events-none overflow-hidden z-0">
        {fullBleedWallpaper ? (
          <img src={fullBleedWallpaper} alt="" className="w-full h-full object-cover object-center opacity-90" />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${activeBannerObj.gradient} opacity-90`} />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(to bottom, rgba(6,8,14,0.18) 0%, rgba(6,8,14,0.08) 55%, rgba(6,8,14,0.72) 100%)'
          }}
        />
      </div>

      {/* COLUNA CENTRAL UNIFICADA TRANSLÚCIDA ESTILO STEAM */}
      <div className="relative z-10 max-w-[1060px] mx-auto px-4 sm:px-6 pt-6">
        <div
          className="rounded-3xl backdrop-blur-md shadow-[0_24px_80px_rgba(0,0,0,0.65)] overflow-hidden p-5 sm:p-7 space-y-6"
          style={{
            background: `linear-gradient(180deg, color-mix(in srgb, ${aura} 24%, rgba(14,17,26,0.70)) 0%, rgba(11,14,22,0.78) 28%, rgba(10,12,19,0.82) 100%)`
          }}
        >
        {/* HEADER DO PERFIL */}
        <div className="pb-5 border-b border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6 min-w-0">
            <ProfileAvatar
              src={customAvatarUrl}
              nickname={nickname || 'Piloto'}
              auraColor={aura}
              frame={effectiveAvatarFrame}
              size="xl"
            />
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl sm:text-4xl font-gamer font-extrabold text-white tracking-tight truncate">
                  {nickname || 'Piloto'}
                </h1>
                {customTitle && (
                  <span
                    className="px-3 py-1 rounded-lg text-xs font-gamer font-bold"
                    style={{ backgroundColor: `${aura}28`, color: aura }}
                  >
                    {customTitle}
                  </span>
                )}
              </div>

              {bio ? (
                <p className="text-sm text-zinc-300 max-w-2xl leading-relaxed">{bio}</p>
              ) : (
                <p className="text-xs text-zinc-500 italic">
                  Adicione uma bio, moldura animada ou arte em destaque clicando em Editar Perfil.
                </p>
              )}

              <button
                type="button"
                onClick={handleCopyPilotId}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-mono text-zinc-300 transition-colors cursor-pointer"
              >
                <span>ID: {user?.uid?.slice(0, 14)}...</span>
                {copiedPilotId ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-4 shrink-0">
            <VaultLevelBadge levelInfo={levelInfo} />

            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'customizacao' ? 'vitrines' : 'customizacao')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.09] hover:bg-white/[0.16] text-xs font-gamer font-bold text-white transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" style={{ color: aura }} />
              {activeTab === 'customizacao' ? 'Voltar ao Perfil' : 'Editar Perfil'}
            </button>
          </div>
        </div>

        {/* BARRA DE ABAS */}
        <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-black/30 overflow-x-auto scrollbar-none">
          {[
            { id: 'vitrines', label: 'Perfil & Vitrines', icon: Layers },
            { id: 'zerados', label: `Zerados (${completedGames.length})`, icon: Trophy },
            { id: 'amigos', label: `Amigos (${friendsList.length})`, icon: Users },
            { id: 'customizacao', label: 'Personalizar', icon: Edit3 }
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-gamer font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  active ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" style={active ? { color: aura } : undefined} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* CORPO 2 COLUNAS ESTILO STEAM */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            {activeTab === 'vitrines' && (
              <>
                {featuredArtworkUrl && (
                  <div className="rounded-2xl overflow-hidden bg-black/30">
                    <div className="px-5 py-3 bg-black/35 flex items-center gap-2 text-xs font-gamer font-bold text-zinc-200">
                      <ImageIcon className="w-4 h-4" style={{ color: aura }} />
                      Destaque de Arte
                    </div>
                    <div className="p-4">
                      <img
                        src={featuredArtworkUrl}
                        alt={featuredArtworkCaption || 'Arte em destaque'}
                        className="w-full max-h-96 object-cover rounded-xl"
                      />
                      {featuredArtworkCaption && (
                        <p className="text-xs text-zinc-300 mt-2.5 px-1">{featuredArtworkCaption}</p>
                      )}
                    </div>
                  </div>
                )}

                {favoriteGame && (
                  <div className="rounded-2xl overflow-hidden bg-black/30">
                    <div className="px-5 py-3 bg-black/35 flex items-center gap-2 text-xs font-gamer font-bold text-zinc-200">
                      <Heart className="w-4 h-4" style={{ color: aura }} />
                      Jogo Favorito
                    </div>
                    <div className="p-5 flex flex-col sm:flex-row items-start sm:items-center gap-5">
                      {favoriteGame.imageUrl && (
                        <img
                          src={favoriteGame.imageUrl}
                          alt={favoriteGame.title}
                          className="w-full sm:w-52 aspect-[16/10] rounded-xl object-cover shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <h3 className="text-xl font-gamer font-bold text-white truncate">
                          {favoriteGame.title}
                        </h3>
                        <div className="flex items-center gap-3 text-xs font-mono text-zinc-400">
                          {favoriteGame.rating > 0 && (
                            <span style={{ color: aura }} className="font-bold text-sm">
                              ★ {Number(favoriteGame.rating).toFixed(1)}
                            </span>
                          )}
                          {parseFloat(favoriteGame.playtime) > 0 && (
                            <span>{favoriteGame.playtime}h registradas</span>
                          )}
                        </div>
                        {favoriteGame.review && (
                          <p className="text-xs text-zinc-300 italic line-clamp-3 pt-1">
                            "{favoriteGame.review}"
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-gamer font-bold uppercase tracking-wider text-zinc-300">
                      Suas Vitrines de Jogos
                    </h3>
                    <button
                      type="button"
                      onClick={() => setIsCreatingShowcase(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-gamer font-bold text-white transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" style={{ color: aura }} />
                      Nova Vitrine
                    </button>
                  </div>

                  {showcases.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-black/45 backdrop-blur-md text-center text-xs text-zinc-400">
                      Crie vitrines personalizadas (ex: Top 4 RPGs, Favoritos de 2026) para exibir no seu perfil!
                    </div>
                  ) : (
                    showcases.map((sc, idx) => {
                      const scGames = (sc.gameIds || [])
                        .map((gid) => completedGames.find((g) => g.id === gid))
                        .filter(Boolean);
                      return (
                        <div key={sc.id || idx} className="rounded-2xl overflow-hidden bg-black/30">
                          <div className="px-5 py-3 bg-black/35 flex items-center justify-between">
                            <span className="text-xs font-gamer font-bold text-white">
                              {sc.title || 'Vitrine'}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingShowcase({ index: idx, data: sc })}
                                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveShowcases(showcases.filter((_, i) => i !== idx))}
                                className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {scGames.map((g) => (
                              <div key={g.id} className="rounded-xl overflow-hidden bg-surface-low/80">
                                <div className="aspect-[16/10] bg-black overflow-hidden">
                                  {g.imageUrl && (
                                    <img src={g.imageUrl} alt={g.title} className="w-full h-full object-cover" />
                                  )}
                                </div>
                                <div className="p-2.5">
                                  <div className="text-xs font-bold text-white truncate">{g.title}</div>
                                  {g.rating > 0 && (
                                    <div className="text-[10px] font-mono" style={{ color: aura }}>
                                      ★ {Number(g.rating).toFixed(1)}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}

            {activeTab === 'zerados' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {completedGames.map((g) => (
                  <div key={g.id} className="rounded-2xl overflow-hidden bg-black/30">
                    <div className="aspect-[16/10] bg-black overflow-hidden">
                      {g.imageUrl ? (
                        <img src={g.imageUrl} alt={g.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-600">
                          <Gamepad2 className="w-7 h-7" />
                        </div>
                      )}
                    </div>
                    <div className="p-3">
                      <div className="text-xs font-gamer font-bold text-white truncate">{g.title}</div>
                      <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 mt-1">
                        <span>{parseFloat(g.playtime) || 0}h</span>
                        {g.rating > 0 && (
                          <span style={{ color: aura }} className="font-bold">
                            ★ {Number(g.rating).toFixed(1)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'amigos' && (
              <div className="space-y-4">
                <form onSubmit={handleAddFriend} className="p-5 rounded-2xl bg-black/30 space-y-3">
                  <div className="text-xs font-gamer font-bold uppercase tracking-wider text-zinc-300">
                    Adicionar Amigo por ID de Piloto
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={friendPilotId}
                      onChange={(e) => setFriendPilotId(e.target.value)}
                      placeholder="Cole o ID de Piloto do seu amigo..."
                      className="flex-1 px-3.5 py-2 rounded-xl bg-surface-low text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
                    />
                    <button
                      type="submit"
                      disabled={isAddingFriend || !friendPilotId.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent hover:bg-accent-bright text-black font-gamer font-bold text-xs disabled:opacity-40 cursor-pointer"
                    >
                      {isAddingFriend ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
                      Adicionar
                    </button>
                  </div>
                  {friendError && (
                    <div className="text-xs text-rose-300 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {friendError}
                    </div>
                  )}
                  {friendSuccess && (
                    <div className="text-xs text-emerald-300 flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5" />
                      {friendSuccess}
                    </div>
                  )}
                </form>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {isLoadingFriends ? (
                    <div className="col-span-full py-10 text-center text-xs text-zinc-400">
                      Carregando amigos...
                    </div>
                  ) : friendsList.length === 0 ? (
                    <div className="col-span-full p-8 rounded-2xl bg-black/45 text-center text-xs text-zinc-400">
                      Nenhum amigo adicionado ainda.
                    </div>
                  ) : (
                    friendsList.map((f) => (
                      <div
                        key={f.id}
                        className="p-3.5 rounded-2xl bg-black/50 hover:bg-black/65 backdrop-blur-md flex items-center justify-between gap-3 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedFriendId(f.id)}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <ProfileAvatar
                            src={f.customAvatarUrl}
                            nickname={f.nickname}
                            auraColor={f.accentColor || '#10b981'}
                            frame={f.avatarFrame || 'none'}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-gamer font-bold text-white truncate">
                              {f.nickname || 'Piloto'}
                            </div>
                            <div className="text-[11px] text-zinc-400 truncate">
                              {f.customTitle || 'Clique para ver perfil'}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveFriend(f.id)}
                          className="p-2 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          title="Remover amigo"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === 'customizacao' && (
              <ProfileCustomizationPanel
                nickname={nickname}
                setNickname={setNickname}
                customTitle={customTitle}
                setCustomTitle={setCustomTitle}
                bio={bio}
                setBio={setBio}
                customAvatarUrl={customAvatarUrl}
                setCustomAvatarUrl={setCustomAvatarUrl}
                avatarFrame={avatarFrame}
                setAvatarFrame={setAvatarFrame}
                accentColor={accentColor}
                setAccentColor={setAccentColor}
                bannerTheme={bannerTheme}
                setBannerTheme={setBannerTheme}
                customBannerUrl={customBannerUrl}
                setCustomBannerUrl={setCustomBannerUrl}
                featuredArtworkUrl={featuredArtworkUrl}
                setFeaturedArtworkUrl={setFeaturedArtworkUrl}
                featuredArtworkCaption={featuredArtworkCaption}
                setFeaturedArtworkCaption={setFeaturedArtworkCaption}
                favoriteGameTitle={favoriteGameTitle}
                setFavoriteGameTitle={setFavoriteGameTitle}
                completedGames={completedGames}
                levelInfo={levelInfo}
                isSaving={isSaving}
                saveSuccess={saveSuccess}
                onSave={handleSaveProfile}
              />
            )}
          </div>

          <ProfileSidebar
            aura={aura}
            completedCount={completedGames.length}
            totalHours={levelInfo.totalHours}
            avgRating={avgRating}
            wishlistCount={wishlistCount}
            friendsList={friendsList}
            onManageFriends={() => setActiveTab('amigos')}
            onSelectFriend={(id) => setSelectedFriendId(id)}
          />
        </div>
        </div>
      </div>

      {(isCreatingShowcase || editingShowcase) && (
        <ShowcaseEditModal
          completedGames={completedGames}
          initialData={editingShowcase?.data || null}
          onClose={() => {
            setIsCreatingShowcase(false);
            setEditingShowcase(null);
          }}
          onSave={(newSc) => {
            if (editingShowcase) {
              const updated = showcases.map((s, i) => (i === editingShowcase.index ? newSc : s));
              handleSaveShowcases(updated);
            } else {
              handleSaveShowcases([...showcases, newSc]);
            }
            setIsCreatingShowcase(false);
            setEditingShowcase(null);
          }}
        />
      )}

      {selectedFriendId && (
        <FriendProfileModal
          friendId={selectedFriendId}
          onClose={() => setSelectedFriendId(null)}
        />
      )}
    </div>
  );
}