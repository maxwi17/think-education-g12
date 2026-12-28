import { useMemo, useState } from "react";
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  ListPlus,
  Lock,
  Printer,
  Sparkles,
  Target,
} from "lucide-react";
import { SUBJECTS } from "../data/curriculum";
import {
  DAILY_HOUR_OPTIONS,
  GOAL_OPTIONS,
  buildExamStrategy,
  formatStrategyShareText,
} from "../utils/examStrategy";

const DEFAULT_PROFILE = { goal: "6d", dailyHours: 4, weakSubjects: [] };

export function ExamStrategySection({
  state,
  isPremium,
  onUpdateStrategy,
  onOpenItem,
  onOpenPremium,
  onAddTasksBatch,
  lang,
}) {
  const isMy = lang === "my";
  const [viewMode, setViewMode] = useState("week"); // "today" | "week" | "all"
  const [phaseFilter, setPhaseFilter] = useState("all"); // "all" | 1 | 2 | 3
  const [copied, setCopied] = useState(false);
  const [sentToast, setSentToast] = useState("");

  const profile = state.strategyProfile || DEFAULT_PROFILE;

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

  const completedSet = useMemo(() => new Set(state.completedIds), [state.completedIds]);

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
    const todayPlan = strategy.days[0];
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
          : `Added ${addedCount} item(s) to your Daily Checklist below!`
        : isMy
          ? "ယနေ့အစီအစဉ်များ စာရင်းထဲတွင် ရှိပြီးသားဖြစ်ပါသည်။"
          : "Today's plan is already in your Daily Checklist."
    );
    setTimeout(() => setSentToast(""), 3200);
  };

  const handleCopyStrategy = async () => {
    const text = formatStrategyShareText(strategy, state.studentName, state.examDate, isMy);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // fallback: silent
    }
  };

  const handlePrintStrategy = () => {
    window.print();
  };

  const paceBadge =
    strategy.paceStatus === "relaxed"
      ? {
          cls: "good",
          label: isMy ? "အချိန်အလုံအလောက်ရှိသည် · သက်သောင့်သက်သာ" : "Comfortable Pace · Plenty of Time",
        }
      : strategy.paceStatus === "balanced"
        ? {
            cls: "balanced",
            label: isMy ? "အချိန်ကိုက် မျှတသော အစီအစဉ်" : "On Track · Balanced Daily Pace",
          }
        : {
            cls: "intense",
            label: isMy
              ? `အရှိန်မြှင့်ရန်လိုသည် (တစ်နေ့ ~${strategy.neededDailyHours} နာရီ ခန့်မှန်း)`
              : `Fast Sprint Needed (~${strategy.neededDailyHours} hrs/day recommended)`,
          };

  const visibleDays = useMemo(() => {
    let list = strategy.days;
    if (phaseFilter !== "all") {
      list = list.filter((d) => d.phase === phaseFilter);
    }
    if (viewMode === "today") return list.slice(0, 1);
    if (viewMode === "week") return list.slice(0, 7);
    return list;
  }, [strategy.days, phaseFilter, viewMode]);

  const kindLabel = (kind) => {
    if (kind === "chapter") return isMy ? "သင်ခန်းစာ" : "Chapter";
    if (kind === "center") return isMy ? "လေ့ကျင့်ရေး" : "Practice";
    return isMy ? "စာမေးပွဲ" : "100-Mark Exam";
  };

  // ==================== FREE USER LOCKED TEASER ====================
  if (!isPremium) {
    const previewDay = strategy.days[0];
    return (
      <section className="strategy-shell strategy-locked-card" aria-label="Personal Exam Strategy">
        <div className="strategy-hero">
          <div className="strategy-hero-left">
            <span className="strategy-kicker">
              <Crown size={13} />
              <span>{isMy ? "PREMIUM · ကိုယ်ပိုင် စာမေးပွဲ မဟာဗျူဟာ" : "PREMIUM · PERSONAL EXAM STRATEGY"}</span>
            </span>
            <h2 className="strategy-title">
              {isMy
                ? `${strategy.daysLeft} ရက်အတွင်း ဘာသာ (၆) ခုလုံး ပြီးစီးမည့် ကိုယ်ပိုင်အစီအစဉ်`
                : `Your Personal ${strategy.daysLeft}-Day Plan Across All 6 Subjects`}
            </h2>
            <p className="strategy-sub">
              {isMy
                ? `စာမေးပွဲရန် ${strategy.daysLeft} ရက်ကျန်ရှိပြီး ဘာသာ (၆) ခုမှ မပြီးသေးသော အခန်း ${strategy.remainingChaptersAll} ခန်း ကျန်ရှိနေပါသည်။ သင့်ပန်းတိုင်၊ နေ့စဉ်လေ့လာချိန်နှင့် အားနည်းသော ဘာသာရပ်ပေါ်မူတည်၍ နေ့စဉ်စာလေ့လာရန် ဇယားကို အလိုအလျောက် ဆွဲပေးပါသည်။`
                : `You have ${strategy.daysLeft} days left and ${strategy.remainingChaptersAll} unfinished chapters across all 6 subjects. Unlock your custom day-by-day timetable tailored to your goal, daily hours, and weakest subjects.`}
            </p>
          </div>
          <div className="strategy-hero-metrics">
            <div className="strategy-metric-pill">
              <strong>{strategy.daysLeft}</strong>
              <span>{isMy ? "ရက်ကျန်" : "Days Left"}</span>
            </div>
            <div className="strategy-metric-pill">
              <strong>{strategy.remainingChaptersAll}</strong>
              <span>{isMy ? "ကျန်အခန်း" : "Chapters Left"}</span>
            </div>
            <div className="strategy-metric-pill">
              <strong>{strategy.chaptersPerDay}</strong>
              <span>{isMy ? "အခန်း / နေ့" : "Ch / Day"}</span>
            </div>
          </div>
        </div>

        <div className="strategy-locked-body">
          <div className="strategy-phase-grid">
            {strategy.phases.map((p) => (
              <div key={p.id} className="strategy-phase-box">
                <div className="strategy-phase-top">
                  <span className="strategy-phase-num">{isMy ? p.titleMm : p.titleEn}</span>
                  <span className="strategy-phase-days">
                    {p.days} {isMy ? "ရက်" : "days"}
                  </span>
                </div>
                <div className="strategy-phase-range">{p.range}</div>
                <p className="strategy-phase-desc">{isMy ? p.descMm : p.descEn}</p>
              </div>
            ))}
          </div>

          <div className="strategy-teaser-blur-wrap">
            <div className="strategy-teaser-blurred" aria-hidden="true">
              {previewDay && (
                <div className="strategy-day-card">
                  <div className="strategy-day-head">
                    <strong>
                      {isMy ? `ရက် ၁ · ${previewDay.dateLabel}` : `Day 1 · ${previewDay.dateLabel}`}
                    </strong>
                    <span className="strategy-day-phase">{previewDay.phaseLabel}</span>
                  </div>
                  <div className="strategy-day-items">
                    {previewDay.items.map((it) => (
                      <div key={it.id} className="strategy-day-item">
                        <span className="strategy-subj-tag">{it.shortCode}</span>
                        <span>{isMy ? it.titleMm || it.title : it.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="strategy-lock-overlay">
              <div className="strategy-lock-icon">
                <Lock size={18} />
              </div>
              <div className="strategy-lock-copy">
                <strong>
                  {isMy
                    ? "သင့်အတွက် သီးသန့် နေ့စဉ် စာမေးပွဲပြင်ဆင်မှု ဇယားကို ဖွင့်လှစ်ပါ"
                    : "Unlock Your Personalized Day-by-Day Exam Roadmap"}
                </strong>
                <span>
                  {isMy
                    ? "ဘာသာ (၆) ခု အခန်းအားလုံး · အားနည်းဘာသာ ဦးစားပေးစနစ် · နေ့စဉ်စာရင်းထဲ တိုက်ရိုက်ထည့်နိုင်"
                    : "All 6 subjects balanced daily · Weak-subject priority · 1-tap Checklist & Parent Print"}
                </span>
              </div>
              <button
                id="unlock-exam-strategy-btn"
                type="button"
                className="strategy-unlock-btn"
                onClick={() =>
                  onOpenPremium(
                    isMy
                      ? "ကိုယ်ပိုင် စာမေးပွဲပြင်ဆင်မှု မဟာဗျူဟာ"
                      : "Personal Exam Preparation Strategy"
                  )
                }
              >
                <Crown size={15} />
                <span>{isMy ? "Premium ဖွင့်လှစ်ရန်" : "Unlock with Premium"}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ==================== PREMIUM FULL INTERACTIVE STRATEGY ====================
  return (
    <section className="strategy-shell" aria-label="Personal Exam Preparation Strategy">
      {/* Emerald Header Banner */}
      <div className="strategy-hero">
        <div className="strategy-hero-left">
          <span className="strategy-kicker">
            <Sparkles size={13} />
            <span>
              {isMy
                ? "PREMIUM · သင့်အတွက် သီးသန့် စာမေးပွဲပြင်ဆင်မှု မဟာဗျူဟာ"
                : "PREMIUM · PERSONAL EXAM PREPARATION STRATEGY"}
            </span>
          </span>
          <h2 className="strategy-title">
            {isMy
              ? `${strategy.daysLeft} ရက်အတွင်း ဘာသာ (၆) ခုလုံး ပြီးစီးမည့် ကိုယ်ပိုင်ဇယား`
              : `Your ${strategy.daysLeft}-Day Personal Roadmap (All 6 Subjects)`}
          </h2>
          <div className={`strategy-pace-badge ${paceBadge.cls}`}>
            <Target size={13} />
            <span>{paceBadge.label}</span>
          </div>
        </div>

        <div className="strategy-hero-metrics">
          <div className="strategy-metric-pill">
            <strong>{strategy.daysLeft}</strong>
            <span>{isMy ? "ရက်ကျန်" : "Days Left"}</span>
          </div>
          <div className="strategy-metric-pill">
            <strong>
              {strategy.remainingChaptersAll}/{strategy.totalChaptersAll}
            </strong>
            <span>{isMy ? "ကျန်အခန်း" : "Chapters Left"}</span>
          </div>
          <div className="strategy-metric-pill">
            <strong>{strategy.chaptersPerDay}</strong>
            <span>{isMy ? "အခန်း / နေ့" : "Ch / Day"}</span>
          </div>
        </div>
      </div>

      {/* 3 Quick Personalizer Controls */}
      <div className="strategy-controls">
        <div className="strategy-control-group">
          <label className="strategy-control-label">
            <Target size={13} />
            <span>{isMy ? "၁။ စာမေးပွဲ ပန်းတိုင်" : "1. Target Goal"}</span>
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
            <Clock size={13} />
            <span>{isMy ? "၂။ တစ်နေ့ လေ့လာနိုင်ချိန်" : "2. Study Time / Day"}</span>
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
            <Sparkles size={13} />
            <span>
              {isMy
                ? "၃။ အားနည်းသော ဘာသာရပ်များ ရွေးပါ (အများဆုံး ၃ ခု — ဦးစားပေးစီစဉ်ပေးမည်)"
                : "3. Weakest Subjects (pick up to 3 — prioritized first)"}
            </span>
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
                  <span className="strategy-mini-count">
                    {stat ? `${stat.remainingChapters}` : "0"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3-Phase Roadmap Strip */}
      <div className="strategy-phase-grid">
        {strategy.phases.map((p) => {
          const isSelected = phaseFilter === p.id;
          return (
            <button
              key={p.id}
              type="button"
              className={`strategy-phase-box clickable ${isSelected ? "active" : ""}`}
              onClick={() => setPhaseFilter(isSelected ? "all" : p.id)}
            >
              <div className="strategy-phase-top">
                <span className="strategy-phase-num">{isMy ? p.titleMm : p.titleEn}</span>
                <span className="strategy-phase-days">
                  {p.days} {isMy ? "ရက်" : "days"}
                </span>
              </div>
              <div className="strategy-phase-range">
                <Calendar size={12} />
                <span>{p.range}</span>
              </div>
              <p className="strategy-phase-desc">{isMy ? p.descMm : p.descEn}</p>
            </button>
          );
        })}
      </div>

      {/* Schedule Toolbar */}
      <div className="strategy-toolbar">
        <div className="strategy-view-tabs">
          {[
            { id: "today", en: "Today", my: "ယနေ့" },
            { id: "week", en: "Next 7 Days", my: "လာမည့် ၇ ရက်" },
            { id: "all", en: `Full Plan (${strategy.days.length}d)`, my: `အားလုံး (${strategy.days.length} ရက်)` },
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
              {isMy ? "အဆင့်အားလုံးပြန်ကြည့်ရန်" : "Show all phases"}
            </button>
          )}
        </div>

        <div className="strategy-actions-row">
          <button
            id="send-today-checklist-btn"
            type="button"
            className="strategy-action-btn primary"
            onClick={handleSendTodayToChecklist}
          >
            <ListPlus size={14} />
            <span>{isMy ? "ယနေ့အစီအစဉ် စာရင်းထဲထည့်ရန်" : "Send Today to Checklist"}</span>
          </button>
          <button
            type="button"
            className="strategy-action-btn"
            onClick={handleCopyStrategy}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>
              {copied
                ? isMy
                  ? "ကူးယူပြီး!"
                  : "Copied!"
                : isMy
                  ? "မိဘထံ မျှဝေရန် ကူးယူမည်"
                  : "Copy Plan"}
            </span>
          </button>
          <button
            type="button"
            className="strategy-action-btn"
            onClick={handlePrintStrategy}
          >
            <Printer size={14} />
            <span>{isMy ? "ပရင့်ထုတ်ရန်" : "Print"}</span>
          </button>
        </div>
      </div>

      {sentToast && <div className="strategy-toast">{sentToast}</div>}

      {/* Day-by-Day Schedule Cards */}
      <div className={`strategy-days-list ${viewMode === "all" ? "scrollable" : ""}`}>
        {visibleDays.map((day) => (
          <article
            key={day.dayNum}
            className={`strategy-day-card ${day.isToday ? "is-today" : ""}`}
          >
            <div className="strategy-day-head">
              <div className="strategy-day-title-group">
                <span className="strategy-day-badge">
                  {day.isToday
                    ? isMy
                      ? "ယနေ့ · ရက် ၁"
                      : "TODAY · DAY 1"
                    : isMy
                      ? `ရက် ${day.dayNum}`
                      : `DAY ${day.dayNum}`}
                </span>
                <span className="strategy-day-date">{day.dateLabel}</span>
              </div>
              <span className={`strategy-day-phase phase-${day.phase}`}>{day.phaseLabel}</span>
            </div>

            <div className="strategy-day-items">
              {day.items.map((item) => {
                const done = completedSet.has(item.id);
                const isWeak = (profile.weakSubjects || []).includes(item.subjectId);
                return (
                  <button
                    key={`${day.dayNum}-${item.id}`}
                    type="button"
                    className={`strategy-day-item ${done ? "done" : ""}`}
                    onClick={() => onOpenItem(item)}
                  >
                    <div className="strategy-day-item-left">
                      {done ? (
                        <CheckCircle2 size={16} className="strategy-done-icon" />
                      ) : (
                        <span className="strategy-subj-tag">{item.shortCode}</span>
                      )}
                      <div className="strategy-item-text">
                        <span className="strategy-item-title">
                          {item.code ? `${item.code} · ` : ""}
                          {isMy ? item.titleMm || item.title : item.title}
                        </span>
                        <span className="strategy-item-meta">
                          {isMy ? item.subjectNameMm : item.subjectNameEn} · {kindLabel(item.kind)}
                          {isWeak ? (isMy ? " · ဦးစားပေး" : " · Priority") : ""}
                        </span>
                      </div>
                    </div>
                    <span className="strategy-open-link">
                      <span>{isMy ? "ဖွင့်ရန်" : "Open"}</span>
                      <ArrowRight size={13} />
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="strategy-day-note">{day.focusNote}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
