import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Plus,
  Bug,
  Lightbulb,
  Sparkles,
  MessageSquare,
  Globe,
  Lock,
  ThumbsUp,
  Send,
  Loader2
} from 'lucide-react';
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_STATUSES,
  subscribeFeedbackIssues,
  createFeedbackIssue,
  deleteFeedbackIssue
} from '../../services/feedbackService';
import FeedbackIssueThread from './FeedbackIssueThread';

const CATEGORY_ICONS = {
  bug: Bug,
  sugestao: Lightbulb,
  melhoria: Sparkles,
  outro: MessageSquare
};

export default function FeedbackModal({ user, profile, appVersion = '3.0.1', onClose }) {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [isCreating, setIsCreating] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('bug');
  const [isPublic, setIsPublic] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const isAdmin = Boolean(
    profile?.isAdmin ||
      profile?.nickname?.toLowerCase() === 'felipão' ||
      profile?.nickname?.toLowerCase() === 'felipao'
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const unsub = subscribeFeedbackIssues((list) => {
      setIssues(list);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const visibleIssues = useMemo(() => {
    return issues.filter((it) => {
      const canSee = it.isPublic || it.authorId === user?.uid || isAdmin;
      if (!canSee) return false;
      if (categoryFilter !== 'all' && it.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && it.status !== statusFilter) return false;
      return true;
    });
  }, [issues, user?.uid, isAdmin, categoryFilter, statusFilter]);

  const selectedIssue = useMemo(
    () => visibleIssues.find((it) => it.id === selectedId) || null,
    [visibleIssues, selectedId]
  );

  useEffect(() => {
    if (!isCreating && !selectedId && visibleIssues.length > 0) {
      setSelectedId(visibleIssues[0].id);
    }
  }, [visibleIssues, selectedId, isCreating]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!title.trim()) {
      setFormError('Coloque um título curto resumindo o bug ou sugestão.');
      return;
    }
    if (!description.trim()) {
      setFormError('Descreva um pouco mais pra ficar fácil de entender.');
      return;
    }
    setIsSubmitting(true);
    try {
      const created = await createFeedbackIssue({
        user,
        profile,
        title,
        description,
        category,
        isPublic,
        appVersion
      });
      setTitle('');
      setDescription('');
      setCategory('bug');
      setIsPublic(true);
      setIsCreating(false);
      setSelectedId(created.id);
    } catch (err) {
      setFormError(err?.message || 'Erro ao enviar feedback.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (issueId) => {
    await deleteFeedbackIssue(issueId);
    if (selectedId === issueId) setSelectedId(null);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl h-[86vh] flex flex-col rounded-3xl bg-surface-container text-white overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0"
          style={{
            background:
              'radial-gradient(ellipse 70% 120% at 10% 0%, color-mix(in srgb, var(--accent-bright) 16%, transparent), transparent 70%)'
          }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-accent-dim/50 text-accent-bright flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-gamer font-extrabold text-white tracking-tight">
                Feedback & Bugs
              </h2>
              <p className="text-xs text-zinc-400">
                Reporte bugs, sugira recursos e converse com a rapaziada direto por aqui.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsCreating(true);
                setFormError('');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent-bright hover:brightness-110 text-black text-xs font-gamer font-extrabold transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              Nova Mensagem
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              title="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filtros */}
        <div className="px-6 py-2.5 bg-black/20 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-gamer font-bold transition-colors cursor-pointer ${
                categoryFilter === 'all'
                  ? 'bg-accent-bright text-black'
                  : 'bg-surface-low text-zinc-400 hover:text-white'
              }`}
            >
              Todos
            </button>
            {FEEDBACK_CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.id];
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-gamer font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    active ? 'bg-white/15 text-white' : 'bg-surface-low text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3 h-3" style={{ color: cat.color }} />
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1">
            {[
              { id: 'all', label: 'Todos' },
              { id: 'aberto', label: 'Abertos' },
              { id: 'em_analise', label: 'Em análise' },
              { id: 'resolvido', label: 'Resolvidos' }
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`px-2 py-1 rounded-md text-[10px] font-mono transition-colors cursor-pointer ${
                  statusFilter === st.id
                    ? 'bg-white/15 text-white font-bold'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Corpo Principal */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          {/* Lista à Esquerda */}
          <div className="lg:col-span-5 overflow-y-auto p-4 space-y-2 bg-black/15">
            {loading ? (
              <div className="h-44 flex items-center justify-center text-xs text-zinc-400 gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-accent-bright" />
                Carregando mensagens...
              </div>
            ) : visibleIssues.length === 0 ? (
              <div className="p-6 rounded-2xl bg-surface-low/60 text-center space-y-2">
                <MessageSquare className="w-7 h-7 text-zinc-600 mx-auto" />
                <div className="text-xs font-gamer font-bold text-zinc-300">
                  Nenhuma mensagem por aqui ainda
                </div>
                <p className="text-[11px] text-zinc-500">
                  Achou algum bug ou tem uma ideia pro app? Clique em Nova Mensagem!
                </p>
              </div>
            ) : (
              visibleIssues.map((it) => {
                const cat =
                  FEEDBACK_CATEGORIES.find((c) => c.id === it.category) || FEEDBACK_CATEGORIES[3];
                const st =
                  FEEDBACK_STATUSES.find((s) => s.id === it.status) || FEEDBACK_STATUSES[0];
                const CatIcon = CATEGORY_ICONS[it.category] || MessageSquare;
                const active = !isCreating && selectedId === it.id;
                const upvoteCount = Array.isArray(it.upvotes) ? it.upvotes.length : 0;
                const replyCount = Array.isArray(it.replies) ? it.replies.length : 0;

                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => {
                      setIsCreating(false);
                      setSelectedId(it.id);
                    }}
                    className={`w-full text-left p-3.5 rounded-2xl transition-all cursor-pointer space-y-2 ${
                      active
                        ? 'bg-surface-high/90 ring-1 ring-accent-bright/45'
                        : 'bg-surface-low/75 hover:bg-surface-high/45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold shrink-0"
                          style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                        >
                          <CatIcon className="w-3 h-3" />
                          {cat.label}
                        </span>
                        <span
                          className="text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0"
                          style={{ backgroundColor: `${st.color}18`, color: st.color }}
                        >
                          {st.label}
                        </span>
                        {!it.isPublic && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-mono text-zinc-400">
                            <Lock className="w-2.5 h-2.5" />
                            Privado
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                        v{it.appVersion || appVersion}
                      </span>
                    </div>

                    <div className="text-sm font-gamer font-bold text-white line-clamp-1">
                      {it.title}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-zinc-400">
                      <span className="truncate">
                        por <strong className="text-zinc-200">{it.authorName}</strong>
                      </span>
                      <div className="flex items-center gap-3 font-mono text-[10px] shrink-0">
                        <span className="flex items-center gap-1">
                          <ThumbsUp className="w-3 h-3" />
                          {upvoteCount}
                        </span>
                        <span className="flex items-center gap-1">
                          <MessageSquare className="w-3 h-3" />
                          {replyCount}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Direita: Composer ou Thread */}
          <div className="lg:col-span-7 flex flex-col min-h-0 overflow-hidden">
            {isCreating ? (
              <form onSubmit={handleCreate} className="flex-1 overflow-y-auto p-6 space-y-5">
                <div>
                  <h3 className="text-base font-gamer font-extrabold text-white">
                    Enviar Feedback ou Reportar Bug
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Escolha a categoria e conte o que rolou ou o que você gostaria de ver no Gamer's Vault.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                    Categoria
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {FEEDBACK_CATEGORIES.map((cat) => {
                      const Icon = CATEGORY_ICONS[cat.id];
                      const active = category === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCategory(cat.id)}
                          className={`p-2.5 rounded-xl flex items-center justify-center gap-2 text-xs font-gamer font-bold transition-all cursor-pointer ${
                            active
                              ? 'bg-white/15 text-white ring-1 ring-white/30'
                              : 'bg-surface-low text-zinc-400 hover:text-white'
                          }`}
                        >
                          <Icon className="w-4 h-4" style={{ color: cat.color }} />
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                    Título
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={90}
                    placeholder="Ex: Capa não carrega ao editar jogo na vitrine"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-low text-sm text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                    Detalhes
                  </label>
                  <textarea
                    rows={5}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={1500}
                    placeholder="Explique o passo a passo do bug ou como essa ideia funcionaria..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-low text-sm text-white placeholder-zinc-500 resize-none focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright/50"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setIsPublic((v) => !v)}
                  className="w-full p-3.5 rounded-2xl bg-surface-low hover:bg-surface-high/60 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/[0.06] flex items-center justify-center shrink-0">
                      {isPublic ? (
                        <Globe className="w-4 h-4 text-accent-bright" />
                      ) : (
                        <Lock className="w-4 h-4 text-zinc-400" />
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-gamer font-bold text-white">
                        {isPublic
                          ? 'Público para a rapaziada (estilo Issues)'
                          : 'Privado (só você e o admin veem)'}
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        {isPublic
                          ? 'Todo mundo pode ver, apoiar (+1) e responder nessa thread.'
                          : 'Fica oculto da lista pública dos outros usuários.'}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`w-10 h-6 rounded-full p-1 transition-colors shrink-0 ${
                      isPublic ? 'bg-accent-bright' : 'bg-zinc-700'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-black transition-transform ${
                        isPublic ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </div>
                </button>

                {formError && <div className="text-xs text-rose-400 font-medium">{formError}</div>}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsCreating(false)}
                    className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-gamer font-bold text-zinc-300 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-accent-bright hover:brightness-110 text-black text-xs font-gamer font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    Publicar
                  </button>
                </div>
              </form>
            ) : selectedIssue ? (
              <FeedbackIssueThread
                issue={selectedIssue}
                user={user}
                profile={profile}
                isAdmin={isAdmin}
                appVersion={appVersion}
                onDelete={handleDelete}
              />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
                <MessageSquare className="w-10 h-10 text-zinc-700" />
                <div className="text-sm font-gamer font-bold text-zinc-300">
                  Selecione uma mensagem ou crie uma nova
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreating(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent-bright text-black text-xs font-gamer font-extrabold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Nova Mensagem
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}