import { SUBJECTS, SUBJECTS_BY_ID } from "../data/curriculum";

export const GOAL_OPTIONS = [
  {
    id: "pass",
    en: "Safe Pass (40+)",
    my: "စိတ်ချစွာ အောင်မြင်ရန် (၄၀+)",
    phase1Ratio: 0.62,
    phase2Ratio: 0.23,
    examTargetPerSubject: 2,
  },
  {
    id: "3d",
    en: "High Score / 3D (65+)",
    my: "အမှတ်ကောင်း / ဂုဏ်ထူး ၃ ခု (၆၅+)",
    phase1Ratio: 0.56,
    phase2Ratio: 0.25,
    examTargetPerSubject: 4,
  },
  {
    id: "6d",
    en: "All 6 Distinctions (80+)",
    my: "ဘာသာစုံ ဂုဏ်ထူး ၆ ခု (၈၀+)",
    phase1Ratio: 0.52,
    phase2Ratio: 0.26,
    examTargetPerSubject: 6,
  },
];

export const DAILY_HOUR_OPTIONS = [2, 3, 4, 6];

// Split subjects into quantitative/heavy vs reading/memory so daily study alternates nicely
const HEAVY_SUBJECTS = new Set(["physics", "chemistry", "mathematics"]);

const MM_MONTHS_SHORT = [
  "ဇန်",
  "ဖေ",
  "မတ်",
  "ဧပြီ",
  "မေ",
  "ဇွန်",
  "ဇူ",
  "ဩ",
  "စက်",
  "အောက်",
  "နို",
  "ဒီ",
];

const MM_WEEKDAYS = ["တနင်္ဂနွေ", "တနင်္လာ", "အင်္ဂါ", "ဗုဒ္ဓဟူး", "ကြာသပတေး", "သောကြာ", "စနေ"];

export function computeDaysUntilExam(examDateStr) {
  if (!examDateStr) return 0;
  const target = new Date(`${examDateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.max(0, Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
}

function addDays(baseDate, offset) {
  const d = new Date(baseDate.getTime());
  d.setDate(d.getDate() + offset);
  return d;
}

export function formatCalendarDate(date, isMy) {
  if (isMy) {
    return `${MM_WEEKDAYS[date.getDay()]}၊ ${date.getDate()} ${MM_MONTHS_SHORT[date.getMonth()]}`;
  }
  return date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

export function formatShortRange(startDate, endDate, isMy) {
  const fmt = (d) =>
    isMy
      ? `${d.getDate()} ${MM_MONTHS_SHORT[d.getMonth()]}`
      : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return `${fmt(startDate)} – ${fmt(endDate)}`;
}

/**
 * Interleaves remaining chapters across all 6 subjects:
 * - Weak subjects appear earlier and get higher priority weight.
 * - Alternates between quantitative (Physics/Chem/Math) and memory/language (Bio/Eng/Myanmar)
 *   to keep daily study balanced and prevent mental fatigue.
 */
function buildInterleavedChapterQueue(subjectQueues, weakSet) {
  // Clone queues
  const heavy = [];
  const light = [];

  for (const subj of SUBJECTS) {
    const items = [...(subjectQueues[subj.id] || [])];
    if (items.length === 0) continue;
    const entry = {
      subjectId: subj.id,
      isWeak: weakSet.has(subj.id),
      items,
      idx: 0,
    };
    if (HEAVY_SUBJECTS.has(subj.id)) {
      heavy.push(entry);
    } else {
      light.push(entry);
    }
  }

  // Sort weak subjects first inside each bucket, then by larger remaining count
  const sortBucket = (arr) =>
    arr.sort((a, b) => {
      if (a.isWeak !== b.isWeak) return a.isWeak ? -1 : 1;
      return b.items.length - a.items.length;
    });

  sortBucket(heavy);
  sortBucket(light);

  const result = [];
  let heavyCursor = 0;
  let lightCursor = 0;
  let turnHeavy = true;

  const pickNext = (bucket, cursorRef) => {
    const len = bucket.length;
    if (len === 0) return { item: null, nextCursor: 0 };
    for (let step = 0; step < len; step++) {
      const pos = (cursorRef + step) % len;
      const entry = bucket[pos];
      if (entry.idx < entry.items.length) {
        const picked = entry.items[entry.idx];
        entry.idx += 1;
        // Weak subjects get a second slot earlier when plenty remain
        const advance = entry.isWeak && entry.idx < entry.items.length && entry.idx % 2 === 1 ? 0 : 1;
        return { item: picked, nextCursor: (pos + advance) % len };
      }
    }
    return { item: null, nextCursor: cursorRef };
  };

  let guard = 0;
  while (guard < 500) {
    guard += 1;
    let picked = null;
    if (turnHeavy) {
      const res = pickNext(heavy, heavyCursor);
      picked = res.item;
      heavyCursor = res.nextCursor;
      if (!picked) {
        const fallback = pickNext(light, lightCursor);
        picked = fallback.item;
        lightCursor = fallback.nextCursor;
      }
    } else {
      const res = pickNext(light, lightCursor);
      picked = res.item;
      lightCursor = res.nextCursor;
      if (!picked) {
        const fallback = pickNext(heavy, heavyCursor);
        picked = fallback.item;
        heavyCursor = fallback.nextCursor;
      }
    }
    if (!picked) break;
    result.push(picked);
    turnHeavy = !turnHeavy;
  }

  return result;
}

/**
 * Generates a personalized, day-by-day Grade 12 exam preparation strategy
 * from today until examDate using the student's actual unfinished chapters across all 6 subjects.
 */
export function buildExamStrategy({ examDate, completedIds = [], profile = {}, isMy = false }) {
  const goalId = GOAL_OPTIONS.some((g) => g.id === profile.goal) ? profile.goal : "6d";
  const goalConfig = GOAL_OPTIONS.find((g) => g.id === goalId) || GOAL_OPTIONS[2];
  const dailyHours = DAILY_HOUR_OPTIONS.includes(Number(profile.dailyHours))
    ? Number(profile.dailyHours)
    : 4;
  const weakSubjects = Array.isArray(profile.weakSubjects)
    ? profile.weakSubjects.filter((id) => SUBJECTS_BY_ID[id]).slice(0, 3)
    : [];
  const weakSet = new Set(weakSubjects);
  const completedSet = new Set(completedIds);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const rawDaysLeft = computeDaysUntilExam(examDate);
  const totalPlanDays = Math.max(1, rawDaysLeft);

  // Gather per-subject chapter progress and remaining chapters
  const subjectQueues = {};
  const subjectStats = SUBJECTS.map((subj) => {
    const totalChapters = subj.chapters.length;
    const remaining = subj.chapters.filter((ch) => !completedSet.has(ch.id));
    subjectQueues[subj.id] = remaining.map((ch) => ({
      ...ch,
      subjectId: subj.id,
      subjectNameEn: subj.nameEn,
      subjectNameMm: subj.nameMm,
      shortCode: subj.shortCode,
      colorVar: subj.colorVar,
      kind: "chapter",
    }));
    return {
      subjectId: subj.id,
      nameEn: subj.nameEn,
      nameMm: subj.nameMm,
      shortCode: subj.shortCode,
      colorVar: subj.colorVar,
      totalChapters,
      completedChapters: totalChapters - remaining.length,
      remainingChapters: remaining.length,
      isWeak: weakSet.has(subj.id),
    };
  });

  const totalChaptersAll = subjectStats.reduce((sum, s) => sum + s.totalChapters, 0);
  const remainingChaptersAll = subjectStats.reduce((sum, s) => sum + s.remainingChapters, 0);
  const completedChaptersAll = totalChaptersAll - remainingChaptersAll;

  // Compute 3-phase day allocation scaled cleanly to totalPlanDays
  let phase1Days = 0;
  let phase2Days = 0;
  let phase3Days = 0;

  if (remainingChaptersAll === 0) {
    phase1Days = 0;
    phase2Days = Math.max(0, Math.round(totalPlanDays * 0.4));
    phase3Days = Math.max(1, totalPlanDays - phase2Days);
  } else if (totalPlanDays <= 5) {
    phase1Days = Math.max(1, Math.ceil(totalPlanDays * 0.5));
    phase2Days = Math.max(0, Math.floor((totalPlanDays - phase1Days) / 2));
    phase3Days = Math.max(0, totalPlanDays - phase1Days - phase2Days);
  } else if (totalPlanDays <= 14) {
    phase1Days = Math.max(2, Math.round(totalPlanDays * 0.55));
    phase2Days = Math.max(1, Math.round(totalPlanDays * 0.25));
    phase3Days = Math.max(1, totalPlanDays - phase1Days - phase2Days);
  } else {
    phase1Days = Math.max(4, Math.round(totalPlanDays * goalConfig.phase1Ratio));
    phase2Days = Math.max(3, Math.round(totalPlanDays * goalConfig.phase2Ratio));
    phase3Days = Math.max(3, totalPlanDays - phase1Days - phase2Days);
    // If very few chapters remain, don't stretch Phase 1 needlessly — shift extra days to Practice & Exams
    const maxUsefulPhase1 = Math.max(2, remainingChaptersAll);
    if (phase1Days > maxUsefulPhase1) {
      const extra = phase1Days - maxUsefulPhase1;
      phase1Days = maxUsefulPhase1;
      const addP2 = Math.floor(extra * 0.45);
      phase2Days += addP2;
      phase3Days += extra - addP2;
    }
  }

  // Build Phase 1 interleaved chapter queue
  const chapterQueue = buildInterleavedChapterQueue(subjectQueues, weakSet);

  // Build prioritized Practice Centers pool (weak subjects first)
  const orderedSubjects = [...SUBJECTS].sort((a, b) => {
    const aw = weakSet.has(a.id) ? 0 : 1;
    const bw = weakSet.has(b.id) ? 0 : 1;
    return aw - bw;
  });

  const practicePool = [];
  const maxCenters = Math.max(...orderedSubjects.map((s) => s.centers.length));
  for (let i = 0; i < maxCenters; i++) {
    for (const subj of orderedSubjects) {
      if (subj.centers[i]) {
        practicePool.push({
          ...subj.centers[i],
          subjectId: subj.id,
          subjectNameEn: subj.nameEn,
          subjectNameMm: subj.nameMm,
          shortCode: subj.shortCode,
          colorVar: subj.colorVar,
          kind: "center",
        });
      }
    }
  }

  // Build prioritized Mock Exams pool (prefer recent / prediction papers + weak subjects first)
  const examPool = [];
  const maxExams = Math.max(...orderedSubjects.map((s) => s.exams.length));
  for (let i = 0; i < maxExams; i++) {
    for (const subj of orderedSubjects) {
      // Pick from newest/highest mock down for strong exam prep, or alternate Foundation -> Distinction
      const exams = subj.exams;
      if (exams[i]) {
        const pickIdx = goalId === "6d" ? exams.length - 1 - i : i;
        const chosen = exams[pickIdx];
        examPool.push({
          ...chosen,
          subjectId: subj.id,
          subjectNameEn: subj.nameEn,
          subjectNameMm: subj.nameMm,
          shortCode: subj.shortCode,
          colorVar: subj.colorVar,
          kind: "exam",
        });
      }
    }
  }

  // Assemble the full Day-by-Day Schedule
  const days = [];
  let chapterCursor = 0;
  let centerCursor = 0;
  let examCursor = 0;

  for (let d = 0; d < totalPlanDays; d++) {
    const dateObj = addDays(today, d);
    const dayNum = d + 1;
    let phase = 1;
    let phaseLabelEn = "Phase 1 · Core Chapters";
    let phaseLabelMm = "အဆင့် (၁) · ပြဋ္ဌာန်းအခန်းများ ပြီးစီးရန်";
    const items = [];
    let focusNoteEn = "";
    let focusNoteMm = "";

    if (d < phase1Days) {
      phase = 1;
      // Distribute remaining chapters evenly across remaining phase 1 days
      const daysLeftInP1 = phase1Days - d;
      const chaptersLeft = chapterQueue.length - chapterCursor;
      const countToday = Math.ceil(chaptersLeft / daysLeftInP1);

      for (let k = 0; k < countToday && chapterCursor < chapterQueue.length; k++) {
        items.push(chapterQueue[chapterCursor]);
        chapterCursor += 1;
      }

      // On every 3rd day (or if 4+ hrs/day), pair with 1 quick practice center drill
      if ((dailyHours >= 4 || dayNum % 3 === 0) && practicePool.length > 0 && items.length <= 2) {
        items.push(practicePool[centerCursor % practicePool.length]);
        centerCursor += 1;
      }

      focusNoteEn =
        items.some((it) => weakSet.has(it.subjectId))
          ? "Priority weak-subject focus + active note-taking"
          : "Read textbook notes, highlight key definitions & flag tricky points";
      focusNoteMm =
        items.some((it) => weakSet.has(it.subjectId))
          ? "အားနည်းသော ဘာသာရပ်ကို ဦးစားပေးပြီး အဓိကအချက်များကို မှတ်စုထုတ်ပါ"
          : "သင်ခန်းစာအဓိကအချက်များကို ဖတ်ရှုပြီး မသေချာသည်များကို အမှားမှတ်စုတွင် မှတ်ထားပါ";
    } else if (d < phase1Days + phase2Days) {
      phase = 2;
      phaseLabelEn = "Phase 2 · Practice & Weak-Spot Repair";
      phaseLabelMm = "အဆင့် (၂) · လေ့ကျင့်ရေးစင်တာနှင့် အားနည်းချက်ပြင်ဆင်ခြင်း";

      const drillsToday = dailyHours >= 4 ? 2 : 1;
      for (let k = 0; k < drillsToday && practicePool.length > 0; k++) {
        items.push(practicePool[centerCursor % practicePool.length]);
        centerCursor += 1;
      }

      focusNoteEn =
        "Drill formulas, ခက်ဆစ်, Section A traps, and clear your Mistake Notebook";
      focusNoteMm =
        "ဖော်မြူလာ၊ ခက်ဆစ်၊ Section A မေးခွန်းတိုများ လေ့ကျင့်ပြီး အမှားမှတ်စုကို ပြန်နွှေးပါ";
    } else {
      phase = 3;
      const isFinalEve = d === totalPlanDays - 1 && totalPlanDays >= 4;
      phaseLabelEn = isFinalEve
        ? "Phase 3 · Final Light Review & Rest"
        : "Phase 3 · 100-Mark Exam Hall Sprint";
      phaseLabelMm = isFinalEve
        ? "အဆင့် (၃) · စာမေးပွဲမတိုင်မီ ပေါ့ပေါ့ပါးပါး ပြန်နွှေးခြင်းနှင့် အနားယူခြင်း"
        : "အဆင့် (၃) · အမှတ် ၁၀၀ ပြည့် စာမေးပွဲလေ့ကျင့်ခန်း";

      if (isFinalEve) {
        if (practicePool.length > 0) {
          items.push(practicePool[0]);
        }
        focusNoteEn =
          "Lightly review formulas, ခက်ဆစ်, and Mistake Notebook only. Sleep early (8 hrs) for peak exam focus!";
        focusNoteMm =
          "ဖော်မြူလာ၊ ခက်ဆစ်နှင့် အမှားမှတ်စုကိုသာ ပေါ့ပေါ့ပါးပါး ပြန်ကြည့်ပြီး စောစောအိပ်စက်အနားယူပါ။";
      } else {
        if (examPool.length > 0) {
          items.push(examPool[examCursor % examPool.length]);
          examCursor += 1;
        }
        if (dailyHours >= 6 && practicePool.length > 0) {
          items.push(practicePool[centerCursor % practicePool.length]);
          centerCursor += 1;
        }
        focusNoteEn =
          "Sit timed 3-hour exam conditions, check marking scheme, and flag any missed marks";
        focusNoteMm =
          "၃ နာရီ အချိန်ကိုက် ဖြေဆိုပြီး အမှတ်ပေးစည်းမျဉ်းဖြင့် စစ်ဆေးကာ မှားသည်များကို မှတ်သားပါ";
      }
    }

    days.push({
      dayNum,
      date: dateObj,
      dateLabel: formatCalendarDate(dateObj, isMy),
      isToday: d === 0,
      phase,
      phaseLabel: isMy ? phaseLabelMm : phaseLabelEn,
      items,
      focusNote: isMy ? focusNoteMm : focusNoteEn,
    });
  }

  // Phase metadata summary
  const phases = [];
  let cursor = 0;
  if (phase1Days > 0) {
    const start = addDays(today, cursor);
    const end = addDays(today, cursor + phase1Days - 1);
    phases.push({
      id: 1,
      days: phase1Days,
      range: formatShortRange(start, end, isMy),
      titleEn: "Phase 1 · Finish Chapters",
      titleMm: "အဆင့် (၁) · အခန်းများ ပြီးစီးရန်",
      descEn: `${remainingChaptersAll} unfinished chapters across 6 subjects`,
      descMm: `ဘာသာ ၆ ခုမှ ကျန်ရှိသော အခန်း ${remainingChaptersAll} ခန်း`,
    });
    cursor += phase1Days;
  }
  if (phase2Days > 0) {
    const start = addDays(today, cursor);
    const end = addDays(today, cursor + phase2Days - 1);
    phases.push({
      id: 2,
      days: phase2Days,
      range: formatShortRange(start, end, isMy),
      titleEn: "Phase 2 · Practice & Weak Spots",
      titleMm: "အဆင့် (၂) · လေ့ကျင့်ရေးနှင့် အားနည်းချက်",
      descEn: "Formulas, ခက်ဆစ်, drills & Mistake Notebook",
      descMm: "ဖော်မြူလာ၊ ခက်ဆစ်နှင့် အမှားမှတ်စု ပြန်နွှေးခြင်း",
    });
    cursor += phase2Days;
  }
  if (phase3Days > 0) {
    const start = addDays(today, cursor);
    const end = addDays(today, cursor + phase3Days - 1);
    phases.push({
      id: 3,
      days: phase3Days,
      range: formatShortRange(start, end, isMy),
      titleEn: "Phase 3 · 100-Mark Exam Hall",
      titleMm: "အဆင့် (၃) · ၁၀၀ မှတ် အစမ်းစာမေးပွဲ",
      descEn: "Timed full papers & final light revision",
      descMm: "၃ နာရီ အချိန်ကိုက် စာမေးပွဲများနှင့် နောက်ဆုံးပြန်နွှေးခြင်း",
    });
  }

  // Daily chapters pace & coach assessment
  const chaptersPerDay =
    phase1Days > 0 ? Number((remainingChaptersAll / phase1Days).toFixed(1)) : 0;
  const estHoursPerChapter = goalId === "6d" ? 1.5 : goalId === "3d" ? 1.25 : 1.0;
  const neededDailyHours = Number((chaptersPerDay * estHoursPerChapter).toFixed(1));

  let paceStatus = "balanced"; // "relaxed" | "balanced" | "intense"
  if (remainingChaptersAll === 0 || neededDailyHours <= dailyHours * 0.75) {
    paceStatus = "relaxed";
  } else if (neededDailyHours <= dailyHours * 1.15) {
    paceStatus = "balanced";
  } else {
    paceStatus = "intense";
  }

  return {
    daysLeft: rawDaysLeft,
    totalPlanDays,
    totalChaptersAll,
    completedChaptersAll,
    remainingChaptersAll,
    chaptersPerDay,
    dailyHours,
    neededDailyHours,
    paceStatus,
    goalConfig,
    weakSubjects,
    subjectStats,
    phases,
    days,
  };
}

export function formatStrategyShareText(strategy, studentName, examDate, isMy) {
  const header = isMy
    ? `Think Education (သင့်ပညာရေး) — ကိုယ်ပိုင် G12 စာမေးပွဲပြင်ဆင်မှု မဟာဗျူဟာ`
    : `Think Education — Personal Grade 12 Exam Preparation Strategy`;
  const who = studentName?.trim()
    ? isMy
      ? `ကျောင်းသား/သူ: ${studentName.trim()}`
      : `Student: ${studentName.trim()}`
    : "";
  const meta = isMy
    ? `စာမေးပွဲရက်: ${examDate} (${strategy.daysLeft} ရက်ကျန်) · ကျန်အခန်း: ${strategy.remainingChaptersAll}/${strategy.totalChaptersAll} · တစ်နေ့ ${strategy.dailyHours} နာရီ`
    : `Exam Date: ${examDate} (${strategy.daysLeft} days left) · Remaining Chapters: ${strategy.remainingChaptersAll}/${strategy.totalChaptersAll} · ${strategy.dailyHours} hrs/day`;

  const phaseLines = strategy.phases.map((p) =>
    isMy ? `• ${p.titleMm} (${p.range} · ${p.days} ရက်)` : `• ${p.titleEn} (${p.range} · ${p.days} days)`
  );

  const next7 = strategy.days.slice(0, 7).map((d) => {
    const names = d.items
      .map((it) => `${it.shortCode}: ${isMy ? it.titleMm || it.title : it.title}`)
      .join(" + ");
    return `${isMy ? `ရက် ${d.dayNum}` : `Day ${d.dayNum}`} (${d.dateLabel}): ${names}`;
  });

  return [
    header,
    who,
    meta,
    "",
    isMy ? "အဆင့် (၃) ဆင့် အစီအစဉ်:" : "3-Phase Roadmap:",
    ...phaseLines,
    "",
    isMy ? "လာမည့် ၇ ရက် စာလေ့လာရန် အစီအစဉ်:" : "Next 7 Days Study Schedule:",
    ...next7,
  ]
    .filter((line) => line !== undefined)
    .join("\n");
}
