import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { ITEMS_BY_ID, SUBJECTS, SUBJECTS_BY_ID, getSubjectItems } from "../data/curriculum";
import { buildExamStrategy } from "../utils/examStrategy";
import { getTodayDateKey } from "../utils/streak";
import { ExamStrategySection } from "./ExamStrategySection";
import { SubjectIcon } from "./SubjectIcon";

const TIMER_MODES = [
  { id: "focus25", minutes: 25 },
  { id: "focus50", minutes: 50 },
  { id: "break5", minutes: 5 },
];

const DEFAULT_PROFILE = { goal: "6d", dailyHours: 4, weakSubjects: [] };
const EMPTY_CHECKINS = {};

function getLast7DateKeys() {
  const keys = [];
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  for (let i = 6; i >= 0; i--) {
    const d = new Date(base.getTime());
    d.setDate(d.getDate() - i);
    const key = getTodayDateKey(d);
    const label = d.toLocaleDateString("en-US", { weekday: "narrow" });
    keys.push({ key, label, isToday: i === 0 });
  }
  return keys;
}

export function PlannerView({
  state,
  isPremium,
  onUpdateStrategy,
  onToggleComplete,
  onRecordPlanCheckin,
  onOpenItem,
  onOpenPremium,
  onAddTask,
  onAddTasksBatch,
  onToggleTask,
  onDeleteTask,
  onClearDoneTasks,
  onLogMinute,
  onSelectSubject,
  lang,
  t,
}) {
  const isMy = lang === "my";
  const [activeSubTab, setActiveSubTab] = useState("strategy"); // "strategy" | "tasks" | "progress"

  const [modeId, setModeId] = useState("focus25");
  const currentMode = TIMER_MODES.find((m) => m.id === modeId) || TIMER_MODES[0];
  const [secondsLeft, setSecondsLeft] = useState(currentMode.minutes * 60);
  const [running, setRunning] = useState(false);

  const [newTaskText, setNewTaskText] = useState("");
  const [newTaskSubject, setNewTaskSubject] = useState("physics");

  useEffect(() => {
    if (!running) return undefined;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (modeId !== "break5") {
            onLogMinute(currentMode.minutes);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [running, modeId, currentMode.minutes, onLogMinute]);

  const switchMode = (id) => {
    const m = TIMER_MODES.find((x) => x.id === id);
    setModeId(id);
    setRunning(false);
    setSecondsLeft(m.minutes * 60);
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(currentMode.minutes * 60);
  };

  const totalSec = currentMode.minutes * 60;
  const progress = totalSec > 0 ? 1 - secondsLeft / totalSec : 0;
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progress);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  const handleTaskSubmit = (e) => {
    e.preventDefault();
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    onAddTask(trimmed, newTaskSubject);
    setNewTaskText("");
  };

  const profile = state.strategyProfile || DEFAULT_PROFILE;
  const completedSet = useMemo(() => new Set(state.completedIds), [state.completedIds]);

  const strategy = useMemo(
    () =>
      buildExamStrategy({
        examDate: state.examDate,
        completedIds: state.completedIds,
        profile,
        isMy,
      }),
    [state.examDate, state.completedIds, profile, isMy]
  );

  // Live Planning Adherence Metrics
  const todayKey = getTodayDateKey();
  const checkins = state.planCheckins || EMPTY_CHECKINS;
  const todayRecord = checkins[todayKey];

  const todayIds = useMemo(() => {
    if (Array.isArray(todayRecord?.plannedIds) && todayRecord.plannedIds.length > 0) {
      return todayRecord.plannedIds.filter((id) => ITEMS_BY_ID[id]);
    }
    return (strategy.days[0]?.items || []).map((it) => it.id);
  }, [todayRecord, strategy.days]);

  const todayDoneCount = todayIds.filter((id) => completedSet.has(id)).length;
  const todayTotalCount = todayIds.length;
  const todayPct = todayTotalCount > 0 ? Math.round((todayDoneCount / todayTotalCount) * 100) : 0;

  const overallChaptersPct =
    strategy.totalChaptersAll > 0
      ? Math.round((strategy.completedChaptersAll / strategy.totalChaptersAll) * 100)
      : 0;

  const daysTracked = useMemo(() => {
    let count = 0;
    Object.entries(checkins).forEach(([k, v]) => {
      if (k === todayKey) return;
      if (v && v.done > 0) count += 1;
    });
    if (todayDoneCount > 0) count += 1;
    return count;
  }, [checkins, todayKey, todayDoneCount]);

  const last7Days = useMemo(() => getLast7DateKeys(), []);

  const tasksDoneCount = state.tasks.filter((tk) => tk.done).length;
  const tasksTotalCount = state.tasks.length;
  const tasksPct = tasksTotalCount > 0 ? Math.round((tasksDoneCount / tasksTotalCount) * 100) : 0;
  const hasDoneTasks = tasksDoneCount > 0;

  return (
    <div className="page-container pl-page">
      {/* Compact Top Planning Tracker Bar (Quiet Exam Desk Style) */}
      <section className="pl-tracker-bar" aria-label="Planning progress tracker">
        <div className="pl-tracker-left">
          <div className="pl-tracker-title-row">
            <h1 className="pl-title">{t.plannerTitle}</h1>
            <span className="pl-days-pill">
              {strategy.daysLeft} {isMy ? "ရက်ကျန်" : "days left"}
            </span>
          </div>

          <div className="pl-overall-progress">
            <div className="pl-progress-meta">
              <span>
                {isMy
                  ? `ဘာသာ (၆) ခု စီမံချက်တိုးတက်မှု · ${strategy.completedChaptersAll}/${strategy.totalChaptersAll} အခန်း`
                  : `6-Subject Plan Progress · ${strategy.completedChaptersAll}/${strategy.totalChaptersAll} chapters`}
              </span>
              <strong>{overallChaptersPct}%</strong>
            </div>
            <div className="pl-progress-track">
              <div className="pl-progress-fill" style={{ width: `${overallChaptersPct}%` }} />
            </div>
          </div>

          {/* 7-Day Plan Consistency Dots */}
          <div className="pl-week-dots-row">
            <span className="pl-week-dots-label">
              {isMy ? "၇ ရက်အတွင်း အစီအစဉ်လိုက်နာမှု:" : "7-day plan tracker:"}
            </span>
            <div className="pl-week-dots">
              {last7Days.map((d) => {
                const rec = checkins[d.key];
                const doneHere = d.isToday ? todayDoneCount : rec?.done || 0;
                const totalHere = d.isToday ? todayTotalCount : rec?.total || 0;
                const status =
                  totalHere > 0 && doneHere >= totalHere
                    ? "full"
                    : doneHere > 0
                      ? "partial"
                      : "empty";
                return (
                  <span
                    key={d.key}
                    className={`pl-dot ${status} ${d.isToday ? "today" : ""}`}
                    title={`${d.key}: ${doneHere}/${totalHere || "—"}`}
                  >
                    {d.label}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div className="pl-tracker-metrics">
          <div className="eh-metric">
            <strong>
              {todayDoneCount}/{todayTotalCount}
            </strong>
            <span>{isMy ? "ယနေ့အစီအစဉ်" : "Today's Plan"}</span>
          </div>
          <span className="eh-metric-sep" aria-hidden="true" />
          <div className="eh-metric">
            <strong>{daysTracked}</strong>
            <span>{isMy ? "လိုက်နာပြီးရက်" : "Days Tracked"}</span>
          </div>
          <span className="eh-metric-sep" aria-hidden="true" />
          <div className="eh-metric">
            <strong>{state.studyMinutes || 0}m</strong>
            <span>{isMy ? "လေ့လာချိန်" : "Focus Time"}</span>
          </div>
        </div>
      </section>

      {/* 3 Clean Focused Sub-Tabs */}
      <div className="pl-subtabs" role="tablist" aria-label="Planner sections">
        <button
          id="planner-tab-strategy"
          type="button"
          role="tab"
          aria-selected={activeSubTab === "strategy"}
          className={`pl-subtab ${activeSubTab === "strategy" ? "active" : ""}`}
          onClick={() => setActiveSubTab("strategy")}
        >
          <Calendar size={15} />
          <span>{isMy ? "စာမေးပွဲ မဟာဗျူဟာ" : "Exam Strategy"}</span>
          {todayTotalCount > 0 && (
            <span className="eh-tab-count">
              {todayDoneCount}/{todayTotalCount}
            </span>
          )}
        </button>

        <button
          id="planner-tab-tasks"
          type="button"
          role="tab"
          aria-selected={activeSubTab === "tasks"}
          className={`pl-subtab ${activeSubTab === "tasks" ? "active" : ""}`}
          onClick={() => setActiveSubTab("tasks")}
        >
          <Clock size={15} />
          <span>{isMy ? "နေ့စဉ်စာရင်းနှင့် အချိန်မှတ်" : "Tasks & Timer"}</span>
          <span className="eh-tab-count">
            {tasksDoneCount}/{tasksTotalCount}
          </span>
        </button>

        <button
          id="planner-tab-progress"
          type="button"
          role="tab"
          aria-selected={activeSubTab === "progress"}
          className={`pl-subtab ${activeSubTab === "progress" ? "active" : ""}`}
          onClick={() => setActiveSubTab("progress")}
        >
          <BarChart3 size={15} />
          <span>{isMy ? "ဘာသာရပ် တိုးတက်မှု" : "Subject Progress"}</span>
          <span className="eh-tab-count">{overallChaptersPct}%</span>
        </button>
      </div>

      {/* TAB 1: EXAM STRATEGY & DAILY PLAN TRACKING */}
      {activeSubTab === "strategy" && (
        <ExamStrategySection
          state={state}
          strategy={strategy}
          isPremium={isPremium}
          onUpdateStrategy={onUpdateStrategy}
          onToggleComplete={onToggleComplete}
          onRecordPlanCheckin={onRecordPlanCheckin}
          onOpenItem={onOpenItem}
          onOpenPremium={onOpenPremium}
          onAddTasksBatch={onAddTasksBatch}
          lang={lang}
        />
      )}

      {/* TAB 2: TASKS & FOCUS TIMER */}
      {activeSubTab === "tasks" && (
        <section className="pl-tasks-grid">
          {/* Daily Study Checklist */}
          <div className="pl-card pl-checklist-panel">
            <div className="pl-panel-head">
              <div>
                <h2 className="pl-panel-title">{t.dailyChecklist}</h2>
                <span className="pl-panel-sub">
                  {tasksDoneCount}/{tasksTotalCount}{" "}
                  {isMy ? `ပြီးစီးပြီး (${tasksPct}%)` : `completed (${tasksPct}%)`}
                </span>
              </div>
              {hasDoneTasks && (
                <button className="text-link-btn" onClick={onClearDoneTasks}>
                  {t.clearDone}
                </button>
              )}
            </div>

            <div className="pl-progress-track" style={{ marginBottom: "14px" }}>
              <div className="pl-progress-fill" style={{ width: `${tasksPct}%` }} />
            </div>

            <form className="task-form" onSubmit={handleTaskSubmit}>
              <input
                id="new-task-input"
                type="text"
                className="task-input"
                placeholder={t.addTaskPlaceholder}
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
              />
              <select
                className="task-select"
                value={newTaskSubject}
                onChange={(e) => setNewTaskSubject(e.target.value)}
                aria-label="Subject"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {isMy ? s.nameMm : s.nameEn}
                  </option>
                ))}
              </select>
              <button id="add-task-btn" type="submit" className="primary-btn">
                <Plus size={16} />
                <span>{t.add}</span>
              </button>
            </form>

            <div className="task-list">
              {state.tasks.length === 0 ? (
                <p className="section-sub" style={{ textAlign: "center", padding: "24px 0" }}>
                  {isMy
                    ? "ယနေ့အတွက် အစီအစဉ် မရှိသေးပါ။ အပေါ်တွင် လေ့လာရန် ပန်းတိုင် ထည့်သွင်းနိုင်ပါသည်။"
                    : "All clear for today. Add a study goal above whenever you are ready."}
                </p>
              ) : (
                state.tasks.map((task) => {
                  const subj = SUBJECTS_BY_ID[task.subjectId];
                  return (
                    <div key={task.id} className="task-row">
                      <button className="task-row-left" onClick={() => onToggleTask(task.id)}>
                        {task.done ? (
                          <CheckCircle2
                            size={18}
                            style={{ color: "var(--accent-success)", flexShrink: 0 }}
                          />
                        ) : (
                          <Circle
                            size={18}
                            style={{ color: "var(--text-muted)", flexShrink: 0 }}
                          />
                        )}
                        <span className={`task-text ${task.done ? "done" : ""}`}>{task.text}</span>
                      </button>

                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        {subj && <span className="strategy-subj-tag">{subj.shortCode}</span>}
                        <button
                          className="mini-icon-btn"
                          onClick={() => onDeleteTask(task.id)}
                          aria-label="Delete task"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Quiet Focus Timer */}
          <div className="pl-card pl-timer-panel">
            <div className="segmented-tabs">
              {TIMER_MODES.map((m) => (
                <button
                  key={m.id}
                  className={`segmented-tab ${modeId === m.id ? "active" : ""}`}
                  onClick={() => switchMode(m.id)}
                >
                  {t[m.id]}
                </button>
              ))}
            </div>

            <div className="timer-ring-wrap">
              <svg width="196" height="196" className="timer-ring-svg">
                <circle
                  cx="98"
                  cy="98"
                  r={radius}
                  fill="none"
                  stroke="var(--bg-subtle)"
                  strokeWidth="8"
                />
                <circle
                  cx="98"
                  cy="98"
                  r={radius}
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  style={{ transition: "stroke-dashoffset 400ms linear" }}
                />
              </svg>
              <div className="timer-display">
                <span className="timer-digits">
                  {mm}:{ss}
                </span>
                <span className="timer-mode-label">{t[modeId]}</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                id="timer-toggle-btn"
                className="primary-btn"
                onClick={() => setRunning((r) => !r)}
                style={{ minWidth: "120px" }}
              >
                {running ? <Pause size={16} /> : <Play size={16} />}
                <span>{running ? t.pause : t.start}</span>
              </button>
              <button id="timer-reset-btn" className="secondary-btn" onClick={resetTimer}>
                <RotateCcw size={15} />
                <span>{t.reset}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: CLEAN 6-SUBJECT PROGRESS TABLE */}
      {activeSubTab === "progress" && (
        <section className="eh-group-card" aria-label={t.subjectReadiness}>
          <header className="eh-group-head">
            <div className="eh-group-head-left">
              <div>
                <h2 className="eh-group-title">{t.subjectReadiness}</h2>
                <span className="eh-group-sub">
                  {isMy
                    ? `စုစုပေါင်း အခန်း ${strategy.completedChaptersAll}/${strategy.totalChaptersAll} ပြီးစီးပြီး · ယနေ့ ${todayPct}%`
                    : `${strategy.completedChaptersAll} of ${strategy.totalChaptersAll} chapters completed across all 6 subjects`}
                </span>
              </div>
            </div>
          </header>

          <div className="eh-rows-list">
            {SUBJECTS.map((subject) => {
              const items = getSubjectItems(subject.id);
              const totalDone = items.filter((i) => completedSet.has(i.id)).length;
              const chaptersDone = subject.chapters.filter((ch) => completedSet.has(ch.id)).length;
              const nextChapter = subject.chapters.find((ch) => !completedSet.has(ch.id));
              const pct =
                subject.chapters.length > 0
                  ? Math.round((chaptersDone / subject.chapters.length) * 100)
                  : 0;
              const isWeak = (profile.weakSubjects || []).includes(subject.id);

              return (
                <div key={subject.id} className="pl-subj-row">
                  <span className="eh-group-icon">
                    <SubjectIcon subjectId={subject.id} size={18} />
                  </span>

                  <div className="pl-subj-info">
                    <div className="pl-subj-name-row">
                      <strong>{isMy ? subject.nameMm : subject.nameEn}</strong>
                      {isWeak && (
                        <span className="eh-lvl-pill past">
                          {isMy ? "ဦးစားပေး" : "Priority"}
                        </span>
                      )}
                    </div>
                    <span className="pl-subj-next">
                      {nextChapter
                        ? `${isMy ? "နောက်တစ်ခန်း:" : "Next:"} ${nextChapter.code ? `${nextChapter.code} · ` : ""}${isMy ? nextChapter.titleMm || nextChapter.title : nextChapter.title}`
                        : isMy
                          ? "✓ အခန်းအားလုံး ပြီးစီးပြီး!"
                          : "✓ All chapters completed!"}
                    </span>
                  </div>

                  <div className="pl-subj-bar-col">
                    <div className="pl-subj-bar-meta">
                      <span>
                        {chaptersDone}/{subject.chapters.length} {isMy ? "ခန်း" : "ch"}
                      </span>
                      <strong>{pct}%</strong>
                    </div>
                    <div className="pl-progress-track">
                      <div className="pl-progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <small className="pl-subj-total">
                      {totalDone}/{items.length} {isMy ? "စုစုပေါင်း" : "total items"}
                    </small>
                  </div>

                  <button
                    type="button"
                    className="eh-start-btn"
                    onClick={() => onSelectSubject(subject.id)}
                  >
                    <span>{isMy ? "လေ့လာရန်" : "Study"}</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
