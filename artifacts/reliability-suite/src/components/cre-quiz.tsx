import { useState, useMemo, useCallback } from "react";
import {
  CRE_QUESTIONS, BOK_PARTS, CRE_QUESTION_TOPICS,
  type CREQuestion, type BokPart,
} from "@/data/cre-questions";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { Link } from "wouter";
import {
  CheckCircle2, XCircle, Shuffle, RotateCcw, ExternalLink,
  BookOpen, Target, ImageIcon, ChevronDown, ChevronUp,
  ArrowLeft, Play, Trophy, Layers, Wrench,
} from "lucide-react";

// ── Types ─────────────────────────────────────────────────────────────────────

type Answer = "A" | "B" | "C" | "D";
type AnswerMap = Record<string, Answer>;

type QuizContext =
  | { mode: "all" }
  | { mode: "part"; bokPart: BokPart }
  | { mode: "topic"; bokPart: BokPart; topic: string };

// ── Helpers ───────────────────────────────────────────────────────────────────

function shuffleArr<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function getQuestions(ctx: QuizContext): CREQuestion[] {
  switch (ctx.mode) {
    case "all": return CRE_QUESTIONS;
    case "part": return CRE_QUESTIONS.filter(q => q.bokPart === ctx.bokPart);
    case "topic": return CRE_QUESTIONS.filter(q => q.bokPart === ctx.bokPart && q.topic === ctx.topic);
  }
}

function contextLabel(ctx: QuizContext): string {
  switch (ctx.mode) {
    case "all": return "All Practice Questions";
    case "part": {
      const p = BOK_PARTS.find(p => p.key === ctx.bokPart);
      return `Part ${ctx.bokPart} — ${p?.label ?? ""}`;
    }
    case "topic": return ctx.topic;
  }
}

// ── BoK color system ──────────────────────────────────────────────────────────

const BOK_COLORS: Record<BokPart, {
  badge: string; sectionHeader: string; cardBorder: string; cardBg: string;
  cardHover: string; stepNum: string; icon: string; partBg: string;
}> = {
  I: {
    badge:         "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
    sectionHeader: "bg-blue-600",
    cardBorder:    "border-blue-200 dark:border-blue-800",
    cardBg:        "bg-blue-50/60 dark:bg-blue-950/20",
    cardHover:     "hover:bg-blue-100 dark:hover:bg-blue-900/30 hover:border-blue-400",
    stepNum:       "bg-blue-600 text-white",
    icon:          "text-blue-600 dark:text-blue-400",
    partBg:        "bg-blue-50 dark:bg-blue-950/10",
  },
  II: {
    badge:         "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    sectionHeader: "bg-amber-500",
    cardBorder:    "border-amber-200 dark:border-amber-800",
    cardBg:        "bg-amber-50/60 dark:bg-amber-950/20",
    cardHover:     "hover:bg-amber-100 dark:hover:bg-amber-900/30 hover:border-amber-400",
    stepNum:       "bg-amber-500 text-white",
    icon:          "text-amber-600 dark:text-amber-400",
    partBg:        "bg-amber-50 dark:bg-amber-950/10",
  },
  III: {
    badge:         "bg-slate-100 text-slate-700 dark:bg-slate-800/60 dark:text-slate-300",
    sectionHeader: "bg-slate-600",
    cardBorder:    "border-slate-200 dark:border-slate-700",
    cardBg:        "bg-slate-50/60 dark:bg-slate-800/20",
    cardHover:     "hover:bg-slate-100 dark:hover:bg-slate-800/30 hover:border-slate-400",
    stepNum:       "bg-slate-600 text-white",
    icon:          "text-slate-600 dark:text-slate-400",
    partBg:        "bg-slate-50 dark:bg-slate-800/10",
  },
  IV: {
    badge:         "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
    sectionHeader: "bg-sky-600",
    cardBorder:    "border-sky-200 dark:border-sky-800",
    cardBg:        "bg-sky-50/60 dark:bg-sky-950/20",
    cardHover:     "hover:bg-sky-100 dark:hover:bg-sky-900/30 hover:border-sky-400",
    stepNum:       "bg-sky-600 text-white",
    icon:          "text-sky-600 dark:text-sky-400",
    partBg:        "bg-sky-50 dark:bg-sky-950/10",
  },
  V: {
    badge:         "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    sectionHeader: "bg-emerald-600",
    cardBorder:    "border-emerald-200 dark:border-emerald-800",
    cardBg:        "bg-emerald-50/60 dark:bg-emerald-950/20",
    cardHover:     "hover:bg-emerald-100 dark:hover:bg-emerald-900/30 hover:border-emerald-400",
    stepNum:       "bg-emerald-600 text-white",
    icon:          "text-emerald-600 dark:text-emerald-400",
    partBg:        "bg-emerald-50 dark:bg-emerald-950/10",
  },
};

const BOK_DESCRIPTIONS: Record<BokPart, string> = {
  I:  "Reliability leadership, programs, and basic concepts",
  II: "FTA, FMEA, hazard analysis, and risk mitigation",
  III:"Probability distributions, statistical inference, SPC",
  IV: "ALT, Weibull analysis, system models, life testing",
  V:  "DfR, maintainability, and life-cycle optimisation",
};

// ── Topic Selection Screen ────────────────────────────────────────────────────

function TopicSelectionView({
  onSelect,
}: {
  onSelect: (ctx: QuizContext) => void;
}) {
  const topicsPerPart = useMemo(() => {
    const map: Partial<Record<BokPart, { topic: string; count: number }[]>> = {};
    for (const q of CRE_QUESTIONS) {
      if (!map[q.bokPart]) map[q.bokPart] = [];
      const existing = map[q.bokPart]!.find(t => t.topic === q.topic);
      if (existing) existing.count++;
      else map[q.bokPart]!.push({ topic: q.topic, count: 1 });
    }
    return map;
  }, []);

  const activeParts = BOK_PARTS.filter(p => p.count > 0);

  return (
    <div className="space-y-6">
      {/* Header stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold">{CRE_QUESTIONS.length}</p>
          <p className="text-xs text-muted-foreground mt-0.5">Questions</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold">{activeParts.length}</p>
          <p className="text-xs text-muted-foreground mt-0.5">BoK Parts</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold">{CRE_QUESTION_TOPICS.length}</p>
          <p className="text-xs text-muted-foreground mt-0.5">Topics</p>
        </div>
      </div>

      {/* Practice all button */}
      <button
        onClick={() => onSelect({ mode: "all" })}
        className="w-full flex items-center justify-between rounded-xl border-2 border-primary/30 bg-primary/5 hover:bg-primary/10 hover:border-primary/50 transition-all px-5 py-4 text-left group"
      >
        <div>
          <p className="font-semibold text-foreground">Practice All Questions</p>
          <p className="text-xs text-muted-foreground mt-0.5">All {CRE_QUESTIONS.length} questions across all parts — randomise for a full exam simulation</p>
        </div>
        <div className="flex items-center gap-2 text-primary group-hover:scale-105 transition-transform">
          <Play className="w-4 h-4 fill-primary" />
          <span className="text-sm font-semibold">Start</span>
        </div>
      </button>

      {/* BoK part sections */}
      {activeParts.map(part => {
        const c = BOK_COLORS[part.key];
        const topics = topicsPerPart[part.key] ?? [];

        return (
          <div key={part.key} className="rounded-xl border border-border overflow-hidden">
            {/* Part header */}
            <div className={cn("px-5 py-3.5 flex items-center justify-between", c.sectionHeader)}>
              <div>
                <p className="text-xs font-mono text-white/70 uppercase tracking-widest">CRE Part {part.key}</p>
                <p className="text-base font-bold text-white">{part.label}</p>
                <p className="text-xs text-white/70 mt-0.5">{BOK_DESCRIPTIONS[part.key]}</p>
              </div>
              <button
                onClick={() => onSelect({ mode: "part", bokPart: part.key })}
                className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
              >
                <Play className="w-3 h-3 fill-white" />
                All {part.count}
              </button>
            </div>

            {/* Topic cards */}
            <div className={cn("p-4 grid gap-2.5", "grid-cols-2 sm:grid-cols-3")}>
              {topics.map(({ topic, count }) => (
                <button
                  key={topic}
                  onClick={() => onSelect({ mode: "topic", bokPart: part.key, topic })}
                  className={cn(
                    "text-left rounded-lg border px-3.5 py-3 transition-all group",
                    c.cardBorder, c.cardBg, c.cardHover
                  )}
                >
                  <p className="text-sm font-medium text-foreground leading-tight group-hover:text-foreground transition-colors">
                    {topic}
                  </p>
                  <p className={cn("text-xs mt-1.5 font-semibold", c.icon)}>
                    {count} question{count !== 1 ? "s" : ""}
                  </p>
                </button>
              ))}
            </div>
          </div>
        );
      })}

      {/* Coming soon parts */}
      <div className="rounded-xl border border-dashed border-border px-5 py-4">
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-2">Coming Soon</p>
        <div className="flex gap-2 flex-wrap">
          {BOK_PARTS.filter(p => p.count === 0).map(p => (
            <span key={p.key} className="text-xs px-2.5 py-1 rounded-full bg-muted text-muted-foreground">
              Part {p.key} — {p.label}
            </span>
          ))}
        </div>
      </div>

      <p className="text-[10px] text-muted-foreground text-center leading-relaxed">
        Questions sourced from <strong>ASQ Reliability & Risk Division</strong> Tech Spot, Parts 22–31 by Tim Gaens.{" "}
        <a href="https://asqrrd.org/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">asqrrd.org</a>
      </p>
    </div>
  );
}

// ── Explanation panel ─────────────────────────────────────────────────────────

function ExplanationPanel({ question }: { question: CREQuestion }) {
  const [open, setOpen] = useState(false);
  const colors = BOK_COLORS[question.bokPart];

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-foreground hover:bg-muted/40 transition-colors"
      >
        <span className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-muted-foreground" />
          Step-by-step solution
        </span>
        {open ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
      </button>

      {open && (
        <div className="border-t border-border bg-muted/10 p-4 space-y-4">
          <p className="text-sm text-muted-foreground italic leading-relaxed">{question.explanation}</p>
          <ol className="space-y-2.5">
            {question.steps.map((step, i) => (
              <li key={i} className="flex gap-3 items-start">
                <span className={cn(
                  "w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5",
                  colors.stepNum
                )}>
                  {i + 1}
                </span>
                <p className="text-sm text-foreground leading-relaxed flex-1">{step}</p>
              </li>
            ))}
          </ol>
          {question.toolHref && (
            <Link
              href={question.toolHref}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors",
                colors.stepNum,
                "hover:opacity-80",
              )}
            >
              <Wrench className="w-3 h-3" />
              {question.toolLabel || "Open in tool"}
            </Link>
          )}
          <a
            href={question.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-2 inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
          >
            <ExternalLink className="w-3 h-3" />
            View original question (Part {question.part})
          </a>
        </div>
      )}
    </div>
  );
}

// ── Score Summary ─────────────────────────────────────────────────────────────

function ScoreSummary({
  questions, answers, context, onBack, onRetry, onRetryWrong,
}: {
  questions: CREQuestion[];
  answers: AnswerMap;
  context: QuizContext;
  onBack: () => void;
  onRetry: () => void;
  onRetryWrong: () => void;
}) {
  const correct = questions.filter(q => answers[q.id] === q.correct).length;
  const attempted = Object.keys(answers).filter(id => questions.find(q => q.id === id)).length;
  const pct = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
  const wrongCount = questions.filter(q => answers[q.id] && answers[q.id] !== q.correct).length;

  const grade =
    pct >= 90 ? { label: "Excellent", color: "text-emerald-600 dark:text-emerald-400" } :
    pct >= 75 ? { label: "Good", color: "text-blue-600 dark:text-blue-400" } :
    pct >= 60 ? { label: "Fair", color: "text-amber-600 dark:text-amber-400" } :
    { label: "Needs work", color: "text-red-600 dark:text-red-400" };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Topics
      </button>
      <div className="rounded-xl border border-border bg-card p-8 text-center space-y-4">
        <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
        <div>
          <p className="text-sm text-muted-foreground">{contextLabel(context)}</p>
          <p className="text-4xl font-bold mt-1">{correct}/{attempted}</p>
          <p className={cn("text-lg font-semibold mt-1", grade.color)}>{grade.label} — {pct}%</p>
        </div>
        <Progress value={pct} className="h-3 max-w-xs mx-auto" />
        <div className="grid grid-cols-3 gap-4 max-w-xs mx-auto">
          <div className="text-center">
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{correct}</p>
            <p className="text-xs text-muted-foreground">Correct</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">{wrongCount}</p>
            <p className="text-xs text-muted-foreground">Incorrect</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-muted-foreground">{questions.length - attempted}</p>
            <p className="text-xs text-muted-foreground">Skipped</p>
          </div>
        </div>
      </div>
      <div className="flex gap-3 justify-center flex-wrap">
        <Button onClick={onRetry} className="gap-2">
          <RotateCcw className="w-4 h-4" /> Retry This Set
        </Button>
        {wrongCount > 0 && (
          <Button variant="outline" onClick={onRetryWrong} className="gap-2">
            <Target className="w-4 h-4" /> Retry {wrongCount} Incorrect
          </Button>
        )}
        <Button variant="outline" onClick={onBack} className="gap-2">
          <Layers className="w-4 h-4" /> Choose Different Topic
        </Button>
      </div>
    </div>
  );
}

// ── Scrollable Question Item ───────────────────────────────────────────────────

function QuestionItem({
  question, index, total, answer, onAnswer,
}: {
  question: CREQuestion;
  index: number;
  total: number;
  answer?: Answer;
  onAnswer: (a: Answer) => void;
}) {
  const isAnswered = !!answer;
  const colors = BOK_COLORS[question.bokPart];

  return (
    <div
      id={`q-${question.id}`}
      className={cn(
        "rounded-xl border-2 overflow-hidden transition-all",
        isAnswered
          ? answer === question.correct
            ? "border-emerald-200 dark:border-emerald-800"
            : "border-red-200 dark:border-red-800"
          : "border-border"
      )}
    >
      {/* Question header bar */}
      <div className={cn(
        "flex items-center justify-between px-4 py-2.5",
        isAnswered
          ? answer === question.correct
            ? "bg-emerald-50 dark:bg-emerald-950/30"
            : "bg-red-50 dark:bg-red-950/30"
          : "bg-muted/30"
      )}>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold text-muted-foreground">Q{index + 1}</span>
          <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", colors.badge)}>
            {question.topic}
          </span>
          {question.hasImage && (
            <span className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
              <ImageIcon className="w-3 h-3" /> Diagram
            </span>
          )}
        </div>
        {isAnswered && (
          <span className={cn(
            "flex items-center gap-1 text-xs font-semibold",
            answer === question.correct
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-red-600 dark:text-red-400"
          )}>
            {answer === question.correct
              ? <><CheckCircle2 className="w-3.5 h-3.5" /> Correct</>
              : <><XCircle className="w-3.5 h-3.5" /> Incorrect &mdash; {question.correct}</>}
          </span>
        )}
      </div>

      <div className="p-4 space-y-3">
        {/* Stem */}
        <p className="text-sm font-medium text-foreground leading-relaxed">{question.stem}</p>

        {/* Choices */}
        <div className="space-y-2">
          {question.choices.map(choice => {
            const isSelected = answer === choice.key;
            const isCorrect = choice.key === question.correct;
            let style = "border-border hover:border-primary/40 hover:bg-muted/30 cursor-pointer text-foreground";
            if (isAnswered && isCorrect) {
              style = "border-emerald-400 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100";
            } else if (isAnswered && isSelected && !isCorrect) {
              style = "border-red-400 dark:border-red-600 bg-red-50 dark:bg-red-950/30 text-red-900 dark:text-red-100";
            } else if (isAnswered) {
              style = "border-border/40 text-muted-foreground";
            }

            return (
              <button
                key={choice.key}
                disabled={isAnswered}
                onClick={() => onAnswer(choice.key)}
                className={cn(
                  "w-full text-left px-3.5 py-2.5 rounded-lg border-2 transition-all duration-100 flex items-start gap-3",
                  style
                )}
              >
                <span className={cn(
                  "w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 text-[10px] font-bold mt-0.5",
                  isAnswered && isCorrect
                    ? "border-emerald-500 bg-emerald-500 text-white"
                    : isAnswered && isSelected && !isCorrect
                      ? "border-red-500 bg-red-500 text-white"
                      : isAnswered
                        ? "border-muted-foreground/30 text-muted-foreground/40"
                        : "border-muted-foreground text-muted-foreground"
                )}>
                  {isAnswered && isCorrect ? <CheckCircle2 className="w-3 h-3" />
                    : isAnswered && isSelected && !isCorrect ? <XCircle className="w-3 h-3" />
                    : choice.key}
                </span>
                <span className="text-sm leading-relaxed">{choice.text}</span>
              </button>
            );
          })}
        </div>

        {/* Step-by-step solution */}
        {isAnswered && <ExplanationPanel question={question} />}
      </div>
    </div>
  );
}

// ── Quiz view — scrollable ────────────────────────────────────────────────────

function QuizView({
  context,
  onBack,
}: {
  context: QuizContext;
  onBack: () => void;
}) {
  const baseQuestions = useMemo(() => getQuestions(context), [context]);
  const [questions, setQuestions] = useState<CREQuestion[]>(baseQuestions);
  const [shuffled, setShuffled] = useState(false);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [showSummary, setShowSummary] = useState(false);

  const label = contextLabel(context);
  const colors = context.mode !== "all" ? BOK_COLORS[context.bokPart] : null;

  const resetQuiz = useCallback((qs = baseQuestions) => {
    setQuestions(qs);
    setAnswers({});
    setShowSummary(false);
    window.scrollTo({ top: 0 });
  }, [baseQuestions]);

  const toggleShuffle = useCallback(() => {
    const next = !shuffled;
    setShuffled(next);
    resetQuiz(next ? shuffleArr(baseQuestions) : baseQuestions);
  }, [shuffled, baseQuestions, resetQuiz]);

  const retryWrong = useCallback(() => {
    const wrong = questions.filter(q => answers[q.id] && answers[q.id] !== q.correct);
    resetQuiz(shuffleArr(wrong));
  }, [questions, answers, resetQuiz]);

  const handleAnswer = useCallback((id: string, a: Answer) => {
    setAnswers(prev => ({ ...prev, [id]: a }));
  }, []);

  const correct = questions.filter(q => answers[q.id] === q.correct).length;
  const attempted = Object.keys(answers).filter(id => questions.find(q => q.id === id)).length;
  const progressPct = questions.length > 0 ? Math.round((attempted / questions.length) * 100) : 0;
  const allAnswered = attempted === questions.length;

  if (showSummary) {
    return (
      <ScoreSummary
        questions={questions}
        answers={answers}
        context={context}
        onBack={onBack}
        onRetry={() => resetQuiz(shuffled ? shuffleArr(baseQuestions) : baseQuestions)}
        onRetryWrong={retryWrong}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Sticky header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur border border-border rounded-xl p-3 shadow-sm">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Topics
            </button>
            <span className="text-muted-foreground/50">|</span>
            <span className={cn(
              "text-xs font-semibold px-2.5 py-1 rounded-full",
              colors ? colors.badge : "bg-secondary text-secondary-foreground"
            )}>
              {label}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Live score */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-bold text-emerald-600 dark:text-emerald-400">{correct}</span>
              <span className="text-muted-foreground">/</span>
              <span className="font-bold">{attempted}</span>
              <span className="text-muted-foreground">answered</span>
            </div>
            <div className="h-4 w-px bg-border" />
            <button
              onClick={toggleShuffle}
              className={cn(
                "flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg border transition-all",
                shuffled ? "bg-primary/10 border-primary/30 text-primary" : "border-border text-muted-foreground hover:border-primary/30"
              )}
            >
              <Shuffle className="w-3 h-3" /> {shuffled ? "Shuffled" : "Shuffle"}
            </button>
            <button
              onClick={() => resetQuiz(shuffled ? shuffleArr(baseQuestions) : baseQuestions)}
              className="flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg border border-border text-muted-foreground hover:border-primary/30 transition-all"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-2.5">
          <Progress value={progressPct} className="h-1" />
        </div>
      </div>

      {/* All questions scrollable */}
      <div className="space-y-4">
        {questions.map((q, i) => (
          <QuestionItem
            key={q.id}
            question={q}
            index={i}
            total={questions.length}
            answer={answers[q.id]}
            onAnswer={(a) => handleAnswer(q.id, a)}
          />
        ))}
      </div>

      {/* Footer — view results */}
      <div className={cn(
        "rounded-xl border-2 p-5 text-center space-y-3 transition-all",
        allAnswered
          ? "border-primary/30 bg-primary/5"
          : "border-dashed border-border"
      )}>
        {allAnswered ? (
          <>
            <p className="text-sm font-medium text-foreground">
              All {questions.length} questions answered — {correct} correct ({Math.round((correct / questions.length) * 100)}%)
            </p>
            <div className="flex gap-2 justify-center flex-wrap">
              <Button onClick={() => setShowSummary(true)} className="gap-2">
                <Trophy className="w-4 h-4" /> View Full Results
              </Button>
              <Button variant="outline" onClick={retryWrong} className="gap-2">
                <Target className="w-4 h-4" /> Retry Incorrect
              </Button>
            </div>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">
            {questions.length - attempted} question{questions.length - attempted !== 1 ? "s" : ""} remaining
          </p>
        )}
      </div>
    </div>
  );
}

// ── Root component ────────────────────────────────────────────────────────────

export function CREQuiz() {
  const [activeContext, setActiveContext] = useState<QuizContext | null>(null);

  if (activeContext) {
    return (
      <QuizView
        context={activeContext}
        onBack={() => setActiveContext(null)}
      />
    );
  }

  return <TopicSelectionView onSelect={setActiveContext} />;
}
