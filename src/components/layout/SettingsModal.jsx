import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Settings,
  X,
  Power,
  Minimize2,
  Check,
  Zap,
  Keyboard,
  RotateCw,
  Rocket,
  Gamepad2,
  VolumeX,
  Monitor,
  Sliders
} from 'lucide-react';

const PRESET_GLOBAL_SHORTCUTS = [
  { label: 'Alt + Espaço', value: 'Alt+Space' },
  { label: 'Ctrl + Shift + G', value: 'CommandOrControl+Shift+G' },
  { label: 'Ctrl + Alt + V', value: 'CommandOrControl+Alt+V' },
  { label: 'F10', value: 'F10' }
];

const PRESET_OVERLAY_SHORTCUTS = [
  { label: 'Alt + O', value: 'Alt+O' },
  { label: 'Ctrl + Shift + O', value: 'CommandOrControl+Shift+O' },
  { label: 'Alt + H', value: 'Alt+H' },
  { label: 'F11', value: 'F11' },
  { label: 'F12', value: 'F12' }
];

const FPS_CORNERS = [
  { id: 'top-left', label: 'Superior Esquerdo' },
  { id: 'top-right', label: 'Superior Direito' },
  { id: 'bottom-left', label: 'Inferior Esquerdo' },
  { id: 'bottom-right', label: 'Inferior Direito' }
];

function SettingToggleRow({ icon: Icon, title, description, checked, onToggle }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 px-4 rounded-xl bg-surface hover:bg-surface-high/60 transition-colors">
      <div className="flex items-start gap-3 min-w-0">
        <div className="p-2 rounded-lg bg-white/[0.05] text-accent-bright shrink-0 mt-0.5">
          <Icon className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-white">{title}</div>
          <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">{description}</p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
          checked ? 'bg-accent' : 'bg-white/15'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsModal({ onClose, onCheckUpdate }) {
  const [activeSection, setActiveSection] = useState('general'); // 'general' | 'shortcuts' | 'overlay' | 'updates'
  const [settings, setSettings] = useState({
    openAtLogin: false,
    startMinimized: false,
    minimizeToTray: true,
    globalShortcut: 'Alt+Space',
    overlayShortcut: 'Alt+O',
    overlayFpsPosition: 'top-right',
    startMuted: false
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [recordingTarget, setRecordingTarget] = useState(null); // 'global' | 'overlay' | null
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateFeedback, setUpdateFeedback] = useState(null);

  const handleCheckUpdateClick = async () => {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    setUpdateFeedback(null);
    try {
      const res = await onCheckUpdate?.();
      if (res?.hasUpdate) {
        setUpdateFeedback({ type: 'hasUpdate', message: `Nova versão v${res.latestVersion} disponível!` });
      } else {
        const currentVer = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '3.0.1';
        setUpdateFeedback({ type: 'latest', message: `Você já está na versão mais recente (v${currentVer}).` });
      }
    } catch (_) {
      setUpdateFeedback({ type: 'error', message: 'Erro ao verificar atualizações no servidor.' });
    } finally {
      setCheckingUpdate(false);
    }
  };

  useEffect(() => {
    async function fetchSettings() {
      try {
        if (window.electronAPI?.getSettings) {
          const res = await window.electronAPI.getSettings();
          if (res) {
            setSettings((prev) => ({ ...prev, ...res }));
            try {
              localStorage.setItem('gamervault_settings', JSON.stringify(res));
            } catch (_) {}
          }
        } else {
          const saved = localStorage.getItem('gamervault_settings');
          if (saved) {
            setSettings((prev) => ({ ...prev, ...JSON.parse(saved) }));
          }
        }
      } catch (err) {
        console.error('Erro ao carregar configurações:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchSettings();
  }, []);

  useEffect(() => {
    if (!recordingTarget) return;

    const handleKeyDown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;

      const keys = [];
      if (e.ctrlKey) keys.push('CommandOrControl');
      if (e.altKey) keys.push('Alt');
      if (e.shiftKey) keys.push('Shift');

      let mainKey = e.key;
      if (mainKey === ' ') mainKey = 'Space';
      if (mainKey.length === 1) mainKey = mainKey.toUpperCase();

      keys.push(mainKey);
      const shortcutStr = keys.join('+');

      if (recordingTarget === 'overlay') {
        setSettings((prev) => ({ ...prev, overlayShortcut: shortcutStr }));
      } else {
        setSettings((prev) => ({ ...prev, globalShortcut: shortcutStr }));
      }
      setRecordingTarget(null);
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [recordingTarget]);

  const handleToggle = (key) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      try {
        localStorage.setItem('gamervault_settings', JSON.stringify(settings));
        if (settings.startMuted) {
          localStorage.setItem('gamervault_bgm_muted', 'true');
        }
      } catch (_) {}

      if (window.electronAPI?.saveSettings) {
        await window.electronAPI.saveSettings(settings);
      }

      window.dispatchEvent(new CustomEvent('gamervault:settings-updated', { detail: settings }));

      setSavedSuccess(true);
      setTimeout(() => {
        setSavedSuccess(false);
        onClose();
      }, 650);
    } catch (e) {
      console.error('Erro ao salvar configurações:', e);
    } finally {
      setSaving(false);
    }
  };

  if (typeof document === 'undefined') return null;

  const formatShortcutDisplay = (shortcut) => {
    if (!shortcut) return 'Nenhum';
    return shortcut
      .replace('CommandOrControl', 'Ctrl')
      .replace('Space', 'Espaço');
  };

  const navItems = [
    { id: 'general', label: 'Geral & Sistema', icon: Sliders },
    { id: 'shortcuts', label: 'Atalhos Globais', icon: Keyboard },
    { id: 'overlay', label: 'Overlay In-Game', icon: Monitor },
    { id: 'updates', label: 'Atualizações', icon: RotateCw }
  ];

  const currentVersion = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '3.0.1';

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150 select-none"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl h-[540px] max-h-[88vh] flex flex-col rounded-2xl bg-surface-container shadow-2xl text-white overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Corpo 2 Colunas (Estilo Discord / Steam) */}
        <div className="flex-1 flex flex-col sm:flex-row min-h-0">
          {/* Sidebar Esquerda */}
          <aside className="sm:w-56 bg-surface-low p-4 flex flex-col justify-between shrink-0">
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2 pt-1">
                <div className="flex items-center gap-2">
                  <Settings className="w-4 h-4 text-accent-bright" />
                  <h2 className="text-sm font-gamer font-bold tracking-wide text-white">
                    Configurações
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="sm:hidden p-1 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="flex sm:flex-col gap-1 overflow-x-auto scrollbar-none">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveSection(item.id);
                        setRecordingTarget(null);
                      }}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-accent-subtle text-accent-bright'
                          : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="hidden sm:block px-2 pt-4 text-[11px] font-mono text-zinc-500">
              Gamer's Vault v{currentVersion}
            </div>
          </aside>

          {/* Conteúdo Principal à Direita */}
          <div className="flex-1 flex flex-col min-w-0 min-h-0">
            <div className="hidden sm:flex items-center justify-between px-6 pt-5 pb-3">
              <div>
                <h3 className="text-lg font-gamer font-bold text-white">
                  {navItems.find((n) => n.id === activeSection)?.label}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                title="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-3 space-y-3">
              {loading ? (
                <div className="py-16 text-center text-xs font-mono text-zinc-400">
                  Carregando preferências...
                </div>
              ) : (
                <>
                  {/* ABA 1: GERAL & SISTEMA */}
                  {activeSection === 'general' && (
                    <div className="space-y-2.5">
                      <SettingToggleRow
                        icon={Power}
                        title="Iniciar com o Windows"
                        description="Abre o Gamer's Vault automaticamente ao ligar o PC."
                        checked={settings.openAtLogin}
                        onToggle={() => handleToggle('openAtLogin')}
                      />
                      <SettingToggleRow
                        icon={Minimize2}
                        title="Iniciar minimizado na bandeja"
                        description="Inicia em segundo plano sem abrir a janela principal na tela."
                        checked={settings.startMinimized}
                        onToggle={() => handleToggle('startMinimized')}
                      />
                      <SettingToggleRow
                        icon={Zap}
                        title="Minimizar para a bandeja ao fechar"
                        description="Mantém o app em standby de consumo zero no ícone do relógio."
                        checked={settings.minimizeToTray}
                        onToggle={() => handleToggle('minimizeToTray')}
                      />
                      <SettingToggleRow
                        icon={VolumeX}
                        title="Iniciar com música silenciada"
                        description="Começa com o player de trilha sonora (BGM) no mudo ao abrir o app."
                        checked={settings.startMuted}
                        onToggle={() => handleToggle('startMuted')}
                      />
                    </div>
                  )}

                  {/* ABA 2: ATALHOS GLOBAIS */}
                  {activeSection === 'shortcuts' && (
                    <div className="space-y-4">
                      {/* Atalho Global do App */}
                      <div className="p-4 rounded-xl bg-surface space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <div className="text-sm font-semibold text-white">Abrir / Trazer Gamer's Vault</div>
                            <div className="text-xs text-zinc-400">Restaura ou oculta a janela de qualquer lugar.</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setRecordingTarget(recordingTarget === 'global' ? null : 'global')}
                            className={`px-3.5 py-2 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${
                              recordingTarget === 'global'
                                ? 'bg-accent text-black'
                                : 'bg-surface-high text-accent-bright hover:bg-white/10'
                            }`}
                          >
                            {recordingTarget === 'global'
                              ? 'Pressione as teclas...'
                              : formatShortcutDisplay(settings.globalShortcut)}
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {PRESET_GLOBAL_SHORTCUTS.map((p) => (
                            <button
                              key={p.value}
                              type="button"
                              onClick={() => setSettings((prev) => ({ ...prev, globalShortcut: p.value }))}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-colors cursor-pointer ${
                                settings.globalShortcut === p.value
                                  ? 'bg-accent-subtle text-accent-bright font-bold'
                                  : 'bg-white/[0.04] text-zinc-400 hover:text-white'
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Atalho do Overlay In-Game */}
                      <div className="p-4 rounded-xl bg-surface space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <div className="text-sm font-semibold text-white">Overlay In-Game 2.0</div>
                            <div className="text-xs text-zinc-400">Abre o painel flutuante com guias e cronômetro por cima do jogo.</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setRecordingTarget(recordingTarget === 'overlay' ? null : 'overlay')}
                            className={`px-3.5 py-2 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${
                              recordingTarget === 'overlay'
                                ? 'bg-accent text-black'
                                : 'bg-surface-high text-accent-bright hover:bg-white/10'
                            }`}
                          >
                            {recordingTarget === 'overlay'
                              ? 'Pressione as teclas...'
                              : formatShortcutDisplay(settings.overlayShortcut)}
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {PRESET_OVERLAY_SHORTCUTS.map((p) => (
                            <button
                              key={p.value}
                              type="button"
                              onClick={() => setSettings((prev) => ({ ...prev, overlayShortcut: p.value }))}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-colors cursor-pointer ${
                                settings.overlayShortcut === p.value
                                  ? 'bg-accent-subtle text-accent-bright font-bold'
                                  : 'bg-white/[0.04] text-zinc-400 hover:text-white'
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ABA 3: OVERLAY IN-GAME */}
                  {activeSection === 'overlay' && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-xl bg-surface space-y-4">
                        <div>
                          <div className="text-sm font-semibold text-white flex items-center gap-2">
                            <Gamepad2 className="w-4 h-4 text-accent-bright" />
                            Posição do Contador de FPS / HUD
                          </div>
                          <p className="text-xs text-zinc-400 mt-0.5">
                            Escolha em qual canto da tela o mini-HUD do overlay aparece durante os jogos.
                          </p>
                        </div>

                        {/* Preview visual da tela 2x2 */}
                        <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-surface-low aspect-[16/8]">
                          {FPS_CORNERS.map((corner) => {
                            const selected = (settings.overlayFpsPosition || 'top-right') === corner.id;
                            return (
                              <button
                                key={corner.id}
                                type="button"
                                onClick={() => setSettings((prev) => ({ ...prev, overlayFpsPosition: corner.id }))}
                                className={`flex items-center justify-between p-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-accent-subtle text-accent-bright'
                                    : 'bg-white/[0.03] hover:bg-white/[0.07] text-zinc-400 hover:text-white'
                                }`}
                              >
                                <span>{corner.label}</span>
                                {selected && <Check className="w-4 h-4 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ABA 4: ATUALIZAÇÕES & STAND-BY */}
                  {activeSection === 'updates' && (
                    <div className="space-y-3">
                      <div className="p-4 rounded-xl bg-surface flex items-center justify-between gap-4">
                        <div>
                          <div className="text-sm font-semibold text-white">Versão do Aplicativo</div>
                          <div className="text-xs text-zinc-400 mt-0.5 font-mono">
                            Instalada: <span className="text-accent-bright font-bold">v{currentVersion}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleCheckUpdateClick}
                          disabled={checkingUpdate}
                          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-accent hover:bg-accent-bright text-black text-xs font-gamer font-bold transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          <RotateCw className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
                          <span>{checkingUpdate ? 'Buscando...' : 'Buscar Atualizações'}</span>
                        </button>
                      </div>

                      {updateFeedback && (
                        <div
                          className={`text-xs font-mono p-3.5 rounded-xl flex items-center gap-2 ${
                            updateFeedback.type === 'error'
                              ? 'bg-rose-500/15 text-rose-300'
                              : 'bg-accent-subtle text-accent-bright'
                          }`}
                        >
                          {updateFeedback.type === 'hasUpdate' ? (
                            <Rocket className="w-4 h-4 shrink-0" />
                          ) : (
                            <Check className="w-4 h-4 shrink-0" />
                          )}
                          <span>{updateFeedback.message}</span>
                        </div>
                      )}

                      <div className="p-4 rounded-xl bg-surface-low flex items-start gap-3">
                        <Zap className="w-4 h-4 text-accent-bright shrink-0 mt-0.5" />
                        <div className="text-xs text-zinc-400 leading-relaxed">
                          <strong className="text-zinc-200">Standby de Zero Consumo:</strong> quando minimizado na bandeja do Windows, músicas, animações e renderizações são pausadas automaticamente para não consumir CPU nem GPU durante seus jogos.
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Rodapé Limpo */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-surface-low/90 shrink-0">
          <span className="text-xs font-mono text-zinc-400">
            {savedSuccess ? (
              <span className="text-accent-bright flex items-center gap-1.5 font-bold">
                <Check className="w-3.5 h-3.5" />
                Configurações salvas!
              </span>
            ) : (
              'Alterações aplicadas imediatamente ao salvar.'
            )}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-accent hover:bg-accent-bright text-black text-xs font-gamer font-bold transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? 'Salvando...' : 'Salvar'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}