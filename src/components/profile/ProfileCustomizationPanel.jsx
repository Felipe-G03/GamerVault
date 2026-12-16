import React from 'react';
import {
  Check,
  Loader2,
  Palette,
  Image as ImageIcon,
  Frame,
  Heart,
  Sparkles,
  User,
  Lock,
  Award
} from 'lucide-react';
import { BANNER_THEMES, AVATAR_FRAMES, VAULT_TIERS } from '../../services/profileService';
import ProfileAvatar from './ProfileAvatar';
import GuildCardAura, { getGuildAuraMeta } from '../guild/GuildCardAura';

const ACCENT_PRESETS = [
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Cyan', hex: '#06b6d4' },
  { name: 'Blue', hex: '#3b82f6' },
  { name: 'Violet', hex: '#8b5cf6' },
  { name: 'Pink', hex: '#ec4899' },
  { name: 'Amber', hex: '#f59e0b' },
  { name: 'Orange', hex: '#f97316' },
  { name: 'Crimson', hex: '#ef4444' }
];

export default function ProfileCustomizationPanel({
  nickname,
  setNickname,
  customTitle,
  setCustomTitle,
  bio,
  setBio,
  customAvatarUrl,
  setCustomAvatarUrl,
  avatarFrame,
  setAvatarFrame,
  accentColor,
  setAccentColor,
  bannerTheme,
  setBannerTheme,
  customBannerUrl,
  setCustomBannerUrl,
  featuredArtworkUrl,
  setFeaturedArtworkUrl,
  featuredArtworkCaption,
  setFeaturedArtworkCaption,
  favoriteGameTitle,
  setFavoriteGameTitle,
  completedGames = [],
  levelInfo = null,
  isSaving,
  saveSuccess,
  onSave
}) {
  return (
    <form onSubmit={onSave} className="space-y-5">
      {/* 1. Identidade & Bio */}
      <div className="p-5 rounded-2xl bg-black/50 backdrop-blur-md space-y-4">
        <div className="flex items-center gap-2 text-xs font-gamer font-bold uppercase tracking-wider text-zinc-300">
          <User className="w-4 h-4" style={{ color: accentColor }} />
          Identidade do Perfil
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-mono uppercase text-zinc-400">Nickname</label>
          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={28}
            required
            className="w-full px-3.5 py-2 rounded-xl bg-surface-low text-sm text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
          />
        </div>

        {/* Títulos Desbloqueáveis por Nível (somente Tiers) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase text-zinc-400">
            <span className="flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" style={{ color: accentColor }} />
              Título de Tier (Nível {levelInfo?.level || 1})
            </span>
            <span className="text-zinc-500">Desbloqueie subindo de nível</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCustomTitle('')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-gamer font-bold transition-all cursor-pointer ${
                !customTitle
                  ? 'bg-white/15 text-white ring-1 ring-white/30'
                  : 'bg-surface-low text-zinc-400 hover:text-white'
              }`}
            >
              Nenhum
            </button>
            {VAULT_TIERS.map((tier) => {
              const userLevel = levelInfo?.level || 1;
              const unlocked = userLevel >= tier.minLevel;
              const active = customTitle === tier.name;
              return (
                <button
                  key={tier.minLevel}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => unlocked && setCustomTitle(tier.name)}
                  title={unlocked ? `Equipar título "${tier.name}"` : `Desbloqueia no Nível ${tier.minLevel}`}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-gamer font-bold flex items-center gap-1.5 transition-all ${
                    !unlocked
                      ? 'bg-white/[0.03] text-zinc-600 cursor-not-allowed'
                      : active
                        ? 'text-white ring-1 ring-white/40 cursor-pointer'
                        : 'bg-surface-low text-zinc-300 hover:text-white hover:bg-white/10 cursor-pointer'
                  }`}
                  style={
                    unlocked && active
                      ? { backgroundColor: `${tier.color}30`, color: tier.color }
                      : unlocked
                        ? { borderLeft: `2px solid ${tier.color}` }
                        : undefined
                  }
                >
                  {!unlocked && <Lock className="w-3 h-3 text-zinc-600" />}
                  <span>{tier.name}</span>
                  <span className="text-[9px] font-mono opacity-60">Lv {tier.minLevel}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-mono uppercase text-zinc-400">Bio / Frase do Perfil</label>
          <textarea
            rows={2}
            maxLength={180}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Escreva uma frase ou bio curta..."
            className="w-full px-3.5 py-2 rounded-xl bg-surface-low text-sm text-white placeholder-zinc-500 resize-none focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-mono uppercase text-zinc-400">URL da Foto / GIF de Avatar</label>
          <input
            type="url"
            value={customAvatarUrl}
            onChange={(e) => setCustomAvatarUrl(e.target.value)}
            placeholder="https://... (suporta JPG, PNG, GIF)"
            className="w-full px-3.5 py-2 rounded-xl bg-surface-low text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
          />
        </div>
      </div>

      {/* 2. Moldura Animada do Avatar & Cor da Aura */}
      <div className="p-5 rounded-2xl bg-black/50 backdrop-blur-md space-y-4">
        <div className="flex items-center gap-2 text-xs font-gamer font-bold uppercase tracking-wider text-zinc-300">
          <Frame className="w-4 h-4" style={{ color: accentColor }} />
          Moldura do Avatar & Cor da Aura
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {AVATAR_FRAMES.map((fr) => {
            const userLevel = levelInfo?.level || 1;
            const unlocked = userLevel >= (fr.minLevel || 1);
            const active = avatarFrame === fr.id;
            const tierMeta = VAULT_TIERS.find((t) => t.frameId === fr.id);
            return (
              <button
                key={fr.id}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && setAvatarFrame(fr.id)}
                title={unlocked ? fr.desc : `Desbloqueia no Nível ${fr.minLevel}`}
                className={`relative p-3 rounded-xl flex items-center gap-3 text-left transition-colors ${
                  !unlocked
                    ? 'bg-surface-low/40 opacity-55 cursor-not-allowed'
                    : active
                      ? 'bg-white/15 ring-1 ring-white/35 cursor-pointer'
                      : 'bg-surface-low/80 hover:bg-white/[0.06] cursor-pointer'
                }`}
              >
                <div className="relative shrink-0">
                  <ProfileAvatar
                    src={customAvatarUrl}
                    nickname={nickname}
                    auraColor={accentColor}
                    frame={fr.id}
                    size="sm"
                  />
                  {!unlocked && (
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-black/85 flex items-center justify-center">
                      <Lock className="w-2.5 h-2.5 text-zinc-400" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-gamer font-bold text-white truncate">{fr.name}</span>
                    {fr.minLevel > 1 && (
                      <span
                        className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0"
                        style={{
                          backgroundColor: unlocked ? `${tierMeta?.color || accentColor}25` : 'rgba(255,255,255,0.06)',
                          color: unlocked ? (tierMeta?.color || accentColor) : '#71717a'
                        }}
                      >
                        Lv {fr.minLevel}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-zinc-400 truncate">
                    {unlocked ? fr.desc : `Bloqueada (Lv ${fr.minLevel})`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {(() => {
          const userLevel = levelInfo?.level || 1;
          const auraUnlocked = userLevel >= 5;
          const auraMeta = getGuildAuraMeta(userLevel);
          const auraTiers = [
            { lv: 5, label: 'Faixa Colorida' },
            { lv: 10, label: 'Faíscas Animadas' },
            { lv: 25, label: 'Feixe Plasma' },
            { lv: 50, label: 'Ouro + Brasas' },
            { lv: 100, label: 'Prismática' }
          ];
          return (
            <div className="space-y-3 pt-2 border-t border-white/[0.06]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-zinc-400">
                  {auraUnlocked ? <Palette className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5 text-zinc-500" />}
                  Cor da sua Aura & Efeito na Guilda
                </label>
                {auraUnlocked ? (
                  <span
                    className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md"
                    style={{ backgroundColor: `${accentColor}20`, color: accentColor }}
                  >
                    {auraMeta.label}
                  </span>
                ) : (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-white/[0.06] text-zinc-400">
                    Desbloqueia no Nível 5
                  </span>
                )}
              </div>

              <div className={`flex flex-wrap items-center gap-2 ${!auraUnlocked ? 'opacity-40 pointer-events-none select-none' : ''}`}>
                {ACCENT_PRESETS.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    disabled={!auraUnlocked}
                    onClick={() => auraUnlocked && setAccentColor(preset.hex)}
                    className={`w-8 h-8 rounded-xl transition-transform cursor-pointer flex items-center justify-center ${
                      accentColor?.toLowerCase() === preset.hex ? 'scale-110 ring-2 ring-white' : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                    title={auraUnlocked ? preset.name : 'Desbloqueia no Nível 5'}
                  >
                    {accentColor?.toLowerCase() === preset.hex && <Check className="w-4 h-4 text-black stroke-[3]" />}
                  </button>
                ))}
                <input
                  type="color"
                  disabled={!auraUnlocked}
                  value={accentColor || '#10b981'}
                  onChange={(e) => auraUnlocked && setAccentColor(e.target.value)}
                  className="w-8 h-8 rounded-xl bg-transparent cursor-pointer"
                  title="Escolher cor personalizada"
                />
              </div>

              {/* Preview ao vivo do Card na Guilda */}
              <div className="relative p-3.5 pl-5 rounded-2xl bg-surface-low/90 border overflow-hidden" style={{ borderColor: auraUnlocked ? `${accentColor}35` : 'rgba(255,255,255,0.06)' }}>
                <GuildCardAura level={userLevel} color={accentColor} />
                <div className="relative z-10 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-gamer font-bold text-white">
                      Preview do seu card na Guilda (Lv {userLevel})
                    </div>
                    <div className="text-[10px] text-zinc-400">
                      {auraUnlocked
                        ? `Efeito ativo: ${auraMeta.label} (${auraMeta.short})`
                        : 'Chegue ao Nível 5 para desbloquear sua cor de aura e efeitos animados na Guilda.'}
                    </div>
                  </div>
                </div>
                <div className="relative z-10 flex flex-wrap gap-1.5 mt-2.5">
                  {auraTiers.map((t) => {
                    const ok = userLevel >= t.lv;
                    return (
                      <span
                        key={t.lv}
                        className={`text-[9px] font-mono px-1.5 py-0.5 rounded flex items-center gap-1 ${
                          ok ? 'bg-white/10 text-white font-semibold' : 'bg-white/[0.03] text-zinc-600'
                        }`}
                      >
                        {!ok && <Lock className="w-2.5 h-2.5" />}
                        Lv {t.lv}: {t.label}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* 3. Wallpaper de Fundo Full-Bleed (Estilo Steam) */}
      <div className="p-5 rounded-2xl bg-black/50 backdrop-blur-md space-y-4">
        <div className="flex items-center gap-2 text-xs font-gamer font-bold uppercase tracking-wider text-zinc-300">
          <ImageIcon className="w-4 h-4" style={{ color: accentColor }} />
          Plano de Fundo do Perfil (Estilo Steam)
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-mono uppercase text-zinc-400">
            URL de Wallpaper / GIF (preenche o perfil inteiro!)
          </label>
          <input
            type="url"
            value={customBannerUrl}
            onChange={(e) => setCustomBannerUrl(e.target.value)}
            placeholder="https://... (deixe vazio para usar o tema abaixo ou a capa do jogo favorito)"
            className="w-full px-3.5 py-2 rounded-xl bg-surface-low text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
          />
        </div>

        {/* Atalho rápido: usar capa de um jogo zerado como wallpaper */}
        {completedGames.filter((g) => g.imageUrl).length > 0 && (
          <div className="space-y-1.5">
            <span className="text-[11px] font-mono text-zinc-400">Ou use a capa de um jogo do seu Vault:</span>
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
              {completedGames
                .filter((g) => g.imageUrl)
                .slice(0, 10)
                .map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setCustomBannerUrl(g.imageUrl)}
                    className={`w-24 aspect-[16/10] rounded-lg overflow-hidden shrink-0 cursor-pointer transition-all ${
                      customBannerUrl === g.imageUrl ? 'ring-2 ring-white opacity-100' : 'opacity-65 hover:opacity-100'
                    }`}
                    title={`Usar capa de ${g.title} como fundo`}
                  >
                    <img src={g.imageUrl} alt={g.title} className="w-full h-full object-cover" />
                  </button>
                ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {BANNER_THEMES.map((bt) => (
            <button
              key={bt.id}
              type="button"
              onClick={() => {
                setBannerTheme(bt.id);
                setCustomBannerUrl('');
              }}
              className={`h-11 rounded-xl bg-gradient-to-r ${bt.gradient} px-3 flex items-center justify-between text-xs font-semibold text-white cursor-pointer ${
                !customBannerUrl && bannerTheme === bt.id ? 'ring-2 ring-white' : 'opacity-75 hover:opacity-100'
              }`}
            >
              <span className="truncate">{bt.name}</span>
              {!customBannerUrl && bannerTheme === bt.id && <Check className="w-3.5 h-3.5 shrink-0" />}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Destaque de Arte / GIF + Jogo Favorito */}
      <div className="p-5 rounded-2xl bg-black/50 backdrop-blur-md space-y-4">
        <div className="flex items-center gap-2 text-xs font-gamer font-bold uppercase tracking-wider text-zinc-300">
          <Sparkles className="w-4 h-4" style={{ color: accentColor }} />
          Vitrine de Arte / GIF & Jogo Favorito
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-mono uppercase text-zinc-400">URL da Arte ou GIF em Destaque</label>
            <input
              type="url"
              value={featuredArtworkUrl}
              onChange={(e) => setFeaturedArtworkUrl(e.target.value)}
              placeholder="https://... (GIF animado ou imagem)"
              className="w-full px-3.5 py-2 rounded-xl bg-surface-low text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-mono uppercase text-zinc-400">Legenda da Arte (opcional)</label>
            <input
              type="text"
              maxLength={90}
              value={featuredArtworkCaption}
              onChange={(e) => setFeaturedArtworkCaption(e.target.value)}
              placeholder="Ex: Minha cena favorita..."
              className="w-full px-3.5 py-2 rounded-xl bg-surface-low text-xs text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-zinc-400">
            <Heart className="w-3.5 h-3.5" />
            Jogo Favorito em Destaque
          </label>
          <select
            value={favoriteGameTitle}
            onChange={(e) => setFavoriteGameTitle(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl bg-surface-low text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50 cursor-pointer"
          >
            <option value="">Automático (Maior Nota do Vault)</option>
            {completedGames.map((g) => (
              <option key={g.id} value={g.title}>
                {g.title} {g.rating ? `(★ ${g.rating})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Botão Salvar */}
      <div className="flex items-center justify-end gap-3">
        {saveSuccess && (
          <span className="text-xs font-mono text-emerald-400 flex items-center gap-1.5 font-bold">
            <Check className="w-4 h-4" />
            Perfil salvo!
          </span>
        )}
        <button
          type="submit"
          disabled={isSaving}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-bright text-black font-gamer font-bold text-sm transition-colors disabled:opacity-50 cursor-pointer"
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
          Salvar Personalização
        </button>
      </div>
    </form>
  );
}