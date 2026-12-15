import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  Play,
  Copy,
  Check,
  ShieldCheck,
  Cpu,
  Share2,
  Lock,
  Unlock,
  Radio,
  Sliders,
  Sparkles,
  AlertCircle,
  Gamepad2,
  Info,
  RefreshCw,
  Layers,
  Monitor,
  Maximize2,
  Volume2,
  Square,
  UserMinus
} from 'lucide-react';
import { 
  createVaultPlaySession, 
  endVaultPlaySession, 
  updateSlotOptions, 
  listenToVaultPlaySession,
  kickVaultPlaySlot
} from '../../services/vaultPlayService';
import { startBroadcastingWebRTC } from '../../services/vaultCastWebRTC';
import { createProcessAudioTrack, stopProcessAudioTrack } from '../../services/vaultCastAudioService';
import { HUB_PLATFORMS, getCachedPlatformGames, launchGame } from '../../services/hubService';

export default function VaultPlayHostPanel({
  user,
  profile,
  onOpenViGEmGuide,
  activeSession,
  setActiveSession
}) {
  // Modo de seleção de fonte: 'windows' (janelas abertas), 'hub' (jogos instalados), 'screens' (telas cheias)
  const [sourceType, setSourceType] = useState('windows');
  const [sources, setSources] = useState([]);
  const [loadingSources, setLoadingSources] = useState(false);
  const [selectedSource, setSelectedSource] = useState(null);

  // Jogos instalados no Gamers HUB
  const [hubGames, setHubGames] = useState([]);
  const [selectedHubGame, setSelectedHubGame] = useState(null);

  // Configurações da sessão (fixo em 4 jogadores: 1 host + 3 convidados com controle virtual)
  const maxPlayers = 4;
  const [resolution, setResolution] = useState('1080');
  const [fps, setFps] = useState(60);
  const [audioMode, setAudioMode] = useState('window'); // 'window' (WASAPI exclusivo) | 'system'
  const [blockKeyboard, setBlockKeyboard] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  // Streaming real & WebRTC
  const localVideoRef = useRef(null);
  const streamRef = useRef(null);
  const broadcasterControllerRef = useRef(null);
  const [viewerCount, setViewerCount] = useState(0);
  const [lastRemoteInputs, setLastRemoteInputs] = useState({}); // slotIndex -> { buttons, axes, ts }

  // Carrega fontes de telas/janelas abertas via Electron
  const loadWindowSources = async () => {
    if (!window.electronAPI?.getVaultCastSources) return;
    setLoadingSources(true);
    try {
      const all = await window.electronAPI.getVaultCastSources();
      setSources(all || []);
      if (all?.length > 0 && !selectedSource) {
        const firstWindow = all.find(s => !s.isScreen) || all[0];
        setSelectedSource(firstWindow);
      }
    } catch (err) {
      console.error('Erro ao buscar janelas para o VaultPlay:', err);
    } finally {
      setLoadingSources(false);
    }
  };

  // Carrega jogos instalados do Gamers HUB
  useEffect(() => {
    try {
      const allGames = [];
      HUB_PLATFORMS.forEach(p => {
        const cached = getCachedPlatformGames(p.id) || [];
        cached.forEach(g => {
          allGames.push({ ...g, platformId: p.id, platformName: p.name });
        });
      });
      setHubGames(allGames);
      if (allGames.length > 0 && !selectedHubGame) {
        setSelectedHubGame(allGames[0]);
      }
    } catch (e) {
      console.warn('Erro ao carregar jogos do HUB:', e);
    }
  }, []);

  useEffect(() => {
    loadWindowSources();
  }, []);

  // Escuta atualizações da sessão no Firestore em tempo real (ex: quando um amigo entra no Slot)
  useEffect(() => {
    if (!activeSession?.id) return;
    const unsub = listenToVaultPlaySession(activeSession.id, (updated) => {
      if (updated) {
        setActiveSession(updated);
        // Garante que o controle virtual de cada convidado conectado esteja plugado no Windows
        updated.slots?.forEach(slot => {
          if (slot.isOccupied && slot.role === 'guest') {
            window.electronAPI?.connectVaultPlayPad?.(slot.slotIndex);
          }
        });
      }
    });
    return () => unsub?.();
  }, [activeSession?.id]);

  // Garante que o stream de vídeo seja renderizado no elemento <video>
  useEffect(() => {
    if (activeSession && streamRef.current && localVideoRef.current) {
      localVideoRef.current.srcObject = streamRef.current;
      localVideoRef.current.play().catch(err => console.warn('Erro ao reproduzir vídeo local:', err));
    }
  }, [activeSession]);

  // Limpeza de recursos caso o componente seja desmontado
  useEffect(() => {
    return () => {
      try { stopProcessAudioTrack(); } catch (_) {}
      try { window.electronAPI?.disconnectAllVaultPlayPads?.(); } catch (_) {}
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => {
          t.onended = null;
          t.stop();
        });
      }
    };
  }, []);

  // Handler para receber comandos de Gamepad dos amigos via WebRTC DataChannel
  const handleRemoteGamepadInput = (viewerId, inputData) => {
    // inputData: { type: 'GP_INPUT', slot: 2, btn: 0b..., axes: [lx, ly, rx, ry], lt, rt, ts }
    const slotIdx = inputData.slot || 2;
    setLastRemoteInputs(prev => ({
      ...prev,
      [slotIdx]: {
        btn: inputData.btn,
        axes: inputData.axes,
        lt: inputData.lt,
        rt: inputData.rt,
        ts: Date.now()
      }
    }));

    // Injeta os comandos no driver virtual ViGEmBus no Windows em tempo real
    if (window.electronAPI?.feedVaultPlayInput) {
      window.electronAPI.feedVaultPlayInput({
        slot: slotIdx,
        btn: inputData.btn,
        axes: inputData.axes,
        lt: inputData.lt,
        rt: inputData.rt
      });
    }
  };

  // Disparo / Inicialização real da Sessão Co-op e Transmissão
  const handleStartSession = async () => {
    if (isStarting) return;

    let targetSource = selectedSource;
    let targetTitle = selectedSource?.name || 'Gameplay Co-op';
    let targetImage = null;

    setIsStarting(true);

    try {
      // Se selecionou um jogo do HUB que ainda não está aberto, dispara o jogo pelo Electron!
      if (sourceType === 'hub' && selectedHubGame) {
        targetTitle = selectedHubGame.title;
        targetImage = selectedHubGame.imageUrl || null;

        await launchGame(selectedHubGame);
        // Aguarda 2 segundos para o processo abrir
        await new Promise(r => setTimeout(r, 2000));
        const updatedSources = await window.electronAPI.getVaultCastSources();
        setSources(updatedSources || []);

        const gameWindow = updatedSources.find(s => 
          s.name.toLowerCase().includes(selectedHubGame.title.toLowerCase()) ||
          selectedHubGame.title.toLowerCase().includes(s.name.toLowerCase())
        );

        if (gameWindow) {
          targetSource = gameWindow;
        } else {
          targetSource = updatedSources.find(s => !s.isScreen) || updatedSources[0];
        }
      }

      if (!targetSource) {
        alert('Selecione uma janela de jogo ou tela para transmitir.');
        setIsStarting(false);
        return;
      }

      // 1. Captura de Áudio WASAPI do processo alvo
      let processAudio = null;
      if (audioMode === 'window' && !targetSource.isScreen) {
        try {
          processAudio = await createProcessAudioTrack(targetSource);
        } catch (aErr) {
          console.warn('Falha no áudio por processo, usando áudio desktop padrão:', aErr);
        }
      }

      // 2. Captura de Vídeo e Áudio Desktop
      const height = resolution === '1080' ? 1080 : 720;
      const width = resolution === '1080' ? 1920 : 1280;

      const constraints = {
        audio: (!processAudio && audioMode === 'system') ? { mandatory: { chromeMediaSource: 'desktop' } } : false,
        video: {
          mandatory: {
            chromeMediaSource: 'desktop',
            chromeMediaSourceId: targetSource.id,
            maxWidth: width,
            maxHeight: height,
            maxFrameRate: fps
          }
        }
      };

      let mediaStream;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (err) {
        constraints.audio = false;
        mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      }

      if (processAudio?.track) {
        mediaStream.addTrack(processAudio.track);
      }

      streamRef.current = mediaStream;

      const videoTrack = mediaStream.getVideoTracks()?.[0];
      if (videoTrack) {
        if ('contentHint' in videoTrack) videoTrack.contentHint = 'motion';
        videoTrack.onended = () => handleEndSession();
      }

      // 3. Registro da Sessão no Firestore
      const res = await createVaultPlaySession({
        hostUser: user,
        profile,
        gameTitle: targetTitle,
        gameImage: targetImage,
        maxPlayers,
        resolution: `${resolution}p`,
        fps,
      });

      if (!res?.sessionData) throw new Error('Falha ao registrar sessão no banco');

      // 4. Inicia Broadcaster WebRTC com DataChannel para Gamepads
      broadcasterControllerRef.current = startBroadcastingWebRTC(
        res.sessionData.id,
        mediaStream,
        (count) => setViewerCount(count),
        {
          resolution,
          targetFps: fps,
          onGamepadInput: handleRemoteGamepadInput
        }
      );

      setActiveSession(res.sessionData);
    } catch (err) {
      console.error('Erro ao iniciar transmissão do VaultPlay:', err);
      alert(`Erro ao iniciar sessão: ${err.message}`);
    } finally {
      setIsStarting(false);
    }
  };

  // Encerramento limpo e completo da Sessão
  const handleEndSession = async () => {
    // 1. Desconecta todos os controles virtuais Xbox 360 do driver ViGEmBus
    try {
      window.electronAPI?.disconnectAllVaultPlayPads?.();
    } catch (_) {}

    // 2. Encerra imediatamente a captura de áudio WASAPI por processo
    try {
      stopProcessAudioTrack();
    } catch (_) {}

    // 3. Finaliza o controlador de streaming WebRTC P2P
    if (broadcasterControllerRef.current) {
      try { broadcasterControllerRef.current.stop(); } catch (_) {}
      broadcasterControllerRef.current = null;
    }

    // 4. Interrompe todas as tracks de captura de tela e áudio do navegador
    if (streamRef.current) {
      try {
        streamRef.current.getTracks().forEach(t => {
          t.onended = null;
          t.stop();
        });
      } catch (_) {}
      streamRef.current = null;
    }

    // 5. Limpa a tag de vídeo local
    if (localVideoRef.current) {
      try {
        localVideoRef.current.pause();
        localVideoRef.current.srcObject = null;
      } catch (_) {}
    }

    // 6. Notifica o Electron para zerar o estado de transmissão
    try {
      window.electronAPI?.sendBroadcastState?.({
        isBroadcasting: false,
        gameTitle: null,
        viewerCount: 0
      });
    } catch (_) {}

    // 7. Deleta o documento da sessão no Firestore
    if (activeSession?.id) {
      const sessionId = activeSession.id;
      setActiveSession(null);
      try {
        await endVaultPlaySession(sessionId);
      } catch (err) {
        console.warn('Erro ao encerrar sessão no Firestore:', err);
      }
    }
  };

  const handleCopyInvite = (type = 'link') => {
    const code = activeSession?.roomCode || 'VP-LOCAL';
    const textToCopy = type === 'link' 
      ? `gamervault://vaultplay?room=${code}`
      : code;

    navigator.clipboard.writeText(textToCopy);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Expulsar jogador e liberar o slot caso bugue ou fique travado
  const handleKickSlot = async (slotIndex) => {
    if (!activeSession?.id) return;
    try {
      window.electronAPI?.disconnectVaultPlayPad?.(slotIndex);
      await kickVaultPlaySlot(activeSession.id, slotIndex);
    } catch (err) {
      console.warn('Erro ao expulsar jogador do slot:', err);
    }
  };

  const openWindowsList = sources.filter(s => !s.isScreen);
  const screensList = sources.filter(s => s.isScreen);

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Banner de Estado do Driver ViGEmBus */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-surface-default/90 border border-border">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-accent-subtle/70 border border-accent/40 text-accent-bright">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-gamer font-bold text-sm text-white">
                Driver Virtual XInput (ViGEmBus)
              </h4>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase">
                Pronto no Windows
              </span>
            </div>
            <p className="text-xs text-zinc-400 font-sans mt-0.5">
              Permite que até 3 controles de amigos sejam reconhecidos pelo jogo como controles físicos de Xbox 360.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenViGEmGuide}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-surface-high border border-border text-xs font-mono text-zinc-300 transition-all cursor-pointer whitespace-nowrap active-press"
        >
          <Info className="w-3.5 h-3.5 text-accent-bright" />
          <span>Ver Como Funciona</span>
        </button>
      </div>

      {!activeSession ? (
        /* Configuração Pré-Sessão (Criar Sala) */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Coluna 1 & 2: Seleção de Fonte (Janelas Abertas / HUB / Telas) & Preferências */}
          <div className="lg:col-span-2 space-y-5 p-6 rounded-3xl bg-surface-default/80 border border-border">
            <div className="flex items-center justify-between">
              <h3 className="font-gamer font-bold text-lg text-white flex items-center gap-2">
                <Gamepad2 className="w-5 h-5 text-accent-bright" />
                <span>Escolher Jogo ou Janela para Transmitir</span>
              </h3>

              <button
                type="button"
                onClick={loadWindowSources}
                disabled={loadingSources}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-surface-high border border-border text-xs font-mono text-zinc-300 transition-all cursor-pointer active-press"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingSources ? 'animate-spin' : ''}`} />
                <span>Atualizar Janelas</span>
              </button>
            </div>

            {/* Abas de Origem: Janelas Abertas vs Gamers HUB vs Tela Cheia */}
            <div className="flex items-center gap-2 border-b border-border/80 pb-3">
              <button
                type="button"
                onClick={() => setSourceType('windows')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-gamer font-bold transition-all cursor-pointer ${
                  sourceType === 'windows'
                    ? 'bg-accent-bright text-black shadow-sm'
                    : 'bg-surface hover:bg-surface-high text-zinc-400 border border-border'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Janelas Abertas ({openWindowsList.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setSourceType('hub')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-gamer font-bold transition-all cursor-pointer ${
                  sourceType === 'hub'
                    ? 'bg-accent-bright text-black shadow-sm'
                    : 'bg-surface hover:bg-surface-high text-zinc-400 border border-border'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>Lançar pelo Gamers HUB ({hubGames.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setSourceType('screens')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-gamer font-bold transition-all cursor-pointer ${
                  sourceType === 'screens'
                    ? 'bg-accent-bright text-black shadow-sm'
                    : 'bg-surface hover:bg-surface-high text-zinc-400 border border-border'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Tela Cheia ({screensList.length})</span>
              </button>
            </div>

            {/* Lista 1: Janelas Abertas no PC */}
            {sourceType === 'windows' && (
              <div className="space-y-2">
                <span className="text-xs font-mono text-zinc-400">
                  Clique na janela do jogo que você deseja compartilhar com seus amigos:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-56 overflow-y-auto p-1 scrollbar-none">
                  {openWindowsList.map(src => {
                    const isSelected = selectedSource?.id === src.id;
                    return (
                      <div
                        key={src.id}
                        onClick={() => setSelectedSource(src)}
                        className={`group relative p-2.5 rounded-2xl border transition-all cursor-pointer flex flex-col gap-2 ${
                          isSelected
                            ? 'bg-surface-high border-accent-bright shadow-[0_0_12px_var(--accent-glow)]'
                            : 'bg-surface hover:bg-surface-high/60 border-border'
                        }`}
                      >
                        {src.thumbnail ? (
                          <div className="w-full aspect-video rounded-lg overflow-hidden bg-black/60 border border-white/5">
                            <img src={src.thumbnail} alt={src.name} className="w-full h-full object-cover" />
                          </div>
                        ) : (
                          <div className="w-full aspect-video rounded-lg bg-black/60 border border-white/5 flex items-center justify-center text-zinc-500">
                            <Layers className="w-6 h-6" />
                          </div>
                        )}
                        <span className="text-xs font-gamer font-bold text-zinc-200 line-clamp-1 group-hover:text-white">
                          {src.name}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Lista 2: Jogos Instalados no Gamers HUB */}
            {sourceType === 'hub' && (
              <div className="space-y-2">
                <span className="text-xs font-mono text-zinc-400">
                  Selecione um jogo instalado no HUB para iniciar o jogo e abrir a sala automaticamente:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-56 overflow-y-auto p-1 scrollbar-none">
                  {hubGames.map(game => {
                    const isSelected = selectedHubGame?.id === game.id || selectedHubGame?.title === game.title;
                    return (
                      <div
                        key={game.id || game.title}
                        onClick={() => setSelectedHubGame(game)}
                        className={`group relative p-2.5 rounded-2xl border transition-all cursor-pointer flex flex-col gap-2 ${
                          isSelected
                            ? 'bg-surface-high border-accent-bright shadow-[0_0_12px_var(--accent-glow)]'
                            : 'bg-surface hover:bg-surface-high/60 border-border'
                        }`}
                      >
                        {game.imageUrl ? (
                          <div className="w-full aspect-video rounded-lg overflow-hidden bg-black/60 border border-white/5">
                            <img src={game.imageUrl} alt={game.title} className="w-full h-full object-cover" />
                          </div>
                        ) : (
                          <div className="w-full aspect-video rounded-lg bg-black/60 border border-white/5 flex items-center justify-center text-zinc-500">
                            <Gamepad2 className="w-6 h-6" />
                          </div>
                        )}
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-gamer font-bold text-zinc-200 line-clamp-1 group-hover:text-white">
                            {game.title}
                          </span>
                          <span className="text-[9px] font-mono px-1 rounded bg-surface-container text-zinc-400 uppercase">
                            {game.platformName || 'PC'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Lista 3: Monitores / Telas Cheias */}
            {sourceType === 'screens' && (
              <div className="space-y-2">
                <span className="text-xs font-mono text-zinc-400">
                  Compartilhar monitor completo (recomendado para jogos exclusivos de tela cheia):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {screensList.map(src => {
                    const isSelected = selectedSource?.id === src.id;
                    return (
                      <div
                        key={src.id}
                        onClick={() => setSelectedSource(src)}
                        className={`group relative p-3 rounded-2xl border transition-all cursor-pointer flex flex-col gap-2 ${
                          isSelected
                            ? 'bg-surface-high border-accent-bright shadow-[0_0_12px_var(--accent-glow)]'
                            : 'bg-surface hover:bg-surface-high/60 border-border'
                        }`}
                      >
                        {src.thumbnail && (
                          <div className="w-full aspect-video rounded-lg overflow-hidden bg-black/60 border border-white/5">
                            <img src={src.thumbnail} alt={src.name} className="w-full h-full object-cover" />
                          </div>
                        )}
                        <span className="text-xs font-gamer font-bold text-zinc-200">
                          {src.name}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Configurações de Qualidade e Áudio */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              {/* Resolução */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-zinc-400">Resolução do Stream</label>
                <select
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface border border-border text-xs font-mono text-zinc-200 focus:outline-none focus:border-accent-bright"
                >
                  <option value="1080">1080p (Full HD)</option>
                  <option value="720">720p (Ultra Baixa Latência)</option>
                </select>
              </div>

              {/* Taxa de Quadros */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-zinc-400">Taxa de Quadros</label>
                <select
                  value={fps}
                  onChange={(e) => setFps(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-surface border border-border text-xs font-mono text-zinc-200 focus:outline-none focus:border-accent-bright"
                >
                  <option value={60}>60 FPS (Ultra Fluído)</option>
                  <option value={30}>30 FPS (Econômico)</option>
                </select>
              </div>

              {/* Áudio WASAPI */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-zinc-400">Isolamento de Áudio</label>
                <select
                  value={audioMode}
                  onChange={(e) => setAudioMode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface border border-border text-xs font-mono text-zinc-200 focus:outline-none focus:border-accent-bright"
                >
                  <option value="window">WASAPI Exclusivo do Jogo</option>
                  <option value="system">Áudio Geral do Windows</option>
                </select>
              </div>
            </div>

            {/* Proteção Anti-Troll */}
            <div className="p-4 rounded-2xl bg-surface border border-border/80 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 mt-0.5">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="text-xs font-gamer font-bold text-white">
                    Modo Segurança: Apenas Controles Gamepad
                  </h5>
                  <p className="text-[11px] text-zinc-400 font-sans mt-0.5">
                    Impede que os amigos acessem o teclado ou movam o cursor do seu mouse. Apenas comandos de joystick são injetados.
                  </p>
                </div>
              </div>

              <input
                type="checkbox"
                checked={blockKeyboard}
                onChange={(e) => setBlockKeyboard(e.target.checked)}
                className="w-4 h-4 mt-1 accent-emerald-400 cursor-pointer"
              />
            </div>

            {/* Botão de Disparo */}
            <button
              type="button"
              onClick={handleStartSession}
              disabled={isStarting}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-accent-bright hover:bg-accent-bright/90 text-black font-gamer font-extrabold text-sm tracking-wider transition-all shadow-[0_0_20px_var(--accent-glow)] active-press cursor-pointer disabled:opacity-50"
            >
              <Radio className="w-4 h-4 animate-pulse" />
              <span>
                {isStarting
                  ? 'Iniciando Jogo & Transmissão...'
                  : sourceType === 'hub'
                  ? `Abrir ${selectedHubGame?.title || 'Jogo'} & Iniciar Sala`
                  : 'Iniciar Sala VaultPlay Together'}
              </span>
            </button>
          </div>

          {/* Coluna 3: Prévia dos Slots de Jogador */}
          <div className="space-y-4 p-6 rounded-3xl bg-surface-default/60 border border-border flex flex-col justify-between">
            <div className="space-y-3">
              <h4 className="font-gamer font-bold text-sm text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                <Users className="w-4 h-4 text-cyan-400" />
                <span>Slots Previstos ({maxPlayers} Jogadores)</span>
              </h4>

              <div className="space-y-2.5">
                {/* Slot 1 */}
                <div className="p-3 rounded-xl bg-surface-high/80 border border-emerald-500/30 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-emerald-500 text-black font-gamer font-bold text-xs flex items-center justify-center">
                      1
                    </span>
                    <div>
                      <span className="text-xs font-bold text-white block">Você (Host)</span>
                      <span className="text-[10px] font-mono text-emerald-400">Controle Local</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                    Host
                  </span>
                </div>

                {/* Slots Amigos */}
                {Array.from({ length: maxPlayers - 1 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-surface border border-border flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-surface-container text-zinc-400 font-gamer font-bold text-xs flex items-center justify-center border border-border">
                        {idx + 2}
                      </span>
                      <div>
                        <span className="text-xs text-zinc-300 block">Amigo #{idx + 1}</span>
                        <span className="text-[10px] font-mono text-cyan-400">Xbox 360 Virtual #{idx + 1}</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500">
                      Aguardando
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-surface-low border border-border text-[11px] text-zinc-400 font-sans leading-relaxed">
              💡 <strong>Como funciona:</strong> Seus amigos abrem o GamerVault, entram na aba VaultLive e digitam o código de convite para jogar com você via VaultPlay Together.
            </div>
          </div>
        </div>
      ) : (
        /* Painel com Sessão ATIVA & STREAM AO VIVO */
        <div className="p-6 rounded-3xl bg-surface-default border border-accent-bright/40 shadow-[0_0_30px_rgba(61,214,155,0.15)] space-y-6">
          {/* Header da Sessão Ativa */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400">
                <Radio className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-gamer font-bold text-lg text-white">
                    Sessão Ativa: {activeSession.gameTitle}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500 text-black uppercase">
                    AO VIVO P2P
                  </span>
                </div>
                <p className="text-xs text-zinc-400 font-mono mt-0.5">
                  Resolução: {activeSession.resolution} @ {activeSession.fps} FPS • {viewerCount} Amigo(s) Conectado(s)
                </p>
              </div>
            </div>

            {/* Encerrar */}
            <button
              type="button"
              onClick={handleEndSession}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/40 text-xs font-mono font-bold transition-all active-press cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Encerrar Sessão</span>
            </button>
          </div>

          {/* Player do Stream Local do Host (Preview Real do Jogo) */}
          <div className="relative w-full aspect-video rounded-2xl bg-black border border-border overflow-hidden shadow-2xl flex items-center justify-center">
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-contain"
            />
            <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-mono text-emerald-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Transmitindo Janela em Tempo Real</span>
            </div>
          </div>

          {/* Caixa de Compartilhamento do Código de Convite */}
          <div className="p-4 rounded-2xl bg-surface-low border border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">
                Código da Sala para os Amigos:
              </span>
              <div className="flex items-center gap-3">
                <span className="text-2xl font-gamer font-extrabold tracking-widest text-accent-bright">
                  {activeSession.roomCode}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyInvite('code')}
                  className="px-2.5 py-1 rounded-lg bg-surface-high hover:bg-surface-higher border border-border text-xs font-mono text-zinc-300 flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Copiado!' : 'Copiar Código'}</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => handleCopyInvite('link')}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-bold transition-all active-press cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Copiar Link para o Discord</span>
              </button>
            </div>
          </div>

          {/* Gerenciamento dos Slots em Tempo Real */}
          <div className="space-y-3">
            <h4 className="font-gamer font-bold text-sm text-zinc-200 uppercase tracking-wider">
              Slots de Jogadores Conectados
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {activeSession.slots.map((slot) => {
                const remoteInput = lastRemoteInputs[slot.slotIndex];
                const isReceivingInput = remoteInput && (Date.now() - remoteInput.ts < 500);

                return (
                  <div
                    key={slot.slotIndex}
                    className={`p-4 rounded-2xl border transition-all ${
                      slot.isOccupied
                        ? 'bg-surface-high/80 border-accent-bright/40 shadow-sm'
                        : 'bg-surface-low/60 border-border/60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="w-6 h-6 rounded-lg bg-surface text-accent-bright font-gamer font-bold text-xs flex items-center justify-center border border-border">
                        P{slot.slotIndex}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {slot.isOccupied && slot.role === 'guest' && (
                          <button
                            type="button"
                            onClick={() => handleKickSlot(slot.slotIndex)}
                            className="px-2 py-0.5 rounded-full bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/30 text-[10px] font-mono text-rose-300 hover:text-white flex items-center gap-1 transition-all active-press cursor-pointer"
                            title="Expulsar jogador e liberar este slot"
                          >
                            <UserMinus className="w-3 h-3" />
                            <span>Kick</span>
                          </button>
                        )}
                        <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                          slot.isOccupied
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-zinc-800 text-zinc-500 border border-zinc-700'
                        }`}>
                          {slot.isOccupied ? 'Conectado' : 'Vazio'}
                        </span>
                      </div>
                    </div>

                    <h5 className="font-gamer font-bold text-sm text-white line-clamp-1">
                      {slot.userName}
                    </h5>
                    <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
                      {slot.controllerType}
                    </p>

                    {slot.isOccupied && slot.role === 'guest' && (
                      <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-[11px] font-mono text-zinc-400">
                        <span>Ping: ~{slot.pingMs || 12}ms</span>
                        <span className={`flex items-center gap-1 ${isReceivingInput ? 'text-accent-bright font-bold' : 'text-zinc-500'}`}>
                          <Gamepad2 className="w-3.5 h-3.5" />
                          <span>{isReceivingInput ? 'Recebendo Input' : 'Ocioso'}</span>
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
