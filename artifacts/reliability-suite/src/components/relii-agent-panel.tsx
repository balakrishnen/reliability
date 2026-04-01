import { useState, useRef, useEffect, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Eye, Brain, CheckCircle2, X, Plus, Send, Trash2, Bot,
  ChevronLeft, Loader2, AlertTriangle, MessageSquare, Sparkles
} from "lucide-react";

type AgentType = "discovery" | "analysis" | "resolution";

interface Conversation {
  id: number;
  title: string;
  agentType: AgentType;
  projectId: number;
  createdAt: string;
  updatedAt: string;
}

interface Message {
  id: number;
  conversationId: number;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

interface ConversationWithMessages extends Conversation {
  messages: Message[];
}

const AGENT_CONFIG: Record<AgentType, {
  label: string;
  tagline: string;
  icon: React.ReactNode;
  color: string;
  headerBg: string;
  borderColor: string;
  badgeClass: string;
}> = {
  discovery: {
    label: "Identifying Failure Modes",
    tagline: "Discovery Agent",
    icon: <Eye className="w-5 h-5" />,
    color: "text-amber-700 dark:text-amber-300",
    headerBg: "bg-amber-500",
    borderColor: "border-amber-300 dark:border-amber-500/40",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30",
  },
  analysis: {
    label: "Understanding Failure Modes",
    tagline: "Analysis Agent",
    icon: <Brain className="w-5 h-5" />,
    color: "text-blue-700 dark:text-blue-300",
    headerBg: "bg-blue-600",
    borderColor: "border-blue-300 dark:border-blue-500/40",
    badgeClass: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500/30",
  },
  resolution: {
    label: "Removing Failure Modes",
    tagline: "Resolution Agent",
    icon: <CheckCircle2 className="w-5 h-5" />,
    color: "text-emerald-700 dark:text-emerald-300",
    headerBg: "bg-emerald-600",
    borderColor: "border-emerald-300 dark:border-emerald-500/40",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30",
  },
};

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(API_BASE + path);
  if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`);
  return res.json();
}

async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(API_BASE + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`POST ${path} failed: ${res.status}`);
  return res.json();
}

async function apiDelete(path: string): Promise<void> {
  await fetch(API_BASE + path, { method: "DELETE" });
}

function AgentSelector({ onSelect }: { onSelect: (type: AgentType) => void }) {
  return (
    <div className="p-4 space-y-3">
      <div className="text-center pb-2">
        <div className="inline-flex items-center gap-2 mb-1">
          <Sparkles className="w-4 h-4 text-blue-500" />
          <span className="font-bold text-sm">Choose Your Mission Agent</span>
        </div>
        <p className="text-xs text-muted-foreground">Each agent has a distinct cognitive goal across the product lifecycle.</p>
      </div>

      {(["discovery", "analysis", "resolution"] as AgentType[]).map((type, i) => {
        const cfg = AGENT_CONFIG[type];
        const numbers = ["01", "02", "03"];
        return (
          <button
            key={type}
            onClick={() => onSelect(type)}
            className={cn(
              "w-full rounded-xl border-2 overflow-hidden text-left hover:shadow-md transition-all group",
              cfg.borderColor
            )}
          >
            <div className={cn("px-4 py-3 text-white flex items-center justify-between", cfg.headerBg)}>
              <div className="flex items-center gap-3">
                <span className="text-2xl font-black opacity-30 font-mono">{numbers[i]}</span>
                <div>
                  <p className="font-bold text-sm leading-tight">{cfg.label}</p>
                  <p className="text-xs opacity-70 font-mono">{cfg.tagline}</p>
                </div>
              </div>
              <div className="opacity-60 group-hover:opacity-100 transition-opacity">{cfg.icon}</div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function ConversationList({
  projectId,
  agentType,
  onSelect,
  onNew,
  onBack,
}: {
  projectId: number;
  agentType: AgentType;
  onSelect: (conv: Conversation) => void;
  onNew: () => void;
  onBack: () => void;
}) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const cfg = AGENT_CONFIG[agentType];

  useEffect(() => {
    apiGet<Conversation[]>(`/anthropic/conversations?projectId=${projectId}`)
      .then(all => setConversations(all.filter(c => c.agentType === agentType)))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [projectId, agentType]);

  const deleteConv = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    await apiDelete(`/anthropic/conversations/${id}`);
    setConversations(prev => prev.filter(c => c.id !== id));
  };

  return (
    <div className="flex flex-col h-full">
      <div className={cn("px-4 py-3 text-white flex items-center gap-3", cfg.headerBg)}>
        <button onClick={onBack} aria-label="Back to agent selection" className="hover:opacity-70 transition-opacity">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-2 flex-1">
          {cfg.icon}
          <div>
            <p className="font-bold text-xs">{cfg.tagline}</p>
            <p className="text-[10px] opacity-70">{cfg.label}</p>
          </div>
        </div>
        <button
          onClick={onNew}
          className="flex items-center gap-1 bg-white/20 hover:bg-white/30 rounded-lg px-2 py-1 text-xs font-medium transition-colors"
        >
          <Plus className="w-3 h-3" /> New
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        ) : conversations.length === 0 ? (
          <div className="text-center py-8 space-y-2">
            <MessageSquare className="w-8 h-8 text-muted-foreground/40 mx-auto" />
            <p className="text-xs text-muted-foreground">No conversations yet.</p>
            <Button size="sm" onClick={onNew} className="text-xs">
              <Plus className="w-3 h-3 mr-1" /> Start first conversation
            </Button>
          </div>
        ) : (
          conversations.map(conv => (
            <button
              key={conv.id}
              onClick={() => onSelect(conv)}
              className="w-full text-left rounded-lg border border-border/60 bg-card hover:bg-secondary/50 transition-colors p-3 group"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium leading-snug line-clamp-2 flex-1">{conv.title}</p>
                <button
                  onClick={e => deleteConv(conv.id, e)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
              <p className="text-[10px] text-muted-foreground mt-1 font-mono">
                {new Date(conv.updatedAt).toLocaleDateString()}
              </p>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

function ChatView({
  conversationId,
  agentType,
  onBack,
}: {
  conversationId: number;
  agentType: AgentType;
  onBack: () => void;
}) {
  const [conversation, setConversation] = useState<ConversationWithMessages | null>(null);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const cfg = AGENT_CONFIG[agentType];

  const loadConversation = useCallback(async () => {
    try {
      const conv = await apiGet<ConversationWithMessages>(`/anthropic/conversations/${conversationId}`);
      setConversation(conv);
    } catch (err) {
      console.error("Failed to load conversation:", err);
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    loadConversation();
  }, [loadConversation]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation?.messages, streamingText]);

  const sendMessage = async () => {
    const content = input.trim();
    if (!content || streaming) return;

    setInput("");
    setStreaming(true);
    setStreamingText("");

    setConversation(prev => prev ? {
      ...prev,
      messages: [...prev.messages, { id: Date.now(), conversationId, role: "user", content, createdAt: new Date().toISOString() }],
    } : prev);

    try {
      const response = await fetch(`${API_BASE}/anthropic/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.content) {
              fullText += data.content;
              setStreamingText(fullText);
            }
            if (data.done) {
              setConversation(prev => prev ? {
                ...prev,
                messages: [...prev.messages, { id: Date.now() + 1, conversationId, role: "assistant", content: fullText, createdAt: new Date().toISOString() }],
              } : prev);
              setStreamingText("");
            }
          } catch { /* skip malformed chunks */ }
        }
      }
    } catch (err) {
      console.error("Stream error:", err);
      setStreamingText("");
    } finally {
      setStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className={cn("px-4 py-3 text-white flex items-center gap-3 shrink-0", cfg.headerBg)}>
        <button onClick={onBack} aria-label="Back to conversation list" className="hover:opacity-70 transition-opacity">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {cfg.icon}
          <div className="min-w-0">
            <p className="font-bold text-xs truncate">{conversation?.title}</p>
            <p className="text-[10px] opacity-70">{cfg.tagline}</p>
          </div>
        </div>
        {streaming && (
          <div className="flex items-center gap-1 text-[10px] opacity-80">
            <Loader2 className="w-3 h-3 animate-spin" /> Thinking…
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0">
        {conversation?.messages.length === 0 && !streamingText && (
          <div className="text-center py-6 space-y-2">
            <div className={cn("w-10 h-10 rounded-full flex items-center justify-center mx-auto text-white", cfg.headerBg)}>
              {cfg.icon}
            </div>
            <p className="text-xs font-medium">{cfg.tagline} ready</p>
            <p className="text-[11px] text-muted-foreground px-4 leading-relaxed">
              Ask me about the project data — I have full access to your FMEA, FRACAS reports, life data, and RBD models.
            </p>
          </div>
        )}

        {conversation?.messages.map(msg => (
          <MessageBubble key={msg.id} role={msg.role} content={msg.content} agentType={agentType} />
        ))}

        {streamingText && (
          <MessageBubble role="assistant" content={streamingText} agentType={agentType} streaming />
        )}

        <div ref={bottomRef} />
      </div>

      <div className="p-3 border-t border-border shrink-0">
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={streaming}
            placeholder="Ask the agent…  (Enter to send, Shift+Enter for newline)"
            rows={2}
            className="flex-1 resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50 leading-relaxed"
          />
          <Button
            size="icon"
            onClick={sendMessage}
            disabled={!input.trim() || streaming}
            className={cn("shrink-0 text-white", cfg.headerBg, "hover:opacity-90")}
          >
            {streaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </Button>
        </div>
        <p className="text-[10px] text-muted-foreground mt-1.5 text-center">
          ReliAgent reasons over your live project data — FMEA, FRACAS, Life Data, RBD
        </p>
      </div>
    </div>
  );
}

function MessageBubble({ role, content, agentType, streaming }: {
  role: "user" | "assistant";
  content: string;
  agentType: AgentType;
  streaming?: boolean;
}) {
  const cfg = AGENT_CONFIG[agentType];

  if (role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-xl rounded-br-sm bg-primary text-primary-foreground px-3 py-2.5 text-sm leading-relaxed">
          {content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-2 items-start">
      <div className={cn("w-7 h-7 rounded-full flex items-center justify-center text-white shrink-0 mt-0.5", cfg.headerBg)}>
        <div className="w-3.5 h-3.5">{cfg.icon}</div>
      </div>
      <div className={cn(
        "flex-1 min-w-0 rounded-xl rounded-tl-sm border-2 px-3 py-2.5 text-sm",
        cfg.borderColor,
        "bg-card"
      )}>
        <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-headings:my-2 prose-li:my-0.5 prose-table:text-xs">
          <ReactMarkdown>{content}</ReactMarkdown>
        </div>
        {streaming && (
          <span className="inline-block w-1.5 h-3.5 bg-current opacity-70 animate-pulse ml-0.5 align-middle" />
        )}
      </div>
    </div>
  );
}

type PanelView = "agent-select" | "conv-list" | "chat";

interface ReliAgentPanelProps {
  projectId: number;
  isOpen: boolean;
  onClose: () => void;
}

export function ReliAgentPanel({ projectId, isOpen, onClose }: ReliAgentPanelProps) {
  const [view, setView] = useState<PanelView>("agent-select");
  const [selectedAgent, setSelectedAgent] = useState<AgentType>("discovery");
  const [selectedConvId, setSelectedConvId] = useState<number | null>(null);

  const selectAgent = (type: AgentType) => {
    setSelectedAgent(type);
    setView("conv-list");
  };

  const selectConv = (conv: Conversation) => {
    setSelectedConvId(conv.id);
    setView("chat");
  };

  const startNewConversation = async () => {
    try {
      const conv = await apiPost<Conversation>("/anthropic/conversations", {
        title: `${AGENT_CONFIG[selectedAgent].tagline} — ${new Date().toLocaleDateString()}`,
        agentType: selectedAgent,
        projectId,
      });
      setSelectedConvId(conv.id);
      setView("chat");
    } catch (err) {
      console.error("Failed to create conversation:", err);
    }
  };

  const backToList = () => {
    setSelectedConvId(null);
    setView("conv-list");
  };

  const backToAgentSelect = () => {
    setSelectedConvId(null);
    setView("agent-select");
  };

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/40 transition-opacity duration-300",
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={onClose}
      />

      <div
        className={cn(
          "fixed right-0 top-0 h-full w-full sm:w-[420px] z-50 bg-background border-l border-border shadow-2xl flex flex-col transition-transform duration-300 ease-in-out",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="font-bold text-sm">ReliAgent</p>
              <p className="text-[10px] text-muted-foreground font-mono">AI Reliability Engineering Agent</p>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-hidden">
          {view === "agent-select" && (
            <div className="h-full overflow-y-auto">
              <AgentSelector onSelect={selectAgent} />
            </div>
          )}
          {view === "conv-list" && (
            <ConversationList
              projectId={projectId}
              agentType={selectedAgent}
              onSelect={selectConv}
              onNew={startNewConversation}
              onBack={backToAgentSelect}
            />
          )}
          {view === "chat" && selectedConvId && (
            <ChatView
              conversationId={selectedConvId}
              agentType={selectedAgent}
              onBack={backToList}
            />
          )}
        </div>
      </div>
    </>
  );
}

export function ReliAgentButton({ onClick, hasConversations }: {
  onClick: () => void;
  hasConversations?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-6 right-6 z-30 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full px-4 py-3 shadow-xl transition-all hover:shadow-2xl hover:scale-105 active:scale-95"
    >
      <Bot className="w-5 h-5" />
      <span className="font-semibold text-sm">ReliAgent</span>
      {hasConversations && (
        <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
      )}
    </button>
  );
}
