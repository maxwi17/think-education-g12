import { useState } from "react";
import { ArrowRight, Check, X } from "lucide-react";
import { ITEMS_BY_ID, SUBJECTS, getSubjectItems } from "../data/curriculum";
import { SubjectIcon } from "./SubjectIcon";

function computeDaysLeft(dateStr) {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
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

  const continueLabel = suggestedItem
    ? lastItem
      ? isMy
        ? `ဆက်ဖတ်ရန် · ${continueSubjectName} ${suggestedItem.code}`
        : `Continue ${continueSubjectName} ${suggestedItem.code}`
      : isMy
        ? `စတင်လေ့လာရန် · ${continueSubjectName} ${suggestedItem.code}`
        : `Start ${continueSubjectName} ${suggestedItem.code}`
    : "";

  const countdownText =
    daysLeft !== null && daysLeft >= 0
      ? isMy
        ? `စာမေးပွဲရန် ${daysLeft} ရက်`
        : `${daysLeft} days to exam`
      : t.examPassed;

  const streakText =
    currentStreak > 0
      ? isMy
        ? `${currentStreak} ရက်ဆက်တိုက်`
        : `${currentStreak}-day streak`
      : isMy
        ? "ဒီနေ့ စတင်ပါ"
        : "Start Day 1";

  return (
    <div className="page-container quiet-home-container">
      {/* Ultra-slim single-line study strip */}
      <section className="desk-strip" aria-label="Study status">
        {suggestedItem ? (
          <button
            id="continue-studying-btn"
            className="desk-continue-btn"
            onClick={() => onOpenItem(suggestedItem)}
          >
            <span>{continueLabel}</span>
            <ArrowRight size={15} strokeWidth={2} />
          </button>
        ) : (
          <span className="desk-continue-btn" style={{ cursor: "default" }}>
            {t.brandTitle}
          </span>
        )}

        <div className="desk-status-right">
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
            <button
              id="edit-exam-date-btn"
              className="desk-status-link"
              onClick={() => {
                setDraftDate(state.examDate);
                setEditingDate(true);
              }}
              title={t.editDate}
            >
              {countdownText}
            </button>
          )}

          <span className="desk-lime-dot" aria-hidden="true" />
          <span className="desk-streak-text">{streakText}</span>
        </div>
      </section>

      {/* Six Grade 12 Subjects — Immediate, Airy, Distraction-Free */}
      <section aria-label="Six Grade 12 subjects">
        <div className="quiet-subjects-grid">
          {SUBJECTS.map((subject) => {
            const items = getSubjectItems(subject.id);
            const chaptersDone = subject.chapters.filter((ch) => completedSet.has(ch.id)).length;
            const totalDone = items.filter((i) => completedSet.has(i.id)).length;
            const pct = items.length > 0 ? Math.round((totalDone / items.length) * 100) : 0;

            const shortTagline = (isMy ? subject.taglineMm : subject.taglineEn)
              .split("·")[0]
              .trim();
            const progressCount = isMy
              ? `${chaptersDone}/${subject.chapters.length} ခန်း`
              : `Ch. ${chaptersDone} of ${subject.chapters.length}`;

            return (
              <button
                key={subject.id}
                id={`subject-card-${subject.id}`}
                className="quiet-subject-card"
                onClick={() => onSelectSubject(subject.id)}
              >
                <div className="quiet-subject-icon">
                  <SubjectIcon subjectId={subject.id} size={27} />
                </div>

                <div className="quiet-subject-body">
                  <h2 className="quiet-subject-title">
                    {isMy ? subject.nameMm : subject.nameEn}
                  </h2>
                  <p className="quiet-subject-sub">
                    {shortTagline} · {progressCount}
                  </p>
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
    </div>
  );
}
