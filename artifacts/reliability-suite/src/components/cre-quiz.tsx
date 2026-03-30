import { useState, useMemo, useCallback } from "react";
import {
  CRE_QUESTIONS, BOK_PARTS, CRE_QUESTION_TOPICS,
  type CREQuestion, type BokPart,
} from "@/data/cre-questions";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  CheckCircle2, XCircle, ChevronLeft, ChevronRight, Shuffle,
  RotateCcw, ExternalLink, Trophy, BookOpen, Target, ImageIcon,
  ChevronDown, ChevronUp, Filter, List,
} from "lucide-react";

// ── Types ─────────────────────────────────────────────────────────────────────

type Answer = "A" | "B" | "C" | "D";
type AnswerMap = Record<string, Answer>;

// ── Helpers ───────────────────────────────────────────────────────────────────

function shuffleArr<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ── BoK Part color system ─────────────────────────────────────────────────────

const BOK_COLORS: Record<BokPart, {
  badge: string; activeBadge: string; border: string; bg: string;
  stepNum: string; filterActive: string; filterInactive: string;
}> = {
  I:   {
    badge:         "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
    activeBadge:   "bg-blue-600 text-white",
    border:        "border-blue-200 dark:border-blue-800",
    bg:            "bg-blue-50 dark:bg-blue-950/20",
    stepNum:       "bg-blue-600 text-white",
    filterActive:  "bg-blue-600 text-white border-blue-600",
    filterInactive:"border-border text-muted-foreground hover:border-blue-400 hover:text-blue-700 dark:hover:text-blue-300",
  },
  II:  {
    badge:         "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
    activeBadge:   "bg-orange-600 text-white",
    border:        "border-orange-200 dark:border-orange-800",
    bg:            "bg-orange-50 dark:bg-orange-950/20",
    stepNum:       "bg-orange-600 text-white",
    filterActive:  "bg-orange-600 text-white border-orange-600",
    filterInactive:"border-border text-muted-foreground hover:border-orange-400 hover:text-orange-700 dark:hover:text-orange-300",
  },
  III: {
    badge:         "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
    activeBadge:   "bg-rose-600 text-white",
    border:        "border-rose-200 dark:border-rose-800",
    bg:            "bg-rose-50 dark:bg-rose-950/20",
    stepNum:       "bg-rose-600 text-white",
    filterActive:  "bg-rose-600 text-white border-rose-600",
    filterInactive:"border-border text-muted-foreground hover:border-rose-400 hover:text-rose-700 dark:hover:text-rose-300",
  },
  IV:  {
    badge:         "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300",
    activeBadge:   "bg-teal-600 text-white",
    border:        "border-teal-200 dark:border-teal-800",
    bg:            "bg-teal-50 dark:bg-teal-950/20",
    stepNum:       "bg-teal-600 text-white",
    filterActive:  "bg-teal-600 text-white border-teal-600",
    filterInactive:"border-border text-muted-foreground hover:border-teal-400 hover:text-teal-700 dark:hover:text-teal-300",
  },
  V:   {
    badge:         "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    activeBadge:   "bg-emerald-600 text-white",
    border:        "border-emerald-200 dark:border-emerald-800",
    bg:            "bg-emerald-50 dark:bg-emerald-950/20",
    stepNum:       "bg-emerald-600 text-white",
    filterActive:  "bg-emerald-600 text-white border-emerald-600",
    filterInactive:"border-border text-muted-foreground hover:border-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300",
  },
};

// ── Score summary ─────────────────────────────────────────────────────────────

function ScoreSummary({
  questions, answers, onRetry, onRetryWrong,
}: {
  questions: CREQuestion[];
  answers: AnswerMap;
  onRetry: () => void;
  onRetryWrong: () => void;
}) {
  const correct = questions.filter(q => answers[q.id] === q.correct).length;
  const attempted = Object.keys(answers).filter(id => questions.find(q => q.id === id)).length;
  const pct = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
  const wrongIds = questions.filter(q => answers[q.id] && answers[q.id] !== q.correct).map(q => q.id);

  const grade =
    pct >= 90 ? { label: "Excellent", color: "text-emerald-600 dark:text-emerald-400" } :
    pct >= 75 ? { label: "Good", color: "text-blue-600 dark:text-blue-400" } :
    pct >= 60 ? { label: "Fair", color: "text-amber-600 dark:text-amber-400" } :
    { label: "Needs work", color: "text-red-600 dark:text-red-400" };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="rounded-xl border border-border bg-card p-8 text-center space-y-4">
        <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
        <div>
          <p className="text-4xl font-bold">{correct}/{attempted}</p>
          <p className={cn("text-lg font-semibold mt-1", grade.color)}>{grade.label} — {pct}%</p>
        </div>
        <Progress value={pct} className="h-3 max-w-xs mx-auto" />
        <div className="grid grid-cols-3 gap-4 pt-2 max-w-sm mx-auto">
          <div className="text-center">
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{correct}</p>
            <p className="text-xs text-muted-foreground">Correct</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">{wrongIds.length}</p>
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
          <RotateCcw className="w-4 h-4" /> Restart Quiz
        </Button>
        {wrongIds.length > 0 && (
          <Button variant="outline" onClick={onRetryWrong} className="gap-2">
            <Target className="w-4 h-4" /> Retry {wrongIds.length} incorrect
          </Button>
        )}
      </div>
    </div>
  );
}

// ── Step-by-step explanation ──────────────────────────────────────────────────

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
          {/* Summary */}
          <p className="text-sm text-muted-foreground italic leading-relaxed">
            {question.explanation}
          </p>

          {/* Numbered steps */}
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

          {/* Source link */}
          <a
            href={question.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline mt-1"
          >
            <ExternalLink className="w-3 h-3" />
            View original question on ASQ RRD (Part {question.part})
          </a>
        </div>
      )}
    </div>
  );
}

// ── Question card ─────────────────────────────────────────────────────────────

function QuestionCard({
  question, index, total, answer, onAnswer, onPrev, onNext, onSkip,
}: {
  question: CREQuestion;
  index: number;
  total: number;
  answer?: Answer;
  onAnswer: (a: Answer) => void;
  onPrev: () => void;
  onNext: () => void;
  onSkip: () => void;
}) {
  const isAnswered = !!answer;
  const colors = BOK_COLORS[question.bokPart];

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Header badges */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={cn("text-xs font-bold px-2.5 py-1 rounded-full", colors.badge)}>
            Part {question.bokPart} — {question.bokTitle}
          </span>
          <span className="text-xs px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground font-medium">
            {question.topic}
          </span>
          {question.hasImage && (
            <span className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
              <ImageIcon className="w-3 h-3" /> Diagram in source
            </span>
          )}
        </div>
        <span className="text-xs text-muted-foreground font-mono">
          {index + 1}/{total}
        </span>
      </div>

      {/* Stem */}
      <div className={cn("rounded-xl border p-5", colors.border, colors.bg)}>
        <p className="text-sm font-medium text-foreground leading-relaxed">
          {question.stem}
        </p>
      </div>

      {/* Choices */}
      <div className="space-y-2">
        {question.choices.map(choice => {
          const isSelected = answer === choice.key;
          const isCorrect = choice.key === question.correct;

          let style = "border-border hover:border-primary/40 hover:bg-muted/40 cursor-pointer text-foreground";
          if (isAnswered && isCorrect) {
            style = "border-emerald-400 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100";
          } else if (isAnswered && isSelected && !isCorrect) {
            style = "border-red-400 dark:border-red-600 bg-red-50 dark:bg-red-950/30 text-red-900 dark:text-red-100";
          } else if (isAnswered) {
            style = "border-border/50 text-muted-foreground";
          }

          return (
            <button
              key={choice.key}
              disabled={isAnswered}
              onClick={() => onAnswer(choice.key)}
              className={cn(
                "w-full text-left px-4 py-3 rounded-lg border-2 transition-all duration-150 flex items-start gap-3",
                style
              )}
            >
              <span className={cn(
                "w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 text-xs font-bold mt-0.5",
                isAnswered && isCorrect
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : isAnswered && isSelected && !isCorrect
                    ? "border-red-500 bg-red-500 text-white"
                    : isAnswered
                      ? "border-muted-foreground/30 text-muted-foreground/50"
                      : "border-muted-foreground text-muted-foreground"
              )}>
                {isAnswered && isCorrect
                  ? <CheckCircle2 className="w-3.5 h-3.5" />
                  : isAnswered && isSelected && !isCorrect
                    ? <XCircle className="w-3.5 h-3.5" />
                    : choice.key}
              </span>
              <span className="text-sm leading-relaxed">{choice.text}</span>
            </button>
          );
        })}
      </div>

      {/* Feedback banner */}
      {isAnswered && (
        <div className={cn(
          "rounded-lg px-4 py-2.5 flex items-center gap-2 text-sm font-medium",
          answer === question.correct
            ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
            : "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
        )}>
          {answer === question.correct
            ? <CheckCircle2 className="w-4 h-4 shrink-0" />
            : <XCircle className="w-4 h-4 shrink-0" />}
          {answer === question.correct
            ? "Correct!"
            : `Incorrect — the correct answer is ${question.correct}.`}
        </div>
      )}

      {/* Solution */}
      {isAnswered && <ExplanationPanel question={question} />}

      {/* Navigation */}
      <div className="flex items-center justify-between pt-1">
        <Button variant="outline" size="sm" onClick={onPrev} disabled={index === 0} className="gap-1.5">
          <ChevronLeft className="w-4 h-4" /> Previous
        </Button>
        <div className="flex gap-2">
          {!isAnswered && (
            <Button variant="ghost" size="sm" onClick={onSkip} className="text-muted-foreground">
              Skip
            </Button>
          )}
          <Button size="sm" onClick={onNext} disabled={index === total - 1} className="gap-1.5">
            Next <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── BoK filter pills ──────────────────────────────────────────────────────────

function BokFilterBar({
  selected, onChange,
}: {
  selected: "all" | BokPart;
  onChange: (v: "all" | BokPart) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
        Filter by CRE BoK Part
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onChange("all")}
          className={cn(
            "px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all",
            selected === "all"
              ? "bg-primary text-primary-foreground border-primary"
              : "border-border text-muted-foreground hover:border-primary/40"
          )}
        >
          All Parts ({CRE_QUESTIONS.length})
        </button>
        {BOK_PARTS.map(p => {
          const c = BOK_COLORS[p.key];
          return (
            <button
              key={p.key}
              onClick={() => onChange(p.key)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all",
                selected === p.key ? c.filterActive : c.filterInactive
              )}
            >
              Part {p.key} — {p.label} ({p.count})
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function CREQuiz() {
  const [selectedBok, setSelectedBok] = useState<"all" | BokPart>("all");
  const [selectedTopic, setSelectedTopic] = useState<"all" | string>("all");
  const [shuffled, setShuffled] = useState(false);
  const [questionList, setQuestionList] = useState<CREQuestion[]>(CRE_QUESTIONS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [showFilters, setShowFilters] = useState(false);
  const [wrongOnlyIds, setWrongOnlyIds] = useState<Set<string> | null>(null);
  const [finished, setFinished] = useState(false);

  const baseList = useMemo(() => {
    let list = wrongOnlyIds
      ? CRE_QUESTIONS.filter(q => wrongOnlyIds.has(q.id))
      : CRE_QUESTIONS;
    if (selectedBok !== "all") list = list.filter(q => q.bokPart === selectedBok);
    if (selectedTopic !== "all") list = list.filter(q => q.topic === selectedTopic);
    return list;
  }, [selectedBok, selectedTopic, wrongOnlyIds]);

  const applyFilters = useCallback(() => {
    const list = shuffled ? shuffleArr(baseList) : baseList;
    setQuestionList(list);
    setCurrentIndex(0);
    setAnswers({});
    setFinished(false);
  }, [baseList, shuffled]);

  const reset = useCallback(() => {
    setWrongOnlyIds(null);
    setSelectedBok("all");
    setSelectedTopic("all");
    setShuffled(false);
    setQuestionList(CRE_QUESTIONS);
    setCurrentIndex(0);
    setAnswers({});
    setFinished(false);
  }, []);

  const retryWrong = useCallback(() => {
    const wrongIds = new Set(
      questionList.filter(q => answers[q.id] && answers[q.id] !== q.correct).map(q => q.id)
    );
    setWrongOnlyIds(wrongIds);
    setQuestionList(shuffleArr([...questionList].filter(q => wrongIds.has(q.id))));
    setCurrentIndex(0);
    setAnswers({});
    setFinished(false);
  }, [questionList, answers]);

  const handleAnswer = useCallback((a: Answer) => {
    const q = questionList[currentIndex];
    if (!q || answers[q.id]) return;
    setAnswers(prev => ({ ...prev, [q.id]: a }));
  }, [questionList, currentIndex, answers]);

  const handleNext = useCallback(() => {
    if (currentIndex < questionList.length - 1) {
      setCurrentIndex(i => i + 1);
    } else {
      setFinished(true);
    }
  }, [currentIndex, questionList.length]);

  const handlePrev = useCallback(() => setCurrentIndex(i => Math.max(0, i - 1)), []);
  const handleSkip = useCallback(() => handleNext(), [handleNext]);

  const correct = questionList.filter(q => answers[q.id] === q.correct).length;
  const attempted = Object.keys(answers).filter(id => questionList.find(q => q.id === id)).length;
  const progressPct = questionList.length > 0 ? Math.round(((currentIndex + (answers[questionList[currentIndex]?.id] ? 1 : 0)) / questionList.length) * 100) : 0;

  if (finished && questionList.length > 0) {
    return (
      <ScoreSummary
        questions={questionList}
        answers={answers}
        onRetry={reset}
        onRetryWrong={retryWrong}
      />
    );
  }

  if (questionList.length === 0) {
    return (
      <div className="border border-dashed border-border rounded-xl p-8 text-center text-muted-foreground text-sm">
        No questions match the current filters. Try a different Part or Topic.
      </div>
    );
  }

  const currentQ = questionList[currentIndex];

  return (
    <div className="space-y-5">
      {/* Score bar */}
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-3">
          <div className="flex items-center gap-5">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">Score</p>
              <p className="text-2xl font-bold">{correct}<span className="text-muted-foreground text-base font-normal">/{attempted}</span></p>
            </div>
            <div className="h-10 w-px bg-border" />
            <div>
              <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">Question</p>
              <p className="text-2xl font-bold">{currentIndex + 1}<span className="text-muted-foreground text-base font-normal">/{questionList.length}</span></p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost" size="sm"
              onClick={() => setShowFilters(o => !o)}
              className={cn("gap-1.5", showFilters ? "text-primary bg-primary/10" : "text-muted-foreground")}
            >
              <Filter className="w-3.5 h-3.5" /> Filter
            </Button>
            <Button
              variant="ghost" size="sm"
              onClick={() => { setShuffled(s => !s); setTimeout(applyFilters, 0); }}
              className={cn("gap-1.5", shuffled ? "text-primary bg-primary/10" : "text-muted-foreground")}
            >
              <Shuffle className="w-3.5 h-3.5" /> {shuffled ? "Shuffled" : "Shuffle"}
            </Button>
            <Button variant="ghost" size="sm" onClick={reset} className="gap-1.5 text-muted-foreground">
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </Button>
          </div>
        </div>
        <Progress value={progressPct} className="h-1.5" />
      </div>

      {/* Filters panel */}
      {showFilters && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-5 animate-in fade-in duration-200">
          <BokFilterBar selected={selectedBok} onChange={setSelectedBok} />
          <div className="space-y-2">
            <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Filter by Topic</p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedTopic("all")}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all",
                  selectedTopic === "all"
                    ? "bg-primary text-primary-foreground border-primary"
                    : "border-border text-muted-foreground hover:border-primary/40"
                )}
              >
                All Topics
              </button>
              {CRE_QUESTION_TOPICS.map(t => (
                <button
                  key={t}
                  onClick={() => setSelectedTopic(t)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all",
                    selectedTopic === t
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border text-muted-foreground hover:border-primary/40"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <Button size="sm" onClick={() => { applyFilters(); setShowFilters(false); }}>
            Apply Filters
          </Button>
        </div>
      )}

      {/* Navigator dots */}
      <div className="flex flex-wrap gap-1.5">
        {questionList.map((q, i) => {
          const ans = answers[q.id];
          const isCorrect = ans === q.correct;
          const dotColor = BOK_COLORS[q.bokPart];
          return (
            <button
              key={q.id}
              onClick={() => setCurrentIndex(i)}
              title={`Q${i + 1} · Part ${q.bokPart} · ${q.topic}`}
              className={cn(
                "w-6 h-6 rounded-full text-[9px] font-bold transition-all border-2",
                i === currentIndex ? "ring-2 ring-primary ring-offset-1 ring-offset-background scale-110" : "",
                ans
                  ? isCorrect
                    ? "bg-emerald-500 text-white border-emerald-500"
                    : "bg-red-500 text-white border-red-500"
                  : "bg-muted border-border text-muted-foreground hover:border-primary/40"
              )}
            >
              {i + 1}
            </button>
          );
        })}
      </div>

      {/* Active question */}
      {currentQ && (
        <QuestionCard
          question={currentQ}
          index={currentIndex}
          total={questionList.length}
          answer={answers[currentQ.id]}
          onAnswer={handleAnswer}
          onPrev={handlePrev}
          onNext={handleNext}
          onSkip={handleSkip}
        />
      )}

      {/* Attribution */}
      <div className="rounded-lg border border-border/40 bg-muted/10 px-4 py-3">
        <p className="text-[10px] text-muted-foreground leading-relaxed">
          Questions sourced from <strong>ASQ Reliability & Risk Division (ASQRRD)</strong> Tech Spot: Sample CRE Questions, Parts 27–31.
          Published by Tim Gaens. All rights remain with the original authors.{" "}
          <a href="https://asqrrd.org/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
            asqrrd.org
          </a>
        </p>
      </div>
    </div>
  );
}
