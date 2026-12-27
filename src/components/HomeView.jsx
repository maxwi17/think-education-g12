import { useState } from "react";
import { ArrowRight, Calendar, Check, Pencil, X } from "lucide-react";
import { ALL_ITEMS, ITEMS_BY_ID, SUBJECTS, getSubjectItems } from "../data/curriculum";
import { SubjectIcon } from "./SubjectIcon";

const SHORT_SUBTITLES = {
  physics: {
    en: "Mechanics, Waves & Circuits",
    my: "ရွေ့လျားမှု၊ လှိုင်းနှင့် လျှပ်စစ်",
  },
  chemistry: {
    en: "Bonding, Equilibrium & Organic",
    my: "ဓာတ်ပေါင်း၊ ညီမျှခြင်းနှင့် အော်ဂဲနစ်",
  },
  mathematics: {
    en: "Calculus, Vectors & Matrices",
    my: "ကဲကုလ၊ ဗက်တာနှင့် မက်ထရစ်",
  },
  biology: {
    en: "Genetics, Plants & Physiology",
    my: "မျိုးဗီဇ၊ အပင်နှင့် ဇီဝကမ္မဗေဒ",
  },
  english: {
    en: "12 Units, Grammar & Writing",
    my: "သင်ခန်းစာ ၁၂ ခု၊ သဒ္ဒါနှင့် အရေးအသား",
  },
  myanmar: {
    en: "Prose, Poetry, Drama & Essays",
    my: "စကားပြေ၊ ကဗျာ၊ ပြဇာတ်နှင့် စာစီစာကုံး",
  },
};

function computeDaysLeft(dateStr) {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function formatShortExamDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function HomeView({
  state,
  streakState,
  onSelectSubject,
  onOpenItem,
  onUpdateExamDate,
  lang,
  t,
}) {
  const [editingDate, setEditingDate] = useState(false);
  const [draftDate, setDraftDate] = useState(state.examDate);
  const isMy = lang === "my";

  const completedSet = new Set(state.completedIds);
  const totalItems = ALL_ITEMS.length;
  const totalCompleted = ALL_ITEMS.filter((item) => completedSet.has(item.id)).length;
  const overallPct = totalItems > 0 ? Math.round((totalCompleted / totalItems) * 100) : 0;

  const daysLeft = computeDaysLeft(state.examDate);
  const currentStreak = streakState?.currentStreak ?? 0;

  const lastItem = state.recentIds.length > 0 ? ITEMS_BY_ID[state.recentIds[0]] : null;
  const suggestedItem = lastItem || ITEMS_BY_ID["phy-ch1"];

  const handleSaveDate = (e) => {
    e.preventDefault();
    if (draftDate) {
      onUpdateExamDate(draftDate);
    }
    setEditingDate(false);
  };

  const continueSubjectName = suggestedItem
    ? isMy
      ? suggestedItem.subjectNameMm
      : suggestedItem.subjectNameEn
    : "";

  const streakText =
    currentStreak > 0
      ? isMy
        ? `${currentStreak} ရက်ဆက်တိုက်`
        : `${currentStreak}-day streak`
      : isMy
        ? "ဒီနေ့ စတင်ပါ"
        : "Day 1 ready";

  return (
    <div className="page-container quiet-home-container">
      {/* Top: Full-Width Green Final Exam Countdown Banner */}
      <section className="desk-countdown-card desk-countdown-full" aria-label="Final exam countdown">
        <div className="desk-countdown-left">
          <span className="desk-focus-kicker">
            <Calendar size={12} />
            <span>{isMy ? "နောက်ဆုံးစာမေးပွဲရန်" : "FINAL EXAM COUNTDOWN"}</span>
          </span>

          {daysLeft !== null && daysLeft >= 0 ? (
            <div className="desk-countdown-num-row">
              <strong className="desk-countdown-num">{daysLeft}</strong>
              <span className="desk-countdown-unit">
                {isMy ? "ရက်ကျန်" : "days left"}
              </span>
            </div>
          ) : (
            <div className="desk-countdown-unit" style={{ fontWeight: 700 }}>
              {t.examPassed}
            </div>
          )}
        </div>

        <div className="desk-countdown-right">
          {editingDate ? (
            <form className="desk-date-form" onSubmit={handleSaveDate}>
              <input
                id="exam-date-input"
                type="date"
                className="desk-date-input"
                value={draftDate}
                onChange={(e) => setDraftDate(e.target.value)}
                aria-label={t.targetExamLabel}
              />
              <button
                id="save-exam-date-btn"
                type="submit"
                className="desk-date-action save"
                aria-label={t.save}
              >
                <Check size={14} />
              </button>
              <button
                type="button"
                className="desk-date-action"
                onClick={() => setEditingDate(false)}
                aria-label="Cancel"
              >
                <X size={14} />
              </button>
            </form>
          ) : (
            <>
              <div className="desk-countdown-meta">
                <span>{formatShortExamDate(state.examDate)}</span>
                <span className="desk-lime-dot" aria-hidden="true" />
                <span>{streakText}</span>
              </div>

              <button
                id="edit-exam-date-btn"
                className="desk-edit-date-btn"
                onClick={() => {
                  setDraftDate(state.examDate);
                  setEditingDate(true);
                }}
                title={t.editDate}
                aria-label={t.editDate}
              >
                <Pencil size={12} />
                <span>{isMy ? "ရက်ပြောင်းရန်" : "Edit date"}</span>
              </button>
            </>
          )}
        </div>
      </section>

      {/* Center: Six Grade 12 Subjects */}
      <section aria-label="Six Grade 12 subjects">
        <div className="quiet-subjects-grid">
          {SUBJECTS.map((subject) => {
            const items = getSubjectItems(subject.id);
            const chaptersDone = subject.chapters.filter((ch) => completedSet.has(ch.id)).length;
            const totalDone = items.filter((i) => completedSet.has(i.id)).length;
            const pct = items.length > 0 ? Math.round((totalDone / items.length) * 100) : 0;

            const shortSub =
              SHORT_SUBTITLES[subject.id]?.[isMy ? "my" : "en"] ||
              (isMy ? subject.taglineMm : subject.taglineEn);
            const progressCount = isMy
              ? `${chaptersDone}/${subject.chapters.length} ခန်း`
              : `${chaptersDone} of ${subject.chapters.length} chapters`;

            return (
              <button
                key={subject.id}
                id={`subject-card-${subject.id}`}
                className="quiet-subject-card"
                onClick={() => onSelectSubject(subject.id)}
              >
                <div className="quiet-subject-top">
                  <div className="quiet-subject-icon">
                    <SubjectIcon subjectId={subject.id} size={28} />
                  </div>
                  <span className="quiet-subject-count">{progressCount}</span>
                </div>

                <div className="quiet-subject-body">
                  <h2 className="quiet-subject-title">
                    {isMy ? subject.nameMm : subject.nameEn}
                  </h2>
                  <p className="quiet-subject-sub">{shortSub}</p>
                </div>

                <div className="quiet-progress-row">
                  <div className="quiet-progress-track">
                    <div
                      className="quiet-progress-fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="quiet-progress-pct">{pct}%</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom: Continue Studying & Overall Progress Box */}
      <section className="desk-bottom-progress" aria-label="Continue studying and overall progress">
        <button
          id="continue-studying-btn"
          className="desk-focus-card desk-focus-bottom"
          onClick={() => suggestedItem && onOpenItem(suggestedItem)}
        >
          <div className="desk-focus-left">
            <span className="desk-focus-kicker">
              {lastItem
                ? isMy
                  ? "ဆက်လက်လေ့လာရန်"
                  : "CONTINUE STUDYING"
                : isMy
                  ? "စတင်လေ့လာရန်"
                  : "START STUDYING"}
            </span>
            <div className="desk-focus-title">
              {suggestedItem
                ? `${continueSubjectName} · ${suggestedItem.code}`
                : t.brandTitle}
            </div>
            {suggestedItem && (
              <div className="desk-focus-sub">{suggestedItem.title}</div>
            )}
          </div>

          <div className="desk-focus-right">
            <div className="desk-overall-pill">
              <div className="desk-overall-meta">
                <span>{isMy ? "စုစုပေါင်း" : "Overall"}</span>
                <strong>{overallPct}%</strong>
              </div>
              <div className="quiet-progress-track" style={{ width: "110px" }}>
                <div className="quiet-progress-fill" style={{ width: `${overallPct}%` }} />
              </div>
            </div>

            <span className="desk-focus-cta">
              <span>{lastItem ? (isMy ? "ဆက်ဖတ်မည်" : "Resume") : isMy ? "စတင်မည်" : "Open"}</span>
              <ArrowRight size={15} strokeWidth={2} />
            </span>
          </div>
        </button>
      </section>
    </div>
  );
}
