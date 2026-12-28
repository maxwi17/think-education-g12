const STORAGE_KEY = "think_ed_g12_freemium_v1";
const LEGACY_KEY = "g12_study_studio_v1";

export const REVISION_INTERVALS_DAYS = [1, 3, 7, 14];

const DEFAULT_STATE = {
  theme: "light",
  lang: "en",
  plan: "free", // "free" | "premium"
  studentName: "",
  examDate: "2027-03-11",
  strategyProfile: {
    goal: "6d",
    dailyHours: 4,
    weakSubjects: [],
  },
  planCheckins: {}, // { ["YYYY-MM-DD"]: { done: number, total: number, updatedAt: ms } }
  completedIds: [],
  bookmarkedIds: [],
  recentIds: [],
  notes: {},
  examScores: {},
  mistakes: [], // [{ id, itemId, subjectId, itemTitle, questionText, reason, source, mastered, createdAt }]
  revisionSchedule: {}, // { [itemId]: { stage: 0..3, nextReviewAt: ms, lastStudiedAt: ms } }
  studyMinutes: 0,
  tasks: [
    { id: "t-1", text: "Review Physics Chapter 1 formulas", subjectId: "physics", done: false },
    { id: "t-2", text: "Practise 15 English Vocabulary items", subjectId: "english", done: false },
    { id: "t-3", text: "Memorize 1 Myanmar prescribed poem", subjectId: "myanmar", done: false },
  ],
};

export function loadStudioState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw);
    const sp = parsed.strategyProfile && typeof parsed.strategyProfile === "object"
      ? parsed.strategyProfile
      : {};
    return {
      ...DEFAULT_STATE,
      ...parsed,
      examDate: DEFAULT_STATE.examDate,
      strategyProfile: {
        goal: ["pass", "3d", "6d"].includes(sp.goal) ? sp.goal : "6d",
        dailyHours: [2, 3, 4, 6].includes(Number(sp.dailyHours)) ? Number(sp.dailyHours) : 4,
        weakSubjects: Array.isArray(sp.weakSubjects) ? sp.weakSubjects.slice(0, 3) : [],
      },
      planCheckins:
        parsed.planCheckins && typeof parsed.planCheckins === "object" ? parsed.planCheckins : {},
      plan: parsed.plan === "premium" ? "premium" : "free",
      studentName: typeof parsed.studentName === "string" ? parsed.studentName : "",
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
      bookmarkedIds: Array.isArray(parsed.bookmarkedIds) ? parsed.bookmarkedIds : [],
      recentIds: Array.isArray(parsed.recentIds) ? parsed.recentIds : [],
      notes: parsed.notes && typeof parsed.notes === "object" ? parsed.notes : {},
      examScores: parsed.examScores && typeof parsed.examScores === "object" ? parsed.examScores : {},
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      revisionSchedule:
        parsed.revisionSchedule && typeof parsed.revisionSchedule === "object"
          ? parsed.revisionSchedule
          : {},
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : DEFAULT_STATE.tasks,
      studyMinutes: typeof parsed.studyMinutes === "number" ? parsed.studyMinutes : 0,
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveStudioState(state) {
  try {
    const serialized = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, serialized);
    // Keep legacy key's theme synced so all 170 iframe HTML pages match Light/Dark mode immediately
    localStorage.setItem(LEGACY_KEY, JSON.stringify({ theme: state.theme }));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function computeNextReview(currentStage) {
  const safeStage = Math.min(Math.max(0, currentStage), REVISION_INTERVALS_DAYS.length - 1);
  const days = REVISION_INTERVALS_DAYS[safeStage];
  return Date.now() + days * 24 * 60 * 60 * 1000;
}
