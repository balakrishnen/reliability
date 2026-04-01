import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";
import {
  Bot, X, Plus, Send, Trash2, Loader2, MessageSquare,
  ChevronDown, ChevronUp, AlignLeft, Check, Pencil, ArrowLeft
} from "lucide-react";

// ─── Types ──────────────────────────────────────────────────────────────────

interface ConvMeta {
  id: number;
  title: string;
  agentType: string;
  projectId: number;
  createdAt: string;
  updatedAt: string;
}

interface Msg {
  id: number;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

const AGENT_BADGE: Record<string, { label: string; cls: string }> = {
  discovery:  { label: "Discovery",  cls: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30" },
  analysis:   { label: "Analysis",   cls: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30" },
  resolution: { label: "Resolution", cls: "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30" },
};

function getAgentBadge(token: string) {
  if (AGENT_BADGE[token]) return AGENT_BADGE[token];
  if (token.startsWith("domain:")) {
    const name = token.replace("domain:", "");
    return { label: `${name} Expert`, cls: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-500/15 dark:text-slate-300 dark:border-slate-500/30" };
  }
  return { label: token, cls: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-500/15 dark:text-slate-300 dark:border-slate-500/30" };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function parseAgentContent(raw: string): { agents: string[]; body: string; complete: boolean } {
  if (!raw.startsWith("<agents>")) return { agents: [], body: raw, complete: true };
  const closing = raw.indexOf("</agents>");
  if (closing === -1) return { agents: [], body: "", complete: false };
  const agents = raw.slice("<agents>".length, closing).split(",").map(a => a.trim()).filter(Boolean);
  const body = raw.slice(closing + "</agents>".length).trimStart();
  return { agents, body, complete: true };
}

async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(API_BASE + path);
  if (!res.ok) throw new Error(`GET ${path} → ${res.status}`);
  return res.json();
}

async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(API_BASE + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`POST ${path} → ${res.status}`);
  return res.json();
}

async function apiPatch<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(API_BASE + path, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`PATCH ${path} → ${res.status}`);
  return res.json();
}

async function apiDelete(path: string): Promise<void> {
  await fetch(API_BASE + path, { method: "DELETE" });
}

function relativeDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// ─── Agent Badges ─────────────────────────────────────────────────────────────

function AgentBadges({ agents }: { agents: string[] }) {
  if (agents.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1 mb-2">
      <span className="text-[10px] text-muted-foreground font-mono self-center">Consulted:</span>
      {agents.map(a => {
        const cfg = getAgentBadge(a);
        return (
          <span key={a} className={cn("text-[10px] font-medium px-1.5 py-0.5 rounded-full border", cfg.cls)}>
            {cfg.label}
          </span>
        );
      })}
    </div>
  );
}

// ─── Assistant Message Bubble ─────────────────────────────────────────────────

function AssistantBubble({ rawContent, streaming }: { rawContent: string; streaming?: boolean }) {
  const { agents, body, complete } = useMemo(() => parseAgentContent(rawContent), [rawContent]);

  if (!complete) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground text-xs py-1">
        <Loader2 className="w-3 h-3 animate-spin" />
        <span>Consulting specialists…</span>
      </div>
    );
  }

  return (
    <div>
      <AgentBadges agents={agents} />
      <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1.5 prose-headings:my-2 prose-li:my-0.5 prose-table:text-xs leading-relaxed text-sm">
        <ReactMarkdown>{body}</ReactMarkdown>
      </div>
      {streaming && body && (
        <span className="inline-block w-1.5 h-3.5 bg-foreground opacity-60 animate-pulse ml-0.5 align-middle" />
      )}
    </div>
  );
}

// ─── Single Exchange (collapsed or expanded) ──────────────────────────────────

function Exchange({
  userMsg,
  assistantMsg,
  expanded,
  onToggle,
  isLast,
}: {
  userMsg: Msg;
  assistantMsg: Msg | null;
  expanded: boolean;
  onToggle: () => void;
  isLast: boolean;
}) {
  const { body: assistantBody } = useMemo(
    () => (assistantMsg ? parseAgentContent(assistantMsg.content) : { agents: [], body: "", complete: true }),
    [assistantMsg]
  );

  const preview = assistantBody.replace(/[#*`>\[\]|]/g, "").trim().slice(0, 110);

  if (!expanded) {
    return (
      <div className="rounded-xl border border-border/50 bg-secondary/20 overflow-hidden">
        <button
          onClick={onToggle}
          className="w-full text-left px-3 py-2.5 hover:bg-secondary/40 transition-colors group flex items-start justify-between gap-2"
        >
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground font-mono mb-0.5">{relativeDate(userMsg.createdAt)}</p>
            <p className="text-sm font-medium text-foreground leading-snug line-clamp-1">{userMsg.content}</p>
            {preview && (
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{preview}…</p>
            )}
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-1 group-hover:text-foreground transition-colors" />
        </button>
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", !isLast && "rounded-xl border border-border/50 bg-secondary/20 p-3")}>
      {!isLast && (
        <button
          onClick={onToggle}
          className="w-full flex items-center justify-between text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <span className="font-mono">{relativeDate(userMsg.createdAt)}</span>
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
      )}
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary text-primary-foreground px-3.5 py-2.5 text-sm leading-relaxed">
          {userMsg.content}
        </div>
      </div>
      {assistantMsg && (
        <div className="flex gap-2 items-start">
          <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center shrink-0 mt-0.5">
            <Bot className="w-3.5 h-3.5 text-white" />
          </div>
          <div className="flex-1 min-w-0 text-sm">
            <AssistantBubble rawContent={assistantMsg.content} />
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Streaming Exchange ───────────────────────────────────────────────────────

function StreamingExchange({ userMsg, streamContent, statusText }: {
  userMsg: string;
  streamContent: string;
  statusText: string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary text-primary-foreground px-3.5 py-2.5 text-sm leading-relaxed">
          {userMsg}
        </div>
      </div>
      <div className="flex gap-2 items-start">
        <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center shrink-0 mt-0.5">
          <Bot className="w-3.5 h-3.5 text-white" />
        </div>
        <div className="flex-1 min-w-0 text-sm">
          {streamContent ? (
            <AssistantBubble rawContent={streamContent} streaming />
          ) : (
            <div className="flex items-center gap-2 text-muted-foreground text-xs py-1">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>{statusText || "Analyzing…"}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Conversation List Overlay ────────────────────────────────────────────────

function ConversationListOverlay({
  projectId,
  currentId,
  onSelect,
  onNew,
  onClose,
}: {
  projectId: number;
  currentId: number | null;
  onSelect: (conv: ConvMeta) => void;
  onNew: () => void;
  onClose: () => void;
}) {
  const [convos, setConvos] = useState<ConvMeta[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet<ConvMeta[]>(`/anthropic/conversations?projectId=${projectId}`)
      .then(setConvos)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [projectId]);

  const deleteConv = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    await apiDelete(`/anthropic/conversations/${id}`);
    setConvos(prev => prev.filter(c => c.id !== id));
  };

  return (
    <div className="absolute inset-0 z-10 bg-background flex flex-col">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
        <button onClick={onClose} aria-label="Back to chat" className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <span className="font-semibold text-sm flex-1">Conversations</span>
        <button
          onClick={() => { onNew(); onClose(); }}
          className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> New
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        ) : convos.length === 0 ? (
          <div className="text-center py-8 space-y-2">
            <MessageSquare className="w-8 h-8 text-muted-foreground/40 mx-auto" />
            <p className="text-xs text-muted-foreground">No conversations yet.</p>
          </div>
        ) : (
          convos.map(c => (
            <button
              key={c.id}
              onClick={() => { onSelect(c); onClose(); }}
              className={cn(
                "w-full text-left rounded-xl px-3 py-2.5 transition-colors group flex items-start justify-between gap-2",
                c.id === currentId
                  ? "bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30"
                  : "hover:bg-secondary/50 border border-transparent"
              )}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                  {c.id === currentId && <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />}
                  <p className="text-sm font-medium line-clamp-1 leading-snug">{c.title}</p>
                </div>
                <p className="text-[10px] text-muted-foreground font-mono">{relativeDate(c.updatedAt)}</p>
              </div>
              <button
                onClick={e => deleteConv(c.id, e)}
                className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive shrink-0 mt-0.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

// ─── Chat View ────────────────────────────────────────────────────────────────

function ChatView({
  projectId,
  convId,
  convTitle,
  onTitleUpdate,
  onConvListOpen,
  onNewConversation,
  onConvCreated,
}: {
  projectId: number;
  convId: number | null;
  convTitle: string;
  onTitleUpdate: (title: string) => void;
  onConvListOpen: () => void;
  onNewConversation: () => void;
  onConvCreated: (conv: ConvMeta) => void;
}) {
  const [history, setHistory] = useState<Msg[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [streamContent, setStreamContent] = useState("");
  const [statusText, setStatusText] = useState("");
  const [pendingUserMsg, setPendingUserMsg] = useState("");
  const [expandedSet, setExpandedSet] = useState<Set<number>>(new Set());
  const [input, setInput] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const isNearBottomRef = useRef(true);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const loadHistory = useCallback(async (id: number) => {
    setLoadingHistory(true);
    try {
      const data = await apiGet<{ messages: Msg[] }>(`/anthropic/conversations/${id}`);
      setHistory(data.messages);
    } catch (err) {
      console.error("Failed to load history:", err);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    if (convId) {
      loadHistory(convId);
    } else {
      setHistory([]);
    }
    setExpandedSet(new Set());
  }, [convId, loadHistory]);

  const scrollToBottom = useCallback((instant = false) => {
    bottomRef.current?.scrollIntoView({ behavior: instant ? "instant" : "smooth" });
    isNearBottomRef.current = true;
    setShowScrollBtn(false);
  }, []);

  const handleScroll = useCallback(() => {
    const el = scrollAreaRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    isNearBottomRef.current = nearBottom;
    setShowScrollBtn(!nearBottom && streaming);
  }, [streaming]);

  useEffect(() => {
    const el = scrollAreaRef.current;
    if (!el) return;
    el.addEventListener("scroll", handleScroll, { passive: true });
    return () => el.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  useEffect(() => {
    if (!streaming) {
      setShowScrollBtn(false);
      return;
    }
    setShowScrollBtn(!isNearBottomRef.current);
  }, [streaming]);

  useEffect(() => {
    if (isNearBottomRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [streamContent]);

  useEffect(() => {
    scrollToBottom(true);
  }, [history.length, scrollToBottom]);

  useEffect(() => {
    if (editingTitle && titleInputRef.current) {
      titleInputRef.current.focus();
      titleInputRef.current.select();
    }
  }, [editingTitle]);

  const exchanges = useMemo(() => {
    const pairs: { user: Msg; assistant: Msg | null }[] = [];
    const users = history.filter(m => m.role === "user");
    const assistants = history.filter(m => m.role === "assistant");
    users.forEach((u, i) => pairs.push({ user: u, assistant: assistants[i] ?? null }));
    return pairs;
  }, [history]);

  const toggleExpand = (userId: number) => {
    setExpandedSet(prev => {
      const next = new Set(prev);
      next.has(userId) ? next.delete(userId) : next.add(userId);
      return next;
    });
  };

  const saveTitleEdit = async () => {
    if (!titleDraft.trim() || !convId) { setEditingTitle(false); return; }
    onTitleUpdate(titleDraft.trim());
    setEditingTitle(false);
    try { await apiPatch(`/anthropic/conversations/${convId}`, { title: titleDraft.trim() }); }
    catch (err) { console.error("Failed to save title:", err); }
  };

  const sendMessage = async () => {
    const msgContent = input.trim();
    if (!msgContent || streaming) return;
    setInput("");
    setStreaming(true);
    setStreamContent("");
    setStatusText("Analyzing your question…");
    setPendingUserMsg(msgContent);
    isNearBottomRef.current = true;
    setTimeout(() => scrollToBottom(true), 0);

    let activeConvId = convId;

    try {
      if (!activeConvId) {
        const title = msgContent.slice(0, 60) + (msgContent.length > 60 ? "…" : "");
        const conv = await apiPost<ConvMeta>("/anthropic/conversations", {
          title,
          projectId,
          agentType: "orchestrator",
        });
        activeConvId = conv.id;
        onConvCreated(conv);
      }

      const response = await fetch(`${API_BASE}/anthropic/conversations/${activeConvId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: msgContent }),
      });

      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";
      let finalResponse = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        for (const line of chunk.split("\n")) {
          if (!line.startsWith("data: ")) continue;
          try {
            const ev = JSON.parse(line.slice(6));
            if (ev.type === "status") {
              setStatusText(ev.text);
            } else if (ev.type === "content") {
              accumulated += ev.text;
              finalResponse += ev.text;
              setStreamContent(accumulated);
            } else if (ev.type === "title_update") {
              onTitleUpdate(ev.title);
            } else if (ev.type === "done") {
              const userMsg: Msg = {
                id: Date.now(),
                role: "user",
                content: msgContent,
                createdAt: new Date().toISOString(),
              };
              const assistantMsg: Msg = {
                id: Date.now() + 1,
                role: "assistant",
                content: finalResponse,
                createdAt: new Date().toISOString(),
              };
              setHistory(prev => [...prev, userMsg, assistantMsg]);
              setStreamContent("");
              setPendingUserMsg("");
            }
          } catch { /* skip malformed */ }
        }
      }
    } catch (err) {
      console.error("Stream error:", err);
      setStreamContent("");
      setPendingUserMsg("");
    } finally {
      setStreaming(false);
      setStatusText("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const earlierExchanges = exchanges.slice(0, -1);
  const lastExchange = exchanges[exchanges.length - 1] ?? null;
  const hasEarlier = earlierExchanges.length > 0;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-border shrink-0">
        <button onClick={onConvListOpen} aria-label="Open conversations" className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-lg hover:bg-secondary/50">
          <AlignLeft className="w-4 h-4" />
        </button>
        <div className="flex-1 min-w-0 flex items-center gap-1.5">
          {editingTitle ? (
            <input
              ref={titleInputRef}
              value={titleDraft}
              onChange={e => setTitleDraft(e.target.value)}
              onBlur={saveTitleEdit}
              onKeyDown={e => { if (e.key === "Enter") saveTitleEdit(); if (e.key === "Escape") setEditingTitle(false); }}
              className="flex-1 text-sm font-semibold bg-transparent border-b border-blue-400 outline-none min-w-0 py-0.5"
            />
          ) : (
            <button
              onClick={() => { setTitleDraft(convTitle); setEditingTitle(true); }}
              className="flex-1 text-left text-sm font-semibold truncate hover:text-muted-foreground transition-colors"
              title={convTitle}
            >
              {convTitle}
            </button>
          )}
          {editingTitle && (
            <button onClick={saveTitleEdit} className="text-emerald-500 shrink-0">
              <Check className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <button
          onClick={onNewConversation}
          aria-label="New conversation"
          className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-lg hover:bg-secondary/50"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 relative min-h-0">
      {showScrollBtn && (
        <button
          onClick={() => scrollToBottom()}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-600 text-white text-xs font-medium shadow-lg hover:bg-blue-700 transition-colors"
        >
          <ChevronDown className="w-3.5 h-3.5" />
          New content below
        </button>
      )}
      <div ref={scrollAreaRef} className="h-full overflow-y-auto p-3 space-y-3">
        {loadingHistory && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        )}

        {!loadingHistory && exchanges.length === 0 && !streaming && (
          <div className="flex flex-col items-center justify-center h-full min-h-[200px] space-y-3 text-center px-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="font-semibold text-sm">Ask ReliAgent anything</p>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                I'll consult the right specialists — Discovery, Analysis, Resolution, and project domain experts — based on your question.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-1.5 mt-1">
              {["What are my top risks?", "Interpret the Weibull β", "Draft corrective action for motor bearing"].map(q => (
                <button
                  key={q}
                  onClick={() => { setInput(q); textareaRef.current?.focus(); }}
                  className="text-[11px] px-2.5 py-1 rounded-full border border-border/60 bg-secondary/30 hover:bg-secondary/60 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {!loadingHistory && hasEarlier && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="h-px flex-1 bg-border/50" />
              <span className="text-[10px] text-muted-foreground font-mono px-2">
                {earlierExchanges.length} earlier {earlierExchanges.length === 1 ? "exchange" : "exchanges"}
              </span>
              <div className="h-px flex-1 bg-border/50" />
            </div>
            <div className="space-y-1.5">
              {earlierExchanges.map(ex => (
                <Exchange
                  key={ex.user.id}
                  userMsg={ex.user}
                  assistantMsg={ex.assistant}
                  expanded={expandedSet.has(ex.user.id)}
                  onToggle={() => toggleExpand(ex.user.id)}
                  isLast={false}
                />
              ))}
            </div>
            {lastExchange && <div className="h-px bg-border/50 my-3" />}
          </div>
        )}

        {!loadingHistory && lastExchange && !streaming && (
          <Exchange
            key={lastExchange.user.id}
            userMsg={lastExchange.user}
            assistantMsg={lastExchange.assistant}
            expanded={true}
            onToggle={() => {}}
            isLast={true}
          />
        )}

        {streaming && (
          <StreamingExchange
            userMsg={pendingUserMsg}
            streamContent={streamContent}
            statusText={statusText}
          />
        )}

        <div ref={bottomRef} />
      </div>
      </div>

      <div className="p-3 border-t border-border shrink-0">
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={streaming}
            placeholder={streaming ? "ReliAgent is thinking…" : "Ask about this project…  (Enter to send)"}
            rows={2}
            className="flex-1 resize-none rounded-xl border border-border/70 bg-background px-3 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-40 leading-relaxed"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || streaming}
            aria-label="Send message"
            className="shrink-0 w-9 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors"
          >
            {streaming
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <Send className="w-4 h-4" />
            }
          </button>
        </div>
        <p className="text-[10px] text-muted-foreground mt-2 text-center">
          ReliAgent reasons over your live FMEA · FRACAS · Life Data · RBD
        </p>
      </div>
    </div>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

interface ReliAgentPanelProps {
  projectId: number;
  isOpen: boolean;
  onClose: () => void;
}

export function ReliAgentPanel({ projectId, isOpen, onClose }: ReliAgentPanelProps) {
  const [currentConvId, setCurrentConvId] = useState<number | null>(null);
  const [currentConvTitle, setCurrentConvTitle] = useState("ReliAgent");
  const [showConvList, setShowConvList] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const handleConvCreated = useCallback((conv: ConvMeta) => {
    setCurrentConvId(conv.id);
    setCurrentConvTitle(conv.title);
  }, []);

  const handleSelectConv = useCallback((conv: ConvMeta) => {
    setCurrentConvId(conv.id);
    setCurrentConvTitle(conv.title);
  }, []);

  const handleNewConversation = useCallback(() => {
    setCurrentConvId(null);
    setCurrentConvTitle("New conversation");
    setShowConvList(false);
  }, []);

  const handleTitleUpdate = useCallback((title: string) => {
    setCurrentConvTitle(title);
  }, []);

  useEffect(() => {
    if (isOpen && !initialized) {
      setInitialized(true);
      apiGet<ConvMeta[]>(`/anthropic/conversations?projectId=${projectId}`)
        .then(convs => {
          if (convs.length > 0) {
            setCurrentConvId(convs[0].id);
            setCurrentConvTitle(convs[0].title);
          } else {
            setCurrentConvTitle("New conversation");
          }
        })
        .catch(console.error);
    }
  }, [isOpen, initialized, projectId]);

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px] transition-opacity duration-300",
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={onClose}
      />

      <div
        className={cn(
          "fixed right-0 top-0 h-full w-full sm:w-[420px] z-50 bg-background border-l border-border shadow-2xl flex flex-col transition-transform duration-300 ease-out",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border shrink-0">
          <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-sm">ReliAgent</span>
          <div className="flex-1" />
          <button
            onClick={onClose}
            aria-label="Close ReliAgent"
            className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-lg hover:bg-secondary/50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative flex-1 min-h-0">
          <ChatView
            projectId={projectId}
            convId={currentConvId}
            convTitle={currentConvTitle}
            onTitleUpdate={handleTitleUpdate}
            onConvListOpen={() => setShowConvList(true)}
            onNewConversation={handleNewConversation}
            onConvCreated={handleConvCreated}
          />

          <div
            className={cn(
              "absolute inset-0 transition-transform duration-300 ease-out",
              showConvList ? "translate-x-0" : "translate-x-full"
            )}
          >
            {showConvList && (
              <ConversationListOverlay
                projectId={projectId}
                currentId={currentConvId}
                onSelect={handleSelectConv}
                onNew={handleNewConversation}
                onClose={() => setShowConvList(false)}
              />
            )}
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Floating Trigger Button ──────────────────────────────────────────────────

export function ReliAgentButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-6 right-6 z-30 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full px-4 py-3 shadow-xl transition-all duration-200 hover:shadow-2xl hover:scale-105 active:scale-95"
    >
      <Bot className="w-5 h-5" />
      <span className="font-semibold text-sm">ReliAgent</span>
    </button>
  );
}
