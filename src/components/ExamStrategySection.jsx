import { useMemo, useState } from "react";
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Copy,
  Crown,
  ListPlus,
  Lock,
  Printer,
  SlidersHorizontal,
  Sparkles,
  Target,
} from "lucide-react";
import { ITEMS_BY_ID, SUBJECTS, SUBJECTS_BY_ID } from "../data/curriculum";
import {
  DAILY_HOUR_OPTIONS,
  GOAL_OPTIONS,
  formatStrategyShareText,
} from "../utils/examStrategy";
import { getTodayDateKey } from "../utils/streak";

const DEFAULT_PROFILE = { goal: "6d", dailyHours: 4, weakSubjects: [] };

export function ExamStrategySection({
  state,
  strategy,
  isPremium,
  onUpdateStrategy,
  onToggleComplete,
  onRecordPlanCheckin,
  onOpenItem,
  onOpenPremium,
  onAddTasksBatch,
  lang,
}) {
  const isMy = lang === "my";
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [viewMode, setViewMode] = useState("today"); // "today" | "week" | "all"
  const [phaseFilter, setPhaseFilter] = useState("all"); // "all" | 1 | 2 | 3
  const [copied, setCopied] = useState(false);
  const [sentToast, setSentToast] = useState("");

  const profile = state.strategyProfile || DEFAULT_PROFILE;
  const completedSet = useMemo(() => new Set(state.completedIds), [state.completedIds]);
  const todayKey = getTodayDateKey();
  const todayCheckin = state.planCheckins?.[todayKey] || null;

  // Keep today's pinned items stable when the student checks them off today so items don't jump away
  const todayPinnedItems = useMemo(() => {
    const plannedIds = Array.isArray(todayCheckin?.plannedIds) ? todayCheckin.plannedIds : [];
    const baseItems = strategy.days[0]?.items || [];
    if (plannedIds.length === 0) return baseItems;
    const resolved = plannedIds
      .map((id) => {
        const raw = ITEMS_BY_ID[id];
        if (!raw) return null;
        const subj = SUBJECTS_BY_ID[raw.subjectId];
        return {
          ...raw,
          shortCode: raw.shortCode || subj?.shortCode || "",
        };
      })
      .filter(Boolean);
    return resolved.length > 0 ? resolved : baseItems;
  }, [todayCheckin, strategy.days]);

  const displayDays = useMemo(() => {
    if (!strategy.days.length) return [];
    const first = {
      ...strategy.days[0],
      items: todayPinnedItems,
    };
    return [first, ...strategy.days.slice(1)];
  }, [strategy.days, todayPinnedItems]);

  const handleTogglePlannedItem = (day, item) => {
    const willBeDone = !completedSet.has(item.id);
    onToggleComplete(item.id);

    if (day.isToday) {
      const ids = day.items.map((it) => it.id);
      const doneCount = ids.filter((id) => (id === item.id ? willBeDone : completedSet.has(id))).length;
      onRecordPlanCheckin(todayKey, {
        plannedIds: ids,
        done: doneCount,
        total: ids.length,
      });
    }
  };

  const toggleWeakSubject = (subjectId) => {
    const current = Array.isArray(profile.weakSubjects) ? profile.weakSubjects : [];
    const exists = current.includes(subjectId);
    let next;
    if (exists) {
      next = current.filter((id) => id !== subjectId);
    } else if (current.length >= 3) {
      next = [...current.slice(1), subjectId];
    } else {
      next = [...current, subjectId];
    }
    onUpdateStrategy({ ...profile, weakSubjects: next });
  };

  const handleSendTodayToChecklist = () => {
    const todayPlan = displayDays[0];
    if (!todayPlan || todayPlan.items.length === 0) return;
    const newTasks = todayPlan.items.map((it) => ({
      text: `${it.code ? `${it.code} · ` : ""}${isMy ? it.titleMm || it.title : it.title}`,
      subjectId: it.subjectId,
    }));
    const addedCount = onAddTasksBatch(newTasks);
    setSentToast(
      addedCount > 0
        ? isMy
          ? `ယနေ့အစီအစဉ် (${addedCount} ခု) ကို နေ့စဉ်စာရင်းထဲ ထည့်ပြီးပါပြီ!`
          : `Added ${addedCount} item(s) to Tasks & Timer!`
        : isMy
          ? "ယနေ့အစီအစဉ်များ စာရင်းထဲတွင် ရှိပြီးသားဖြစ်ပါသည်။"
          : "Today's plan is already in your Tasks list."
    );
    setTimeout(() => setSentToast(""), 3000);
  };

  const handleCopyStrategy = async () => {
    const text = formatStrategyShareText(strategy, state.studentName, state.examDate, isMy);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  const visibleDays = useMemo(() => {
    let list = displayDays;
    if (phaseFilter !== "all") {
      list = list.filter((d) => d.phase === phaseFilter);
    }
    if (viewMode === "today") return list.slice(0, 1);
    if (viewMode === "week") return list.slice(0, 7);
    return list;
  }, [displayDays, phaseFilter, viewMode]);

  const kindLabel = (kind) => {
    if (kind === "chapter") return isMy ? "သင်ခန်းစာ" : "Chapter";
    if (kind === "center") return isMy ? "လေ့ကျင့်ရေး" : "Practice";
    return isMy ? "စာမေးပွဲ" : "Exam";
  };

  const goalLabel = isMy ? strategy.goalConfig.my : strategy.goalConfig.en;
  const weakSummary =
    (profile.weakSubjects || []).length > 0
      ? profile.weakSubjects
          .map((id) => {
            const s = SUBJECTS_BY_ID[id];
            return s ? (isMy ? s.nameMm : s.nameEn) : id;
          })
          .join(", ")
      : isMy
        ? "ဘာသာစုံ မျှတစွာ"
        : "Balanced (all 6)";

  // ==================== FREE USER LOCKED TEASER ====================
  if (!isPremium) {
    const previewDay = displayDays[0];
    return (
      <section className="pl-card strategy-locked-card" aria-label="Personal Exam Strategy">
        <div className="pl-lock-head">
          <div className="pl-lock-head-copy">
            <span className="strategy-kicker">
              <Crown size={12} />
              <span>{isMy ? "PREMIUM · ကိုယ်ပိုင် စာမေးပွဲ မဟာဗျူဟာ" : "PREMIUM · PERSONAL EXAM STRATEGY"}</span>
            </span>
            <h2 className="pl-lock-title">
              {isMy
                ? `${strategy.daysLeft} ရက်အတွင်း ဘာသာ (၆) ခုလုံး ပြီးစီးမည့် ကိုယ်ပိုင်ဇယား`
                : `Your Personal ${strategy.daysLeft}-Day Plan Across All 6 Subjects`}
            </h2>
            <p className="pl-lock-sub">
              {isMy
                ? `ကျန်အခန်း ${strategy.remainingChaptersAll} ခန်းကို စာမေးပွဲရက်မတိုင်မီ ပြီးစီးအောင် နေ့စဉ်ခွဲဝေပေးပြီး သင့်တိုးတက်မှုကို နေ့စဉ် မှတ်တမ်းတင်ပေးပါသည်။`
                : `Automatically schedules your ${strategy.remainingChaptersAll} remaining chapters across ${strategy.daysLeft} days and tracks your daily completion.`}
            </p>
          </div>
          <button
            id="unlock-exam-strategy-btn"
            type="button"
            className="strategy-unlock-btn"
            onClick={() =>
              onOpenPremium(
                isMy ? "ကိုယ်ပိုင် စာမေးပွဲပြင်ဆင်မှု မဟာဗျူဟာ" : "Personal Exam Preparation Strategy"
              )
            }
          >
            <Crown size={15} />
            <span>{isMy ? "Premium ဖွင့်လှစ်ရန်" : "Unlock with Premium"}</span>
          </button>
        </div>

        <div className="pl-phases-row">
          {strategy.phases.map((p) => (
            <div key={p.id} className="pl-phase-chip">
              <div className="pl-phase-chip-top">
                <strong>{isMy ? p.titleMm : p.titleEn}</strong>
                <span>
                  {p.days} {isMy ? "ရက်" : "d"}
                </span>
              </div>
              <small>{p.range}</small>
            </div>
          ))}
        </div>

        <div className="strategy-teaser-blur-wrap">
          <div className="strategy-teaser-blurred" aria-hidden="true">
            {previewDay && (
              <div className="pl-day-card">
                <div className="pl-day-head">
                  <strong>{isMy ? `ရက် ၁ · ${previewDay.dateLabel}` : `Day 1 · ${previewDay.dateLabel}`}</strong>
                  <span>{previewDay.phaseLabel}</span>
                </div>
                <div className="pl-day-rows">
                  {previewDay.items.map((it) => (
                    <div key={it.id} className="pl-plan-row">
                      <span className="strategy-subj-tag">{it.shortCode}</span>
                      <span>{isMy ? it.titleMm || it.title : it.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="pl-lock-overlay-simple">
            <Lock size={16} />
            <span>
              {isMy
                ? "နေ့စဉ်စာလေ့လာရန် ဇယားနှင့် တိုးတက်မှု မှတ်တမ်းကို Premium ဖြင့် ဖွင့်လှစ်ပါ"
                : "Upgrade to unlock your day-by-day checklist, weak-subject priority & planning tracker"}
            </span>
          </div>
        </div>
      </section>
    );
  }

  // ==================== PREMIUM CLEAN STRATEGY WORKSPACE ====================
  return (
    <section className="pl-strategy-wrap" aria-label="Personal Exam Preparation Strategy">
      {/* Compact Quiet Settings Summary Bar (Collapsible!) */}
      <div className="pl-settings-bar">
        <div className="pl-settings-summary">
          <span className="pl-settings-pill">
            <Target size={13} />
            <span>{goalLabel}</span>
          </span>
          <span className="pl-settings-pill">
            <Clock size={13} />
            <span>{isMy ? `တစ်နေ့ ${strategy.dailyHours} နာရီ` : `${strategy.dailyHours} hrs/day`}</span>
          </span>
          <span className="pl-settings-pill">
            <Sparkles size={13} />
            <span>
              {isMy ? "ဦးစားပေး:" : "Priority:"} {weakSummary}
            </span>
          </span>
        </div>

        <button
          id="customize-plan-btn"
          type="button"
          className={`pl-customize-btn ${settingsOpen ? "open" : ""}`}
          onClick={() => setSettingsOpen((v) => !v)}
        >
          <SlidersHorizontal size={13} />
          <span>{isMy ? "အစီအစဉ် ပြင်ရန်" : "Customize"}</span>
          {settingsOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {/* Collapsible Settings Drawer */}
      {settingsOpen && (
        <div className="pl-settings-drawer">
          <div className="strategy-control-group">
            <label className="strategy-control-label">
              {isMy ? "၁။ စာမေးပွဲ ပန်းတိုင်" : "1. Target Goal"}
            </label>
            <div className="strategy-pill-row">
              {GOAL_OPTIONS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`strategy-opt-pill ${profile.goal === g.id ? "active" : ""}`}
                  onClick={() => onUpdateStrategy({ ...profile, goal: g.id })}
                >
                  {isMy ? g.my : g.en}
                </button>
              ))}
            </div>
          </div>

          <div className="strategy-control-group">
            <label className="strategy-control-label">
              {isMy ? "၂။ တစ်နေ့ လေ့လာနိုင်ချိန်" : "2. Study Time / Day"}
            </label>
            <div className="strategy-pill-row">
              {DAILY_HOUR_OPTIONS.map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  className={`strategy-opt-pill ${profile.dailyHours === hrs ? "active" : ""}`}
                  onClick={() => onUpdateStrategy({ ...profile, dailyHours: hrs })}
                >
                  {isMy ? `${hrs} နာရီ` : `${hrs} hrs`}
                </button>
              ))}
            </div>
          </div>

          <div className="strategy-control-group strategy-control-wide">
            <label className="strategy-control-label">
              {isMy
                ? "၃။ အားနည်းသော ဘာသာရပ်များ (အများဆုံး ၃ ခု)"
                : "3. Weakest Subjects (up to 3 — scheduled earlier)"}
            </label>
            <div className="strategy-pill-row">
              {SUBJECTS.map((subj) => {
                const selected = (profile.weakSubjects || []).includes(subj.id);
                const stat = strategy.subjectStats.find((s) => s.subjectId === subj.id);
                return (
                  <button
                    key={subj.id}
                    type="button"
                    className={`strategy-opt-pill ${selected ? "active weak" : ""}`}
                    onClick={() => toggleWeakSubject(subj.id)}
                  >
                    <span>{isMy ? subj.nameMm : subj.nameEn}</span>
                    <span className="strategy-mini-count">{stat ? stat.remainingChapters : 0}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Compact 3-Phase Roadmap Strip */}
      <div className="pl-phases-row">
        {strategy.phases.map((p) => {
          const isSelected = phaseFilter === p.id;
          return (
            <button
              key={p.id}
              type="button"
              className={`pl-phase-chip clickable ${isSelected ? "active" : ""}`}
              onClick={() => setPhaseFilter(isSelected ? "all" : p.id)}
            >
              <div className="pl-phase-chip-top">
                <strong>{isMy ? p.titleMm : p.titleEn}</strong>
                <span>
                  {p.days} {isMy ? "ရက်" : "d"}
                </span>
              </div>
              <small>
                <Calendar size={11} /> {p.range}
              </small>
            </button>
          );
        })}
      </div>

      {/* Quiet View Switcher & Compact Actions */}
      <div className="pl-schedule-bar">
        <div className="strategy-view-tabs">
          {[
            { id: "today", en: "Today", my: "ယနေ့" },
            { id: "week", en: "7 Days", my: "၇ ရက်" },
            {
              id: "all",
              en: `All (${displayDays.length}d)`,
              my: `အားလုံး (${displayDays.length} ရက်)`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`strategy-view-tab ${viewMode === tab.id ? "active" : ""}`}
              onClick={() => setViewMode(tab.id)}
            >
              {isMy ? tab.my : tab.en}
            </button>
          ))}
          {phaseFilter !== "all" && (
            <button
              type="button"
              className="strategy-clear-filter"
              onClick={() => setPhaseFilter("all")}
            >
              {isMy ? "အားလုံး" : "All phases"}
            </button>
          )}
        </div>

        <div className="pl-schedule-actions">
          <button
            id="send-today-checklist-btn"
            type="button"
            className="pl-mini-btn"
            onClick={handleSendTodayToChecklist}
            title={isMy ? "နေ့စဉ်စာရင်းထဲထည့်ရန်" : "Send Today to Tasks"}
          >
            <ListPlus size={14} />
            <span>{isMy ? "စာရင်းထဲထည့်" : "Add to Tasks"}</span>
          </button>
          <button
            type="button"
            className="pl-mini-btn"
            onClick={handleCopyStrategy}
            title={isMy ? "ကူးယူရန်" : "Copy plan"}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? (isMy ? "ကူးပြီး" : "Copied") : isMy ? "ကူးယူ" : "Copy"}</span>
          </button>
          <button
            type="button"
            className="pl-mini-btn"
            onClick={() => window.print()}
            title={isMy ? "ပရင့်ထုတ်ရန်" : "Print plan"}
          >
            <Printer size={14} />
          </button>
        </div>
      </div>

      {sentToast && <div className="strategy-toast">{sentToast}</div>}

      {/* Clean Day Cards with Direct Check-Off Tracking */}
      <div className={`pl-days-stack ${viewMode === "all" ? "scrollable" : ""}`}>
        {visibleDays.map((day) => {
          const dayDone = day.items.filter((it) => completedSet.has(it.id)).length;
          const dayTotal = day.items.length;
          const isDayComplete = dayTotal > 0 && dayDone === dayTotal;

          return (
            <article
              key={day.dayNum}
              className={`pl-day-card ${day.isToday ? "is-today" : ""} ${isDayComplete ? "is-complete" : ""}`}
            >
              <header className="pl-day-head">
                <div className="pl-day-head-left">
                  <span className="strategy-day-badge">
                    {day.isToday
                      ? isMy
                        ? "ယနေ့"
                        : "TODAY"
                      : isMy
                        ? `ရက် ${day.dayNum}`
                        : `DAY ${day.dayNum}`}
                  </span>
                  <span className="pl-day-date">{day.dateLabel}</span>
                </div>

                <div className="pl-day-head-right">
                  <span className={`pl-day-progress ${isDayComplete ? "done" : ""}`}>
                    {isDayComplete
                      ? isMy
                        ? "✓ ပြီးစီးပြီး"
                        : "✓ Done"
                      : `${dayDone}/${dayTotal}`}
                  </span>
                </div>
              </header>

              <div className="pl-day-rows">
                {day.items.map((item) => {
                  const done = completedSet.has(item.id);
                  const isWeak = (profile.weakSubjects || []).includes(item.subjectId);
                  return (
                    <div key={`${day.dayNum}-${item.id}`} className={`pl-plan-row ${done ? "done" : ""}`}>
                      <button
                        type="button"
                        className={`pl-check-btn ${done ? "checked" : ""}`}
                        onClick={() => handleTogglePlannedItem(day, item)}
                        aria-label={done ? "Mark incomplete" : "Mark complete"}
                        title={isMy ? "ပြီးစီးကြောင်း မှတ်ရန်" : "Check off as done"}
                      >
                        {done ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                      </button>

                      <span className="strategy-subj-tag">{item.shortCode}</span>

                      <button
                        type="button"
                        className="pl-row-title-btn"
                        onClick={() => onOpenItem(item)}
                      >
                        <span className="pl-row-title">
                          {item.code ? `${item.code} · ` : ""}
                          {isMy ? item.titleMm || item.title : item.title}
                        </span>
                        <span className="pl-row-meta">
                          {isMy ? item.subjectNameMm : item.subjectNameEn} · {kindLabel(item.kind)}
                          {isWeak ? (isMy ? " · ဦးစားပေး" : " · Priority") : ""}
                        </span>
                      </button>

                      <button
                        type="button"
                        className="pl-open-btn"
                        onClick={() => onOpenItem(item)}
                      >
                        <span>{isMy ? "ဖွင့်ရန်" : "Open"}</span>
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
