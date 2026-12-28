import { useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  Bookmark,
  CheckCircle2,
  Circle,
  Clock,
  Crown,
  FileCheck2,
  Sparkles,
} from "lucide-react";
import { ALL_ITEMS, SUBJECTS } from "../data/curriculum";
import { SubjectIcon } from "./SubjectIcon";

const LEVELS = ["All", "Past Paper", "Foundation", "Mastery", "Distinction"];

const MM_DIGIT_MAP = { "၀": "0", "၁": "1", "၂": "2", "၃": "3", "၄": "4", "၅": "5", "၆": "6", "၇": "7", "၈": "8", "၉": "9" };

function getShortPaperBadge(exam) {
  if (exam.level?.includes("Past") || exam.level?.includes("Official") || exam.code?.includes("2024")) {
    return "2024";
  }
  const normalized = (exam.code || exam.title || "").replace(/[၀-၉]/g, (d) => MM_DIGIT_MAP[d] || d);
  const m = normalized.match(/(\d+)/);
  if (m) return `M${Number(m[1])}`;
  return "EX";
}

function getLevelInfo(level, isMy) {
  if (!level) return null;
  if (level.includes("Official") || level.includes("Past") || level.includes("Practice")) {
    return { cls: "past", label: isMy ? "မေးခွန်းဟောင်း" : "Past Paper" };
  }
  if (level === "Distinction") {
    return { cls: "distinction", label: isMy ? "ဂုဏ်ထူး" : "Distinction" };
  }
  if (level.includes("Mastery") && level.includes("Distinction")) {
    return { cls: "high", label: isMy ? "ကျွမ်းကျင်–ဂုဏ်ထူး" : "Mastery–Distinction" };
  }
  if (level.includes("Mastery")) {
    return { cls: "mastery", label: isMy ? "ကျွမ်းကျင်" : "Mastery" };
  }
  if (level.includes("Foundation")) {
    return { cls: "foundation", label: isMy ? "အခြေခံ" : "Foundation" };
  }
  return { cls: "neutral", label: level };
}

export function ExamHallView({
  state,
  isPremium,
  onOpenPremium,
  onOpenItem,
  onToggleComplete,
  onToggleBookmark,
  onSaveScore,
  lang,
  t,
}) {
  const isMy = lang === "my";
  // Default to first subject ("physics") so students immediately see 1 clean subject list (8 papers) instead of a 44-card wall
  const [subjectFilter, setSubjectFilter] = useState("physics");
  const [levelFilter, setLevelFilter] = useState("All");
  const [editingScoreId, setEditingScoreId] = useState(null);
  const [scoreInput, setScoreInput] = useState("");

  const allExams = useMemo(() => ALL_ITEMS.filter((i) => i.kind === "exam"), []);
  const completedSet = useMemo(() => new Set(state.completedIds), [state.completedIds]);
  const bookmarkedSet = useMemo(() => new Set(state.bookmarkedIds), [state.bookmarkedIds]);

  const groupedSubjects = useMemo(() => {
    const matchesLevel = (exam) => {
      if (levelFilter === "All") return true;
      if (levelFilter === "Past Paper") {
        return (
          exam.level?.includes("Past") ||
          exam.level?.includes("Practice") ||
          exam.level?.includes("Official")
        );
      }
      return exam.level?.includes(levelFilter);
    };
    const targetSubjects =
      subjectFilter === "all" ? SUBJECTS : SUBJECTS.filter((s) => s.id === subjectFilter);
    return targetSubjects
      .map((subj) => {
        const exams = allExams.filter((ex) => ex.subjectId === subj.id && matchesLevel(ex));
        return { subject: subj, exams };
      })
      .filter((g) => g.exams.length > 0);
  }, [allExams, subjectFilter, levelFilter]);

  const scores = Object.values(state.examScores).map((s) => s.score);
  const avgScore =
    scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const distinctions = scores.filter((s) => s >= 80).length;

  const commitScore = (examId) => {
    const num = Number(scoreInput);
    if (!Number.isNaN(num) && num >= 0 && num <= 100) {
      onSaveScore(examId, Math.round(num));
    }
    setEditingScoreId(null);
    setScoreInput("");
  };

  if (!isPremium) {
    return (
      <div className="page-container">
        <section className="revision-gate-card">
          <div className="revision-gate-top">
            <span className="premium-pill">
              <Crown size={14} />
              <span>
                {isMy ? "THINK EDUCATION PREMIUM စာမေးပွဲခန်းမ" : "THINK EDUCATION PREMIUM EXAM HALL"}
              </span>
            </span>
            <h1>
              {isMy
                ? "တက္ကသိုလ်ဝင်တန်း အစမ်းစာမေးပွဲ ခန်းမ (စာမေးပွဲ ၄၄ စုံ)"
                : "Matriculation Exam Hall (44 Full 100-Mark Exams)"}
            </h1>
            <p className="gate-lead">
              {isMy
                ? "ဘာသာရပ် (၆) ခုလုံး၏ သင်ခန်းစာအခန်းများ၊ ဖော်မြူလာ၊ ခက်ဆစ်နှင့် လေ့ကျင့်ရေးစင်တာအားလုံးကို ကိုယ်တိုင် အခမဲ့ လေ့လာနိုင်ပါသည်။ အမှတ် ၁၀၀ ပြည့် အစမ်းစာမေးပွဲ (၄၄) စုံ ဖြေဆိုရန်နှင့် ရမှတ်မှတ်တမ်း ထိန်းသိမ်းရန် Premium ကို ဖွင့်လှစ်ပါ။"
                : "All chapters, textbook units, formulas, ခက်ဆစ်, and practice centers across all 6 subjects are 100% free to learn by yourself. Upgrade to Think Education Premium to sit all 44 full 100-mark timed exams and track your Distinction (80+) readiness."}
            </p>
          </div>

          <div className="gate-preview-grid">
            <div className="gate-feature-card">
              <div className="gate-icon">
                <FileCheck2 size={20} />
              </div>
              <h3>{isMy ? "အမှတ် ၁၀၀ ပြည့် စာမေးပွဲ (၄၄) စုံ" : "44 Full 100-Mark Exam Papers"}</h3>
              <p>
                {isMy
                  ? "ရူပဗေဒ၊ ဓာတုဗေဒ၊ သင်္ချာ၊ ဇီဝဗေဒ၊ အင်္ဂလိပ်စာနှင့် မြန်မာစာ ဘာသာရပ်တိုင်းအတွက် စာမေးပွဲ (၇–၈) စုံစီ အပြည့်အစုံ ပါဝင်ပါသည်။"
                  : "7 to 8 complete exam papers for every subject — Physics, Chemistry, Mathematics, Biology, English, and Myanmar."}
              </p>
            </div>
            <div className="gate-feature-card">
              <div className="gate-icon">
                <Sparkles size={20} />
              </div>
              <h3>
                {isMy ? "၂၀၂၅–၂၀၂၆ စာမေးပွဲပုံစံ ခန့်မှန်းမေးခွန်းများ" : "2025–2026 Exam-Format Predictions"}
              </h3>
              <p>
                {isMy
                  ? "နောက်ဆုံးထွက် တက္ကသိုလ်ဝင်တန်း မေးခွန်းပုံစံ၊ အမှတ်ပေးစည်းမျဉ်းနှင့် ဂုဏ်ထူးအဆင့် မေးခွန်းများဖြင့် အချိန်ကိုက် လေ့ကျင့်ပါ။"
                  : "Practice real matriculation exam structure, marking schemes, and Distinction-level questions with built-in timers."}
              </p>
            </div>
            <div className="gate-feature-card">
              <div className="gate-icon">
                <Award size={20} />
              </div>
              <h3>{isMy ? "ရမှတ်နှင့် ဂုဏ်ထူး (၈၀+) တိုင်းတာမှု" : "Score & Distinction (80+) Analytics"}</h3>
              <p>
                {isMy
                  ? "စာမေးပွဲတိုင်း၏ ရမှတ်ကို သိမ်းဆည်းပြီး ပျမ်းမျှရမှတ်၊ ဂုဏ်ထူးအရေအတွက်နှင့် မိဘပြရန် မှတ်တမ်းတွင် အလိုအလျောက် ပြသပေးပါသည်။"
                  : "Record your score for every paper, track your subject averages and Distinctions, and auto-sync to your Progress Report Card."}
              </p>
            </div>
          </div>

          <div className="gate-cta-row">
            <button
              type="button"
              className="btn-emerald-lg"
              onClick={() =>
                onOpenPremium(
                  isMy
                    ? "အစမ်းစာမေးပွဲ ခန်းမ (စာမေးပွဲ ၄၄ စုံ)"
                    : "Matriculation Exam Hall (44 Full Exams)"
                )
              }
            >
              <Crown size={17} />
              <span>
                {isMy ? "Think Education Premium ဖွင့်မည် / စမ်းသပ်မည်" : "Unlock or Try Think Education Premium"}
              </span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page-container eh-page">
      {/* Compact Quiet Summary Strip */}
      <section className="eh-summary-bar" aria-label="Exam statistics">
        <div className="eh-summary-title-group">
          <h1 className="eh-title">{t.examHallTitle}</h1>
          <span className="eh-format-note">
            <Clock size={13} />
            <span>{isMy ? "စာမေးပွဲတိုင်း · အမှတ် ၁၀၀ · ၃ နာရီ" : "Every paper · 100 Marks · 3 Hours"}</span>
          </span>
        </div>

        <div className="eh-metrics-inline">
          <div className="eh-metric">
            <strong>
              {scores.length}/{allExams.length}
            </strong>
            <span>{t.examsRecorded}</span>
          </div>
          <span className="eh-metric-sep" aria-hidden="true" />
          <div className="eh-metric">
            <strong>{avgScore !== null ? `${avgScore}%` : "—"}</strong>
            <span>{t.avgScore}</span>
          </div>
          <span className="eh-metric-sep" aria-hidden="true" />
          <div className="eh-metric">
            <strong>{distinctions}</strong>
            <span>{t.distinctions}</span>
          </div>
        </div>
      </section>

      {/* Clean Subject Tabs + Compact Level Filter */}
      <div className="eh-controls-bar">
        <div className="eh-subject-tabs" role="tablist" aria-label="Filter exams by subject">
          {SUBJECTS.map((s) => {
            const count = allExams.filter((ex) => ex.subjectId === s.id).length;
            const active = subjectFilter === s.id;
            return (
              <button
                key={s.id}
                role="tab"
                aria-selected={active}
                className={`eh-subj-tab ${active ? "active" : ""}`}
                onClick={() => setSubjectFilter(s.id)}
              >
                <span>{isMy ? s.nameMm : s.nameEn}</span>
                <span className="eh-tab-count">{count}</span>
              </button>
            );
          })}
          <button
            role="tab"
            aria-selected={subjectFilter === "all"}
            className={`eh-subj-tab ${subjectFilter === "all" ? "active" : ""}`}
            onClick={() => setSubjectFilter("all")}
          >
            <span>{t.allSubjects}</span>
            <span className="eh-tab-count">{allExams.length}</span>
          </button>
        </div>

        <div className="eh-level-select-wrap">
          <label htmlFor="eh-level-select" className="eh-level-label">
            {isMy ? "အဆင့်:" : "Level:"}
          </label>
          <select
            id="eh-level-select"
            className="eh-level-select"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
          >
            {LEVELS.map((lvl) => {
              const lvlLabel =
                lvl === "All"
                  ? t.allLevels
                  : isMy
                    ? {
                        "Past Paper": "မေးခွန်းဟောင်း",
                        Foundation: "အခြေခံ",
                        Mastery: "အလယ်အလတ်",
                        Distinction: "ဂုဏ်ထူးအဆင့်",
                      }[lvl] || lvl
                    : lvl;
              return (
                <option key={lvl} value={lvl}>
                  {lvlLabel}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* Grouped Clean Exam List */}
      {groupedSubjects.length === 0 ? (
        <div className="eh-empty-box">
          <p>
            {isMy
              ? "ဤအဆင့်အတွက် စာမေးပွဲမရှိပါ။ အဆင့်အားလုံးသို့ ပြန်ပြောင်းကြည့်ပါ။"
              : "No exam papers match this level filter. Switch Level back to All Levels."}
          </p>
          <button type="button" className="secondary-btn" onClick={() => setLevelFilter("All")}>
            {t.allLevels}
          </button>
        </div>
      ) : (
        <div className="eh-groups-stack">
          {groupedSubjects.map(({ subject, exams }) => {
            const doneCount = exams.filter((ex) => completedSet.has(ex.id)).length;
            return (
              <section key={subject.id} className="eh-group-card">
                <header className="eh-group-head">
                  <div className="eh-group-head-left">
                    <span className="eh-group-icon">
                      <SubjectIcon subjectId={subject.id} size={18} />
                    </span>
                    <div>
                      <h2 className="eh-group-title">{isMy ? subject.nameMm : subject.nameEn}</h2>
                      <span className="eh-group-sub">
                        {isMy
                          ? `စာမေးပွဲ ${exams.length} စုံ · ပြီးစီးပြီး ${doneCount}/${exams.length}`
                          : `${exams.length} Papers · ${doneCount} of ${exams.length} completed`}
                      </span>
                    </div>
                  </div>
                </header>

                <div className="eh-rows-list">
                  {exams.map((exam) => {
                    const isDone = completedSet.has(exam.id);
                    const isSaved = bookmarkedSet.has(exam.id);
                    const savedScore = state.examScores[exam.id];
                    const lvl = getLevelInfo(exam.level, isMy);
                    const badge = getShortPaperBadge(exam);

                    return (
                      <div key={exam.id} className={`eh-row ${isDone ? "is-done" : ""}`}>
                        {/* Col 1: Paper Code Badge */}
                        <span className={`eh-paper-badge ${lvl?.cls === "past" ? "past" : ""}`}>
                          {badge}
                        </span>

                        {/* Col 2: Paper Title & Quiet Level Tag */}
                        <button
                          type="button"
                          className="eh-row-main"
                          onClick={() => onOpenItem(exam)}
                        >
                          <span className="eh-row-title">{exam.title}</span>
                          {lvl && <span className={`eh-lvl-pill ${lvl.cls}`}>{lvl.label}</span>}
                        </button>

                        {/* Col 3: Score Pill / Inline Input */}
                        <div className="eh-row-score">
                          {editingScoreId === exam.id ? (
                            <form
                              className="eh-score-form"
                              onSubmit={(e) => {
                                e.preventDefault();
                                commitScore(exam.id);
                              }}
                            >
                              <input
                                type="number"
                                min={0}
                                max={100}
                                autoFocus
                                className="eh-score-input"
                                placeholder="0–100"
                                value={scoreInput}
                                onChange={(e) => setScoreInput(e.target.value)}
                              />
                              <button type="submit" className="eh-score-save-btn">
                                {t.save}
                              </button>
                            </form>
                          ) : savedScore ? (
                            <button
                              type="button"
                              className={`eh-score-pill ${savedScore.score >= 80 ? "distinction" : ""}`}
                              onClick={() => {
                                setEditingScoreId(exam.id);
                                setScoreInput(String(savedScore.score));
                              }}
                              title="Update score"
                            >
                              {savedScore.score}/100{savedScore.score >= 80 ? " ★" : ""}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="eh-add-score-btn"
                              onClick={() => {
                                setEditingScoreId(exam.id);
                                setScoreInput("");
                              }}
                            >
                              + {isMy ? "ရမှတ်" : "Score"}
                            </button>
                          )}
                        </div>

                        {/* Col 4: Subtle Save/Done + Clean Start Button */}
                        <div className="eh-row-actions">
                          <button
                            type="button"
                            className={`eh-icon-btn ${isSaved ? "active-bookmark" : ""}`}
                            onClick={() => onToggleBookmark(exam.id)}
                            aria-label={t.bookmark}
                            title={t.bookmark}
                          >
                            <Bookmark size={15} fill={isSaved ? "currentColor" : "none"} />
                          </button>
                          <button
                            type="button"
                            className={`eh-icon-btn ${isDone ? "active-done" : ""}`}
                            onClick={() => onToggleComplete(exam.id)}
                            aria-label={t.markDone}
                            title={t.markDone}
                          >
                            {isDone ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                          </button>
                          <button
                            type="button"
                            className="eh-start-btn"
                            onClick={() => onOpenItem(exam)}
                          >
                            <span>{isMy ? "စဖြေရန်" : "Start"}</span>
                            <ArrowRight size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

