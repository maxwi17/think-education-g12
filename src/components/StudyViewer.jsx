import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crown,
  ExternalLink,
  Flag,
  StickyNote,
  X,
} from "lucide-react";
import { ALL_ITEMS } from "../data/curriculum";

export function StudyViewer({
  item,
  state,
  onClose,
  onSelectItem,
  onToggleComplete,
  onToggleBookmark,
  onSaveNote,
  onSaveScore,
  onLogMinute,
  onAddMistake,
  onToggleMistakeMastered,
  onOpenPremium,
  lang,
  t,
}) {
  const iframeRef = useRef(null);
  const [notesOpen, setNotesOpen] = useState(false);
  const [flagOpen, setFlagOpen] = useState(false);
  const [mistakeQ, setMistakeQ] = useState("");
  const [mistakeReason, setMistakeReason] = useState("");
  const [autoToast, setAutoToast] = useState("");

  const isMy = lang === "my";
  const isPremium = state.plan === "premium";

  const existingNote = state.notes[item.id]?.text || "";
  const [noteDraft, setNoteDraft] = useState(existingNote);

  const existingScore = state.examScores[item.id]?.score ?? "";
  const [scoreDraft, setScoreDraft] = useState(existingScore === "" ? "" : String(existingScore));

  // Sync drafts when switching between prev/next lessons
  useEffect(() => {
    setNoteDraft(state.notes[item.id]?.text || "");
    const sc = state.examScores[item.id]?.score;
    setScoreDraft(sc !== undefined ? String(sc) : "");
  }, [item.id, state.notes, state.examScores]);

  // Sync light/dark theme into the active lesson iframe
  useEffect(() => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { type: "THINK_THEME", theme: state.theme },
        "*"
      );
    } catch {
      // ignore cross-origin or unloaded iframe
    }
  }, [state.theme, item.url]);

  // Listen for iframe messages: auto-detected mistakes + unified navigation inside the new app shell
  useEffect(() => {
    const onMsg = (ev) => {
      if (!ev?.data) return;

      if (ev.data.type === "THINK_CLOSE_VIEWER") {
        onClose();
        return;
      }

      if (ev.data.type === "THINK_NAVIGATE" && typeof ev.data.pathname === "string") {
        let normPath = ev.data.pathname;
        try {
          normPath = decodeURIComponent(normPath);
        } catch {
          // keep original
        }
        const lowerPath = normPath.toLowerCase();
        const matched = ALL_ITEMS.find((candidate) => {
          const cleanUrl = (candidate.url || "").replace(/^\.?\//, "").toLowerCase();
          return cleanUrl && lowerPath.endsWith("/" + cleanUrl);
        });
        if (matched) {
          if (matched.kind === "exam" && !isPremium) {
            onOpenPremium(isMy ? "စာမေးပွဲခန်းမ (Exam Hall)" : "Matriculation Exam Hall");
          } else {
            onSelectItem(matched);
          }
        } else {
          onClose();
        }
        return;
      }

      if (ev.data.type !== "THINK_AUTO_MISTAKE") return;
      const qText = (ev.data.questionText || "").trim();
      if (!qText || !isPremium) return;
      onAddMistake({
        itemId: item.id,
        subjectId: item.subjectId,
        itemTitle: item.title,
        questionText: qText,
        reason: "",
        source: "auto",
      });
      setAutoToast(
        isMy
          ? "အမှားမှတ်စုထဲ အလိုအလျောက် သိမ်းပြီးပါပြီ!"
          : "Wrong answer auto-saved to your Mistake Notebook!"
      );
      setTimeout(() => setAutoToast(""), 3200);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [isPremium, item.id, item.subjectId, item.title, isMy, onAddMistake, onClose, onSelectItem, onOpenPremium]);

  // Gently log 1 study minute every 60 seconds while reading
  useEffect(() => {
    const timer = setInterval(() => {
      onLogMinute(1);
    }, 60000);
    return () => clearInterval(timer);
  }, [onLogMinute]);

  // Sibling items in same subject & kind for Prev / Next navigation
  const siblings = ALL_ITEMS.filter(
    (other) => other.subjectId === item.subjectId && other.kind === item.kind
  );
  const currentIdx = siblings.findIndex((s) => s.id === item.id);
  const prevItem = currentIdx > 0 ? siblings[currentIdx - 1] : null;
  const nextItem = currentIdx >= 0 && currentIdx < siblings.length - 1 ? siblings[currentIdx + 1] : null;

  const isDone = state.completedIds.includes(item.id);
  const isSaved = state.bookmarkedIds.includes(item.id);
  const itemMistakes = (state.mistakes || []).filter((m) => m.itemId === item.id && !m.mastered);

  const handleNoteChange = (val) => {
    setNoteDraft(val);
    onSaveNote(item.id, val);
  };

  const handleScoreSubmit = (e) => {
    e.preventDefault();
    const num = Number(scoreDraft);
    if (!Number.isNaN(num) && num >= 0 && num <= 100) {
      onSaveScore(item.id, Math.round(num));
    }
  };

  const handleFlagButtonClick = () => {
    if (!isPremium) {
      onOpenPremium(isMy ? "အမှားမှတ်စု (Flag Mistake)" : "Flag Mistakes & Mistake Notebook");
      return;
    }
    setNotesOpen(false);
    setFlagOpen((v) => !v);
  };

  const handleSaveFlaggedMistake = (e) => {
    e.preventDefault();
    const text = mistakeQ.trim() || `${item.code}: ${item.title}`;
    onAddMistake({
      itemId: item.id,
      subjectId: item.subjectId,
      itemTitle: item.title,
      questionText: text,
      reason: mistakeReason.trim(),
      source: "manual",
    });
    setMistakeQ("");
    setMistakeReason("");
  };

  const handleIframeLoad = () => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { type: "THINK_THEME", theme: state.theme },
        "*"
      );
    } catch {
      // ignore
    }
  };

  return (
    <div className="viewer-shell" role="dialog" aria-label={item.title}>
      <header className="viewer-topbar">
        <div className="viewer-left">
          <button id="viewer-back-btn" className="viewer-back-btn" onClick={onClose}>
            <ArrowLeft size={15} />
            <span>{isMy ? "နောက်သို့" : "Back"}</span>
          </button>

          <div className="viewer-title-group">
            <div className="viewer-subject-tag">
              {lang === "my" ? item.subjectNameMm : item.subjectNameEn} · {item.code}
            </div>
            <div className="viewer-item-title">
              {item.title}
            </div>
          </div>
        </div>

        <div className="viewer-right">
          <button
            className="viewer-tool-btn"
            disabled={!prevItem}
            onClick={() => prevItem && onSelectItem(prevItem)}
            title={prevItem ? `${t.prev}: ${prevItem.title}` : t.prev}
          >
            <ChevronLeft size={15} />
            <span>{t.prev}</span>
          </button>

          <button
            className="viewer-tool-btn"
            disabled={!nextItem}
            onClick={() => nextItem && onSelectItem(nextItem)}
            title={nextItem ? `${t.next}: ${nextItem.title}` : t.next}
          >
            <span>{t.next}</span>
            <ChevronRight size={15} />
          </button>

          <button
            id="viewer-flag-btn"
            className={`viewer-tool-btn viewer-flag-btn ${flagOpen ? "active" : ""} ${
              itemMistakes.length > 0 ? "has-flags" : ""
            }`}
            onClick={handleFlagButtonClick}
          >
            <Flag size={15} />
            <span>{isMy ? "အမှားမှတ်" : "Flag Mistake"}</span>
            {!isPremium && <Crown size={12} />}
            {isPremium && itemMistakes.length > 0 && (
              <span className="flag-mini-count">{itemMistakes.length}</span>
            )}
          </button>

          <button
            id="viewer-notes-btn"
            className={`viewer-tool-btn ${notesOpen ? "active" : ""}`}
            onClick={() => {
              setFlagOpen(false);
              setNotesOpen((v) => !v);
            }}
          >
            <StickyNote size={15} />
            <span>{t.notes}</span>
          </button>

          <button
            id="viewer-bookmark-btn"
            className={`viewer-tool-btn ${isSaved ? "bookmarked" : ""}`}
            onClick={() => onToggleBookmark(item.id)}
          >
            <Bookmark size={15} fill={isSaved ? "currentColor" : "none"} />
            <span>{isSaved ? t.bookmarked : t.bookmark}</span>
          </button>

          <button
            id="viewer-complete-btn"
            className={`viewer-tool-btn ${isDone ? "done" : ""}`}
            onClick={() => onToggleComplete(item.id)}
          >
            <CheckCircle2 size={15} />
            <span>{isDone ? t.completed : t.markDone}</span>
          </button>

          <a
            href={item.url.startsWith("/") ? `.${item.url}` : item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="viewer-tool-btn"
            title={t.openNewTab}
          >
            <ExternalLink size={15} />
          </a>
        </div>
      </header>

      <div className="viewer-body">
        {autoToast && (
          <div className="viewer-auto-toast" role="status">
            <Flag size={14} />
            <span>{autoToast}</span>
          </div>
        )}

        <iframe
          ref={iframeRef}
          key={item.url}
          src={item.url.startsWith("/") ? `.${item.url}` : item.url}
          aria-label={item.title}
          className="viewer-iframe"
          onLoad={handleIframeLoad}
        />

        {flagOpen && isPremium && (
          <aside className="notes-drawer flag-drawer" aria-label="Flag Mistake">
            <div className="notes-drawer-header">
              <strong>
                <Flag size={15} style={{ verticalAlign: "-2px", marginRight: 6 }} />
                {isMy ? "အမှားမှတ်စု ထည့်ရန်" : "Flag Mistake for Revision"}
              </strong>
              <button className="mini-icon-btn" onClick={() => setFlagOpen(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <form className="flag-drawer-form" onSubmit={handleSaveFlaggedMistake}>
              <textarea
                rows={3}
                className="flag-textarea"
                value={mistakeQ}
                onChange={(e) => setMistakeQ(e.target.value)}
                placeholder={
                  isMy
                    ? "မှားသွားသော သို့မဟုတ် ခက်ခဲသော မေးခွန်းကို ရေးမှတ်ပါ..."
                    : "Write the question or tricky point you want to revise..."
                }
              />
              <input
                type="text"
                className="flag-input"
                value={mistakeReason}
                onChange={(e) => setMistakeReason(e.target.value)}
                placeholder={
                  isMy
                    ? "အဖြေမှန် / မှတ်သားရန် (မထည့်လည်းရသည်)"
                    : "Correct answer or tip to remember (optional)"
                }
              />
              <button type="submit" className="btn-emerald" style={{ width: "100%" }}>
                <Flag size={14} />
                <span>{isMy ? "အမှားမှတ်စုထဲ သိမ်းမည်" : "Save to Mistake Notebook"}</span>
              </button>
            </form>

            {itemMistakes.length > 0 && (
              <div className="flag-drawer-list">
                <div className="flag-drawer-sub">
                  {isMy
                    ? `ဤသင်ခန်းစာအတွက် မှတ်ထားသော အမှားများ (${itemMistakes.length})`
                    : `Flagged in this lesson (${itemMistakes.length})`}
                </div>
                {itemMistakes.map((m) => (
                  <div key={m.id} className="flag-mini-item">
                    <div className="flag-mini-q">{m.questionText}</div>
                    {m.reason && <div className="flag-mini-r">{m.reason}</div>}
                    <button
                      type="button"
                      className="flag-mini-done"
                      onClick={() => onToggleMistakeMastered(m.id)}
                    >
                      <CheckCircle2 size={12} />
                      <span>{isMy ? "ကျွမ်းကျင်ပြီး" : "Mark Fixed"}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </aside>
        )}

        {notesOpen && (
          <aside className="notes-drawer" aria-label={t.notesTitle}>
            <div className="notes-drawer-header">
              <strong>{t.notesTitle}</strong>
              <button className="mini-icon-btn" onClick={() => setNotesOpen(false)} aria-label="Close notes">
                <X size={16} />
              </button>
            </div>

            {item.kind === "exam" && (
              <form className="score-inline-box" onSubmit={handleScoreSubmit}>
                <label htmlFor="viewer-score-input" style={{ fontSize: "13px", fontWeight: 600, flex: 1 }}>
                  {t.recordScore}
                </label>
                <input
                  id="viewer-score-input"
                  type="number"
                  min={0}
                  max={100}
                  className="score-input"
                  placeholder="0–100"
                  value={scoreDraft}
                  onChange={(e) => setScoreDraft(e.target.value)}
                />
                <span style={{ fontSize: "12.5px", color: "var(--text-muted)" }}>{t.scoreOutOf}</span>
                <button type="submit" className="primary-btn" style={{ padding: "6px 12px", fontSize: "12.5px" }}>
                  {t.save}
                </button>
              </form>
            )}

            <textarea
              id="lesson-notes-textarea"
              className="notes-textarea"
              placeholder={t.notesPlaceholder}
              value={noteDraft}
              onChange={(e) => handleNoteChange(e.target.value)}
            />

            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
              {t.savedAutomatically}
            </span>
          </aside>
        )}
      </div>
    </div>
  );
}
