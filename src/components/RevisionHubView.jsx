import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCopy,
  Crown,
  FileBarChart2,
  Flag,
  Flame,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ALL_ITEMS, ITEMS_BY_ID, SUBJECTS, getSubjectItems } from "../data/curriculum";
import { REVISION_INTERVALS_DAYS } from "../utils/storage";

const STAGE_LABELS = {
  en: ["Day 1 Review", "Day 3 Review", "Day 7 Review", "Mastered (14d)"],
  my: ["၁ ရက် ပြန်နွှေးရန်", "၃ ရက် ပြန်နွှေးရန်", "၇ ရက် ပြန်နွှေးရန်", "ကျွမ်းကျင်ပြီး (၁၄ ရက်)"],
};

function formatShortDate(ts) {
  if (!ts) return "";
  try {
    return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

export function RevisionHubView({
  state,
  streakState,
  onOpenItem,
  onAddMistake,
  onToggleMistakeMastered,
  onDeleteMistake,
  onMarkRevised,
  onScheduleRevision,
  onUpdateStudentName,
  onOpenPremium,
  lang,
}) {
  const isMy = lang === "my";
  const isPremium = state.plan === "premium";

  const [subTab, setSubTab] = useState("mistakes"); // "mistakes" | "revision" | "report"
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [showMastered, setShowMastered] = useState(false);

  // Quick-add mistake form
  const [newSubject, setNewSubject] = useState("physics");
  const [newQuestion, setNewQuestion] = useState("");
  const [newReason, setNewReason] = useState("");
  const [copiedMsg, setCopiedMsg] = useState("");

  const now = Date.now();

  const filteredMistakes = useMemo(() => {
    return state.mistakes.filter((m) => {
      if (subjectFilter !== "all" && m.subjectId !== subjectFilter) return false;
      if (!showMastered && m.mastered) return false;
      return true;
    });
  }, [state.mistakes, subjectFilter, showMastered]);

  const unmasteredCount = state.mistakes.filter((m) => !m.mastered).length;
  const masteredCount = state.mistakes.filter((m) => m.mastered).length;

  // Compute due and upcoming revisions from revisionSchedule
  const revisionEntries = useMemo(() => {
    return Object.entries(state.revisionSchedule || {})
      .map(([itemId, entry]) => ({
        itemId,
        item: ITEMS_BY_ID[itemId],
        ...entry,
      }))
      .filter((e) => e.item)
      .sort((a, b) => (a.nextReviewAt || 0) - (b.nextReviewAt || 0));
  }, [state.revisionSchedule]);

  const dueRevisions = revisionEntries.filter((e) => (e.nextReviewAt || 0) <= now);
  const upcomingRevisions = revisionEntries.filter((e) => (e.nextReviewAt || 0) > now);

  // Subject readiness stats for Weak-Subject Coach & Parent Report Card
  const subjectStats = useMemo(() => {
    return SUBJECTS.map((subj) => {
      const items = getSubjectItems(subj.id);
      const done = items.filter((i) => state.completedIds.includes(i.id)).length;
      const pct = items.length ? Math.round((done / items.length) * 100) : 0;
      const subjScores = subj.exams
        .map((ex) => state.examScores[ex.id]?.score)
        .filter((sc) => typeof sc === "number");
      const avgExam = subjScores.length
        ? Math.round(subjScores.reduce((a, b) => a + b, 0) / subjScores.length)
        : null;
      const openMistakes = state.mistakes.filter(
        (m) => m.subjectId === subj.id && !m.mastered
      ).length;
      return {
        ...subj,
        total: items.length,
        done,
        pct,
        avgExam,
        openMistakes,
      };
    });
  }, [state.completedIds, state.examScores, state.mistakes]);

  const weakestSubjects = useMemo(() => {
    return [...subjectStats].sort((a, b) => {
      if (b.openMistakes !== a.openMistakes) return b.openMistakes - a.openMistakes;
      return a.pct - b.pct;
    });
  }, [subjectStats]);

  const allScores = Object.values(state.examScores)
    .map((e) => e?.score)
    .filter((s) => typeof s === "number");
  const overallAvg = allScores.length
    ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length)
    : null;
  const distinctions = allScores.filter((s) => s >= 80).length;

  const handleQuickAddMistake = (e) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    onAddMistake({
      itemId: null,
      subjectId: newSubject,
      itemTitle:
        SUBJECTS.find((s) => s.id === newSubject)?.[isMy ? "nameMm" : "nameEn"] || newSubject,
      questionText: newQuestion.trim(),
      reason: newReason.trim(),
      source: "manual",
    });
    setNewQuestion("");
    setNewReason("");
  };

  const handleCopyReport = async () => {
    const name = state.studentName?.trim() || (isMy ? "Grade 12 ကျောင်းသား/သူ" : "Grade 12 Student");
    const lines = [
      `Think Education (သင့်ပညာရေး) — Grade 12 Progress Report`,
      `Student: ${name} · Date: ${new Date().toLocaleDateString()}`,
      `Study Streak: ${streakState?.currentStreak || 0} days | Completed: ${state.completedIds.length}/${ALL_ITEMS.length} lessons`,
      `Mistakes Fixed: ${masteredCount}/${state.mistakes.length} | Mock Exams Avg: ${overallAvg !== null ? `${overallAvg}/100 (${distinctions} Distinctions)` : "No scores logged yet"}`,
      ``,
      ...subjectStats.map(
        (s) =>
          `• ${s.nameEn} (${s.nameMm}): ${s.done}/${s.total} (${s.pct}%)${
            s.avgExam !== null ? ` · Mock Avg ${s.avgExam}/100` : ""
          }${s.openMistakes > 0 ? ` · ${s.openMistakes} mistake(s) to revise` : ""}`
      ),
    ].join("\n");

    try {
      await navigator.clipboard.writeText(lines);
      setCopiedMsg(isMy ? "ကူးယူပြီးပါပြီ! Viber/Telegram တွင် ပို့နိုင်ပါပြီ။" : "Copied! Paste into Viber or Telegram.");
      setTimeout(() => setCopiedMsg(""), 3000);
    } catch {
      setCopiedMsg(isMy ? "Print / PDF ခလုတ်ဖြင့် သိမ်းဆည်းနိုင်ပါသည်။" : "Use the Print / Save PDF button below.");
    }
  };

  // Free user preview gate — warm, generous, transparent
  if (!isPremium) {
    return (
      <div className="page-container">
        <section className="revision-gate-card">
          <div className="revision-gate-top">
            <span className="premium-pill">
              <Crown size={14} />
              <span>{isMy ? "THINK EDUCATION PREMIUM ကိရိယာများ" : "THINK EDUCATION PREMIUM TOOLS"}</span>
            </span>
            <h1>
              {isMy
                ? "အမှားမှတ်စုနှင့် စနစ်တကျ ပြန်လည်လေ့ကျင့်စနစ်"
                : "Mistake Notebook, Smart Revision & Progress Report"}
            </h1>
            <p className="gate-lead">
              {isMy
                ? "ဘာသာရပ် (၆) ခုလုံး၏ သင်ခန်းစာအခန်းများ၊ ဖော်မြူလာ၊ ခက်ဆစ်နှင့် လေ့ကျင့်ရေးစင်တာအားလုံးကို ကိုယ်တိုင် အခမဲ့ လေ့လာနိုင်ပါသည်။ အစမ်းစာမေးပွဲ (၄၄) စုံ၊ အမှားမှတ်စု၊ ၁/၃/၇ ရက် ပြန်လည်လေ့ကျင့်စနစ်နှင့် မိဘပြရန် မှတ်တမ်းအတွက် Premium ကို ဖွင့်လှစ်ပါ။"
                : "All chapters, textbook units, formulas, ခက်ဆစ်, and practice centers across all 6 subjects are 100% free to learn by yourself. Upgrade to Premium for the 44-Exam Hall, Mistake Notebook, Smart Revision, and Progress Report."}
            </p>
          </div>

          <div className="gate-preview-grid">
            <div className="gate-feature-card">
              <div className="gate-icon"><Flag size={20} /></div>
              <h3>{isMy ? "အမှားမှတ်စု (Flag Mistakes)" : "Flag Mistakes & Mistake Notebook"}</h3>
              <p>
                {isMy
                  ? "သင်ခန်းစာနှင့် လေ့ကျင့်ခန်းများထဲမှ ခက်ခဲသော မေးခွန်းများကို ၁ ချက်နှိပ်မှတ်သားပြီး အမှားများကိုသာ ပြန်လည်လေ့ကျင့်ပါ။"
                  : "Flag tricky questions inside any lesson and automatically collect wrong answers into one focused review list."}
              </p>
            </div>
            <div className="gate-feature-card">
              <div className="gate-icon"><RefreshCw size={20} /></div>
              <h3>{isMy ? "၁ / ၃ / ၇ ရက် ပြန်လည်လေ့ကျင့်စနစ်" : "Smart 1 / 3 / 7-Day Revision Queue"}</h3>
              <p>
                {isMy
                  ? "ဖတ်ပြီးသော အခန်းများကို ၁ ရက်၊ ၃ ရက်၊ ၇ ရက်အကြာတွင် ပြန်နွှေးရန် အလိုအလျောက် စီစဉ်ပေးပါသည်။"
                  : "Automatically schedules studied chapters for Day 1, Day 3, and Day 7 revision so you never forget before exams."}
              </p>
            </div>
            <div className="gate-feature-card">
              <div className="gate-icon"><FileBarChart2 size={20} /></div>
              <h3>{isMy ? "မိဘ/ဆရာ ပြရန် ရမှတ်မှတ်တမ်း" : "Parent & Teacher Progress Card"}</h3>
              <p>
                {isMy
                  ? "ဘာသာရပ် (၆) ခုလုံး၏ တိုးတက်မှုနှင့် စာမေးပွဲရမှတ်များကို Viber/Telegram တွင် ၁ ချက်နှိပ်ပြီး မျှဝေပါ။"
                  : "Create a clean Think Education readiness summary ready to print or share with parents and teachers."}
              </p>
            </div>
          </div>

          <div className="gate-cta-row">
            <button
              type="button"
              className="btn-emerald-lg"
              onClick={() => onOpenPremium(isMy ? "အမှားမှတ်စုနှင့် စမတ်ပြန်လည်လေ့ကျင့်စနစ်" : "Smart Revision & Mistake Notebook")}
            >
              <Crown size={17} />
              <span>{isMy ? "Think Education Premium ဖွင့်မည် / စမ်းသပ်မည်" : "Unlock or Try Think Education Premium"}</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page-container">
      <header className="page-header-block revision-header">
        <div>
          <span className="premium-pill">
            <Crown size={13} />
            <span>{isMy ? "PREMIUM စမတ်လေ့ကျင့်ရေး" : "PREMIUM SMART TOOLS"}</span>
          </span>
          <h1 className="page-title">
            {isMy ? "အမှားမှတ်စုနှင့် ပြန်လည်လေ့ကျင့်ရေး ခန်းမ" : "Smart Revision & Mistake Notebook"}
          </h1>
          <p className="page-subtitle">
            {isMy
              ? "မှားသွားသော မေးခွန်းများကို ပြင်ဆင်ပါ၊ ၁/၃/၇ ရက် စနစ်ဖြင့် ပြန်နွှေးပါ၊ မိဘ/ဆရာအတွက် တိုးတက်မှုမှတ်တမ်း ထုတ်ယူပါ။"
              : "Turn mistakes into Distinction marks with your Mistake Notebook, 1/3/7-Day Revision Queue, and shareable Progress Card."}
          </p>
        </div>

        <div className="revision-kpi-strip">
          <div className="rev-kpi">
            <strong>{unmasteredCount}</strong>
            <span>{isMy ? "ပြန်နွှေးရန် အမှား" : "Mistakes to Fix"}</span>
          </div>
          <div className="rev-kpi">
            <strong>{dueRevisions.length}</strong>
            <span>{isMy ? "ဒီနေ့ ပြန်နွှေးရန်" : "Due Today"}</span>
          </div>
          <div className="rev-kpi">
            <strong>{masteredCount}</strong>
            <span>{isMy ? "ကျွမ်းကျင်ပြီး" : "Fixed"}</span>
          </div>
        </div>
      </header>

      <div className="revision-tabs" role="tablist">
        <button
          role="tab"
          aria-selected={subTab === "mistakes"}
          className={`rev-tab-btn ${subTab === "mistakes" ? "active" : ""}`}
          onClick={() => setSubTab("mistakes")}
        >
          <Flag size={15} />
          <span>{isMy ? "အမှားမှတ်စု" : "Mistake Notebook"}</span>
          {unmasteredCount > 0 && <span className="rev-tab-count">{unmasteredCount}</span>}
        </button>

        <button
          role="tab"
          aria-selected={subTab === "revision"}
          className={`rev-tab-btn ${subTab === "revision" ? "active" : ""}`}
          onClick={() => setSubTab("revision")}
        >
          <RefreshCw size={15} />
          <span>{isMy ? "၁/၃/၇ ရက် ပြန်လည်လေ့ကျင့်ရန်" : "Smart 1/3/7-Day Revision"}</span>
          {dueRevisions.length > 0 && <span className="rev-tab-count">{dueRevisions.length}</span>}
        </button>

        <button
          role="tab"
          aria-selected={subTab === "report"}
          className={`rev-tab-btn ${subTab === "report" ? "active" : ""}`}
          onClick={() => setSubTab("report")}
        >
          <FileBarChart2 size={15} />
          <span>{isMy ? "မိဘ/ဆရာ ရမှတ်မှတ်တမ်း" : "Progress Report Card"}</span>
        </button>
      </div>

      {/* TAB 1: MISTAKE NOTEBOOK */}
      {subTab === "mistakes" && (
        <div className="revision-panel">
          <form className="quick-mistake-form" onSubmit={handleQuickAddMistake}>
            <div className="quick-mistake-title">
              <Plus size={16} />
              <strong>{isMy ? "အမှားအသစ် ထည့်မှတ်ရန်" : "Log a Mistake or Tricky Question"}</strong>
            </div>
            <div className="quick-mistake-grid">
              <select
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                aria-label="Subject"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {isMy ? s.nameMm : s.nameEn}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder={
                  isMy
                    ? "မှားသွားသော မေးခွန်း သို့မဟုတ် အချက် (ဥပမာ - Zener diode reverse bias...)"
                    : "Question or concept you missed (e.g. Reported → Direct speech tense shift)..."
                }
              />
              <input
                type="text"
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
                placeholder={
                  isMy
                    ? "အဖြေမှန် / မှတ်သားရန်အချက် (မထည့်လည်းရသည်)"
                    : "Correct answer or reminder note (optional)..."
                }
              />
              <button type="submit" className="btn-emerald">
                <Flag size={14} />
                <span>{isMy ? "မှတ်ထားမည်" : "Save Mistake"}</span>
              </button>
            </div>
          </form>

          <div className="rev-filter-row">
            <div className="rev-pills">
              <button
                className={`rev-pill ${subjectFilter === "all" ? "active" : ""}`}
                onClick={() => setSubjectFilter("all")}
              >
                {isMy ? "အားလုံး" : "All Subjects"}
              </button>
              {SUBJECTS.map((s) => (
                <button
                  key={s.id}
                  className={`rev-pill ${subjectFilter === s.id ? "active" : ""}`}
                  onClick={() => setSubjectFilter(s.id)}
                >
                  {isMy ? s.nameMm : s.nameEn}
                </button>
              ))}
            </div>

            <label className="rev-checkbox-toggle">
              <input
                type="checkbox"
                checked={showMastered}
                onChange={(e) => setShowMastered(e.target.checked)}
              />
              <span>{isMy ? `ကျွမ်းကျင်ပြီး (${masteredCount}) ပါ ပြမည်` : `Show mastered (${masteredCount})`}</span>
            </label>
          </div>

          {filteredMistakes.length === 0 ? (
            <div className="empty-state-card">
              <Sparkles size={26} />
              <h3>
                {isMy
                  ? "ပြန်နွှေးရန် အမှားမှတ်စု မရှိသေးပါ"
                  : "Your Mistake Notebook is clean!"}
              </h3>
              <p>
                {isMy
                  ? "မည်သည့်သင်ခန်းစာမဆို ဖွင့်ဖတ်နေစဉ် အပေါ်ဘားမှ “အမှားမှတ်” ခလုတ်ကို နှိပ်၍ ခက်ခဲသော မေးခွန်းများကို သိမ်းဆည်းနိုင်ပါသည်။"
                  : "Open any lesson, center, or mock exam and tap “Flag Mistake” in the top bar (or log one above) to build your personal revision list."}
              </p>
            </div>
          ) : (
            <div className="mistake-list">
              {filteredMistakes.map((m) => {
                const subj = SUBJECTS.find((s) => s.id === m.subjectId);
                const linkedItem = m.itemId ? ITEMS_BY_ID[m.itemId] : null;
                return (
                  <article
                    key={m.id}
                    className={`mistake-card ${m.mastered ? "is-mastered" : ""}`}
                  >
                    <div className="mistake-card-top">
                      <span className="mistake-subj-badge">
                        {subj ? (isMy ? subj.nameMm : subj.nameEn) : m.subjectId}
                      </span>
                      {m.source === "auto" && (
                        <span className="mistake-auto-badge">
                          {isMy ? "အလိုအလျောက် မှတ်ထား" : "Auto-captured"}
                        </span>
                      )}
                      <span className="mistake-date">{formatShortDate(m.createdAt)}</span>
                    </div>

                    <div className="mistake-question">{m.questionText}</div>
                    {m.reason && (
                      <div className="mistake-reason">
                        <strong>{isMy ? "မှတ်ချက် -" : "Key fix:"}</strong> {m.reason}
                      </div>
                    )}

                    <div className="mistake-actions">
                      {linkedItem && (
                        <button
                          type="button"
                          className="rev-action-link"
                          onClick={() => onOpenItem(linkedItem)}
                        >
                          <span>{isMy ? "သင်ခန်းစာ ပြန်ဖွင့်မည်" : `Open ${linkedItem.code}`}</span>
                          <ArrowRight size={13} />
                        </button>
                      )}
                      <button
                        type="button"
                        className={`rev-master-btn ${m.mastered ? "done" : ""}`}
                        onClick={() => onToggleMistakeMastered(m.id)}
                      >
                        {m.mastered ? <RotateCcw size={13} /> : <CheckCircle2 size={13} />}
                        <span>
                          {m.mastered
                            ? isMy
                              ? "ပြန်နွှေးစာရင်း ထည့်မည်"
                              : "Re-open"
                            : isMy
                            ? "ကျွမ်းကျင်ပြီး မှတ်မည်"
                            : "Mark Mastered"}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="rev-del-btn"
                        onClick={() => onDeleteMistake(m.id)}
                        aria-label="Delete mistake"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SMART 1 / 3 / 7-DAY REVISION QUEUE */}
      {subTab === "revision" && (
        <div className="revision-panel">
          <div className="rev-section-card">
            <div className="rev-sec-head">
              <h2>
                <RefreshCw size={18} />
                <span>
                  {isMy
                    ? `ဒီနေ့ ပြန်နွှေးရန် သင်ခန်းစာများ (${dueRevisions.length})`
                    : `Due for Revision Today (${dueRevisions.length})`}
                </span>
              </h2>
              <p>
                {isMy
                  ? "သင်ခန်းစာတစ်ခုကို ၁ ရက် → ၃ ရက် → ၇ ရက်အကြာတွင် ပြန်နွှေးခြင်းဖြင့် စာမေးပွဲနေ့အထိ မမေ့အောင် မှတ်မိစေပါသည်။"
                  : "Reviewing lessons after Day 1 → Day 3 → Day 7 locks knowledge into long-term memory before March exams."}
              </p>
            </div>

            {dueRevisions.length === 0 ? (
              <div className="rev-empty-inline">
                <CheckCircle2 size={20} />
                <span>
                  {revisionEntries.length === 0
                    ? isMy
                      ? "သင်ခန်းစာတစ်ခုခုကို ဖွင့်လေ့လာလိုက်သည်နှင့် ၁/၃/၇ ရက် ပြန်လည်လေ့ကျင့်စာရင်း အလိုအလျောက် စတင်ပါမည်။"
                      : "Open or complete any chapter below and it will automatically join your 1/3/7-Day Revision Queue!"
                    : isMy
                    ? "ဒီနေ့ ပြန်နွှေးရန် အားလုံး ပြီးစီးပါပြီ! အောက်ပါ အားနည်းသော ဘာသာရပ်များကို ဆက်လေ့ကျင့်နိုင်ပါသည်။"
                    : "All caught up for today! Check your upcoming schedule or weakest subjects below."}
                </span>
              </div>
            ) : (
              <div className="rev-queue-list">
                {dueRevisions.map((entry) => {
                  const stageIdx = Math.min(entry.stage || 0, REVISION_INTERVALS_DAYS.length - 1);
                  return (
                    <div key={entry.itemId} className="rev-queue-item">
                      <div className="rev-queue-info">
                        <span className="rev-stage-pill">
                          {STAGE_LABELS[lang][stageIdx]}
                        </span>
                        <strong>{entry.item.title}</strong>
                        <small>
                          {isMy ? entry.item.subjectNameMm : entry.item.subjectNameEn} · {entry.item.code}
                        </small>
                      </div>
                      <div className="rev-queue-actions">
                        <button
                          type="button"
                          className="btn-emerald-sm"
                          onClick={() => onOpenItem(entry.item)}
                        >
                          {isMy ? "ပြန်ဖတ်မည်" : "Revise Now"}
                        </button>
                        <button
                          type="button"
                          className="btn-outline-sm"
                          onClick={() => onMarkRevised(entry.itemId)}
                        >
                          <CheckCircle2 size={14} />
                          <span>{isMy ? "ပြန်နွှေးပြီး ✓" : "Done ✓"}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {upcomingRevisions.length > 0 && (
            <div className="rev-section-card">
              <h3>
                {isMy
                  ? `နောက်ရက်များတွင် ပြန်နွှေးရန် (${upcomingRevisions.length})`
                  : `Scheduled Upcoming Revisions (${upcomingRevisions.length})`}
              </h3>
              <div className="rev-upcoming-grid">
                {upcomingRevisions.slice(0, 8).map((entry) => {
                  const stageIdx = Math.min(entry.stage || 0, REVISION_INTERVALS_DAYS.length - 1);
                  return (
                    <div key={entry.itemId} className="rev-upcoming-chip">
                      <div>
                        <strong>{entry.item.title}</strong>
                        <small>
                          {isMy ? entry.item.subjectNameMm : entry.item.subjectNameEn} · {STAGE_LABELS[lang][stageIdx]} ·{" "}
                          {formatShortDate(entry.nextReviewAt)}
                        </small>
                      </div>
                      <button
                        type="button"
                        className="rev-action-link"
                        onClick={() => onOpenItem(entry.item)}
                      >
                        {isMy ? "ဖွင့်မည်" : "Open"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="rev-section-card">
            <h3>
              <AlertTriangle size={16} />
              <span>{isMy ? "အားနည်းသော ဘာသာရပ် ဦးစားပေး လမ်းညွှန်" : "Weakest-Subject Revision Focus"}</span>
            </h3>
            <div className="weak-subject-grid">
              {weakestSubjects.map((s) => {
                const nextChapter =
                  s.chapters.find((c) => !state.completedIds.includes(c.id)) || s.chapters[0];
                return (
                  <div key={s.id} className="weak-subj-card">
                    <div className="weak-subj-top">
                      <strong>{isMy ? s.nameMm : s.nameEn}</strong>
                      <span className="weak-pct">{s.pct}%</span>
                    </div>
                    <div className="weak-bar">
                      <div className="weak-bar-fill" style={{ width: `${s.pct}%` }} />
                    </div>
                    <div className="weak-meta">
                      <span>
                        {s.done}/{s.total} {isMy ? "ပြီးစီး" : "done"}
                      </span>
                      {s.openMistakes > 0 && (
                        <span className="weak-mistake-tag">
                          {s.openMistakes} {isMy ? "အမှားကျန်" : "mistakes"}
                        </span>
                      )}
                    </div>
                    {nextChapter && (
                      <div className="weak-actions">
                        <button
                          type="button"
                          className="btn-outline-sm"
                          onClick={() => {
                            const full = ITEMS_BY_ID[nextChapter.id];
                            if (full) {
                              onScheduleRevision(full.id);
                              onOpenItem(full);
                            }
                          }}
                        >
                          <span>{isMy ? "နောက်တစ်ခန်း စဖတ်မည်" : `Study ${nextChapter.code}`}</span>
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PARENT & TEACHER PROGRESS REPORT CARD */}
      {subTab === "report" && (
        <div className="revision-panel">
          <div className="report-controls no-print">
            <label className="report-name-field">
              <span>{isMy ? "ကျောင်းသား/သူ အမည် -" : "Student Name:"}</span>
              <input
                type="text"
                value={state.studentName || ""}
                onChange={(e) => onUpdateStudentName(e.target.value)}
                placeholder={isMy ? "အမည်ထည့်ပါ (ဥပမာ - မောင်မောင်)" : "Enter name (e.g. Mg Mg)"}
              />
            </label>
            <div className="report-btn-group">
              <button type="button" className="btn-emerald" onClick={handleCopyReport}>
                <ClipboardCopy size={15} />
                <span>{isMy ? "Viber/Telegram ပို့ရန် ကူးမည်" : "Copy for Viber / Telegram"}</span>
              </button>
              <button type="button" className="btn-outline-sm" onClick={() => window.print()}>
                <Printer size={15} />
                <span>{isMy ? "Print / PDF သိမ်းမည်" : "Print / Save PDF"}</span>
              </button>
            </div>
            {copiedMsg && <div className="unlock-feedback">{copiedMsg}</div>}
          </div>

          <section className="report-card-sheet">
            <div className="report-sheet-head">
              <div className="report-brand-row">
                <img
                  src="./brand/think-education-logo.png"
                  alt="Think Education"
                  className="report-logo"
                />
                <div>
                  <div className="report-kicker">THINK EDUCATION · GRADE 12 LEARNING</div>
                  <h2>
                    {isMy ? "အပတ်စဉ် လေ့လာမှု တိုးတက်မှုမှတ်တမ်း" : "Weekly Study Readiness Report"}
                  </h2>
                </div>
              </div>
              <div className="report-student-meta">
                <div>
                  <strong>{state.studentName?.trim() || (isMy ? "Grade 12 ကျောင်းသား/သူ" : "Grade 12 Student")}</strong>
                </div>
                <div>{new Date().toLocaleDateString()}</div>
              </div>
            </div>

            <div className="report-kpi-grid">
              <div className="report-kpi">
                <Flame size={18} />
                <div>
                  <strong>{streakState?.currentStreak || 0} {isMy ? "ရက်" : "Days"}</strong>
                  <span>{isMy ? "ဆက်တိုက်လေ့လာမှု" : "Study Streak"}</span>
                </div>
              </div>
              <div className="report-kpi">
                <CheckCircle2 size={18} />
                <div>
                  <strong>{state.completedIds.length} / {ALL_ITEMS.length}</strong>
                  <span>{isMy ? "ပြီးစီးသင်ခန်းစာ" : "Lessons Completed"}</span>
                </div>
              </div>
              <div className="report-kpi">
                <Flag size={18} />
                <div>
                  <strong>{masteredCount} / {state.mistakes.length}</strong>
                  <span>{isMy ? "ပြင်ပြီးအမှား" : "Mistakes Mastered"}</span>
                </div>
              </div>
              <div className="report-kpi">
                <Award size={18} />
                <div>
                  <strong>{overallAvg !== null ? `${overallAvg}/100` : "—"}</strong>
                  <span>
                    {isMy
                      ? `ပျမ်းမျှရမှတ် (${distinctions} ဂုဏ်ထူး)`
                      : `Mock Avg (${distinctions} Distinctions)`}
                  </span>
                </div>
              </div>
            </div>

            <table className="report-subject-table">
              <thead>
                <tr>
                  <th>{isMy ? "ဘာသာရပ်" : "Subject"}</th>
                  <th>{isMy ? "ပြီးစီးမှု" : "Progress"}</th>
                  <th>{isMy ? "စာမေးပွဲ ပျမ်းမျှ" : "Mock Avg"}</th>
                  <th>{isMy ? "ပြန်နွှေးရန် အမှား" : "Open Mistakes"}</th>
                </tr>
              </thead>
              <tbody>
                {subjectStats.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.nameEn}</strong> · {s.nameMm}
                    </td>
                    <td>
                      <div className="report-prog-cell">
                        <div className="weak-bar">
                          <div className="weak-bar-fill" style={{ width: `${s.pct}%` }} />
                        </div>
                        <span>{s.done}/{s.total} ({s.pct}%)</span>
                      </div>
                    </td>
                    <td>{s.avgExam !== null ? `${s.avgExam} / 100` : "—"}</td>
                    <td>{s.openMistakes}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="report-sheet-footer">
              Think Education (သင့်ပညာရေး) · Education for Everyone.
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
