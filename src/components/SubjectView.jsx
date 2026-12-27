import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Circle,
  Crown,
  FileCheck2,
  Layers,
  Search,
  StickyNote,
} from "lucide-react";
import { getSubjectItems } from "../data/curriculum";
import { SubjectIcon } from "./SubjectIcon";

const MYANMAR_GROUPS = ["All", "Foundation", "Prose", "Poems", "Drama", "Writing"];

const MYANMAR_GROUP_LABELS = {
  All: { en: "All", my: "အားလုံး" },
  Foundation: { en: "Foundation", my: "အခြေခံ" },
  Prose: { en: "Prose", my: "စကားပြေ" },
  Poems: { en: "Poems", my: "ကဗျာ" },
  Drama: { en: "Drama", my: "ပြဇာတ်" },
  Writing: { en: "Writing", my: "အရေးအသား" },
};

export function SubjectView({
  subject,
  state,
  onBack,
  onOpenItem,
  onToggleComplete,
  onToggleBookmark,
  onOpenPremium,
  lang,
  t,
}) {
  const isMy = lang === "my";
  const isPremium = state.plan === "premium";
  const [activeSubTab, setActiveSubTab] = useState("chapter");
  const [query, setQuery] = useState("");
  const [myanmarGroup, setMyanmarGroup] = useState("All");

  const completedSet = useMemo(() => new Set(state.completedIds), [state.completedIds]);
  const bookmarkedSet = useMemo(() => new Set(state.bookmarkedIds), [state.bookmarkedIds]);

  const allSubjectItems = useMemo(() => getSubjectItems(subject.id), [subject.id]);
  const doneCount = allSubjectItems.filter((i) => completedSet.has(i.id)).length;
  const pct = allSubjectItems.length > 0 ? Math.round((doneCount / allSubjectItems.length) * 100) : 0;

  const currentList = useMemo(() => {
    let list = allSubjectItems.filter((item) => item.kind === activeSubTab);
    if (subject.id === "myanmar" && activeSubTab === "chapter" && myanmarGroup !== "All") {
      list = list.filter((item) => item.group === myanmarGroup);
    }
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.code.toLowerCase().includes(q)
      );
    }
    return list;
  }, [allSubjectItems, activeSubTab, subject.id, myanmarGroup, query]);

  return (
    <div className="page-container">
      <div className="back-row">
        <button id="back-to-subjects-btn" className="quiet-back-link" onClick={onBack}>
          <ArrowLeft size={15} />
          <span>{t.backToHome}</span>
        </button>
      </div>

      {/* Subject Banner */}
      <section className="surface-card subject-banner quiet-subject-banner">
        <div className="subject-banner-left">
          <div className="quiet-subject-icon" style={{ marginBottom: 0 }}>
            <SubjectIcon subjectId={subject.id} size={28} />
          </div>
          <div>
            <h1 className="section-heading" style={{ fontSize: "24px" }}>
              {lang === "my" ? subject.nameMm : subject.nameEn}
            </h1>
            <p className="section-sub">
              {lang === "my" ? subject.taglineMm : subject.taglineEn}
            </p>
          </div>
        </div>

        <div className="subject-banner-stats">
          <div className="progress-row-meta">
            <span>{t.completedOf(doneCount, allSubjectItems.length)}</span>
            <strong>{pct}%</strong>
          </div>
          <div className="quiet-progress-track">
            <div
              className="quiet-progress-fill"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Tabs + Local Search */}
      <div className="controls-bar">
        <div className="segmented-tabs" role="tablist">
          <button
            role="tab"
            aria-selected={activeSubTab === "chapter"}
            className={`segmented-tab ${activeSubTab === "chapter" ? "active" : ""}`}
            onClick={() => setActiveSubTab("chapter")}
          >
            <BookOpen size={15} />
            <span>
              {lang === "my" ? subject.chaptersLabelMm : subject.chaptersLabelEn} ({subject.chapters.length})
            </span>
          </button>

          {subject.centers.length > 0 && (
            <button
              role="tab"
              aria-selected={activeSubTab === "center"}
              className={`segmented-tab ${activeSubTab === "center" ? "active" : ""}`}
              onClick={() => setActiveSubTab("center")}
            >
              <Layers size={15} />
              <span>
                {t.centers} ({subject.centers.length})
              </span>
            </button>
          )}

          <button
            role="tab"
            aria-selected={activeSubTab === "exam"}
            className={`segmented-tab ${activeSubTab === "exam" ? "active" : ""}`}
            onClick={() => setActiveSubTab("exam")}
          >
            <FileCheck2 size={15} />
            <span>
              {t.exams} ({subject.exams.length})
            </span>
            {!isPremium && <span className="nav-pro-tag">PRO</span>}
          </button>
        </div>

        <div className="filter-input-wrap">
          <Search size={15} className="filter-input-icon" />
          <input
            type="search"
            className="filter-input"
            placeholder={t.filterLessons}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Physics helpful note */}
      {subject.id === "physics" && activeSubTab === "chapter" && (
        <p className="section-sub" style={{ marginBottom: "18px" }}>
          {t.physicsCentersHint}
        </p>
      )}

      {/* Premium Exam Hall notice inside Subject Exams tab when Free */}
      {activeSubTab === "exam" && !isPremium && (
        <div
          className="surface-card"
          style={{
            padding: "16px 20px",
            marginBottom: "18px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            borderColor: "var(--accent-primary)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flex: "1 1 260px" }}>
            <span className="nav-pro-tag" style={{ fontSize: "11px", padding: "3px 8px" }}>
              PREMIUM
            </span>
            <span style={{ fontSize: "14px", color: "var(--text-primary)", fontWeight: 500 }}>
              {isMy
                ? "သင်ခန်းစာနှင့် လေ့ကျင့်ရေးစင်တာအားလုံး အခမဲ့ဖြစ်ပါသည်။ အမှတ် ၁၀၀ ပြည့် အစမ်းစာမေးပွဲများ ဖြေဆိုရန် Premium ဖွင့်လှစ်ပါ။"
                : "All chapters and practice centers are 100% free. Unlock Think Education Premium to sit full 100-mark exam papers."}
            </span>
          </div>
          {onOpenPremium && (
            <button
              type="button"
              className="btn-emerald"
              onClick={() =>
                onOpenPremium(
                  isMy ? "အစမ်းစာမေးပွဲ ခန်းမ (စာမေးပွဲ ၄၄ စုံ)" : "Matriculation Exam Hall (44 Full Exams)"
                )
              }
            >
              <Crown size={14} />
              <span>{isMy ? "Premium ဖွင့်မည် / စမ်းသပ်မည်" : "Unlock / Try Premium"}</span>
            </button>
          )}
        </div>
      )}

      {/* Myanmar Lesson Group Filters */}
      {subject.id === "myanmar" && activeSubTab === "chapter" && (
        <div className="pill-filters">
          {MYANMAR_GROUPS.map((grp) => (
            <button
              key={grp}
              className={`pill-filter-btn ${myanmarGroup === grp ? "active" : ""}`}
              onClick={() => setMyanmarGroup(grp)}
            >
              {MYANMAR_GROUP_LABELS[grp]?.[isMy ? "my" : "en"] || grp}
            </button>
          ))}
        </div>
      )}

      {/* Items Grid */}
      {currentList.length === 0 ? (
        <div className="surface-card empty-state">
          <p>{isMy ? "ကိုက်ညီသော သင်ခန်းစာ မတွေ့ပါ။" : "No matching lessons found."}</p>
        </div>
      ) : (
        <div className="items-grid">
          {currentList.map((item) => {
            const isDone = completedSet.has(item.id);
            const isSaved = bookmarkedSet.has(item.id);
            const hasNote = Boolean(state.notes[item.id]?.text?.trim());
            const examScore = state.examScores[item.id];
            const isLockedExam = item.kind === "exam" && !isPremium;

            return (
              <article
                key={item.id}
                className={`surface-card item-card ${isDone ? "completed" : ""}`}
              >
                <div className="item-card-header">
                  <div className="item-card-meta-row">
                    <span className="item-code">{item.code}</span>
                    {isLockedExam && <span className="nav-pro-tag">PRO</span>}
                    {item.level && (
                      <span
                        className={`level-tag ${
                          item.level.includes("Official") || item.level.includes("Past")
                            ? "official"
                            : item.level === "Distinction"
                            ? "distinction"
                            : ""
                        }`}
                      >
                        {item.level}
                      </span>
                    )}
                    {examScore && (
                      <span className="score-pill">
                        {examScore.score}/100{examScore.score >= 80 ? ` · ${t.distinctionBadge}` : ""}
                      </span>
                    )}
                  </div>

                  <div className="item-card-actions">
                    <button
                      className={`mini-icon-btn ${isSaved ? "active-bookmark" : ""}`}
                      onClick={() => onToggleBookmark(item.id)}
                      aria-label={isSaved ? t.bookmarked : t.bookmark}
                      title={isSaved ? t.bookmarked : t.bookmark}
                    >
                      <Bookmark size={16} fill={isSaved ? "currentColor" : "none"} />
                    </button>
                    <button
                      className={`mini-icon-btn ${isDone ? "active-done" : ""}`}
                      onClick={() => onToggleComplete(item.id)}
                      aria-label={isDone ? t.completed : t.markDone}
                      title={isDone ? t.completed : t.markDone}
                    >
                      {isDone ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                    </button>
                  </div>
                </div>

                <button className="item-title-btn" onClick={() => onOpenItem(item)}>
                  <h3 className="item-title">{item.title}</h3>
                  <p className="item-subtitle">{item.subtitle}</p>
                </button>

                <div className="item-footer">
                  <div className="item-footer-left">
                    {hasNote && (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: "var(--accent-primary)" }}>
                        <StickyNote size={13} />
                        {t.notes}
                      </span>
                    )}
                    {isDone && (
                      <span style={{ color: "var(--accent-success)", fontWeight: 600 }}>
                        {t.completed}
                      </span>
                    )}
                  </div>

                  <button className="open-inline-btn" onClick={() => onOpenItem(item)}>
                    <span>{isLockedExam ? (isMy ? "Premium ဖွင့်မည်" : "Premium Exam") : t.openLesson}</span>
                    {isLockedExam ? <Crown size={14} /> : <ArrowUpRight size={14} />}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
