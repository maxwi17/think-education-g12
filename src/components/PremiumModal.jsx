import { useState } from "react";
import {
  Calendar,
  Check,
  Crown,
  Download,
  FileBarChart2,
  FileCheck2,
  Flag,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

const VALID_UNLOCK_CODES = new Set([
  "THINK2026",
  "THINK-2026",
  "THINKPRO",
  "THINK-PRO",
  "TEACHER",
  "TEACHER-REVIEW",
  "SCHOLARSHIP",
]);

export function PremiumModal({
  open,
  onClose,
  isPremium,
  onSetPlan,
  lang,
  reasonFeature,
}) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const isMy = lang === "my";

  if (!open) return null;

  const handleApplyCode = (e) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    if (VALID_UNLOCK_CODES.has(cleaned)) {
      onSetPlan("premium");
      setMsg(
        isMy
          ? "Premium အထူးအဆင့် ဖွင့်ပြီးပါပြီ! စာမေးပွဲခန်းမ၊ ကိုယ်ပိုင်စာမေးပွဲ မဟာဗျူဟာနှင့် စမတ်လေ့ကျင့်ရေး ကိရိယာများကို အသုံးပြုနိုင်ပါပြီ။"
          : "Think Education Premium unlocked! Exam Hall, Personal Exam Strategy, and all Smart Revision tools are now active."
      );
      setCode("");
    } else {
      setMsg(
        isMy
          ? "ကုဒ်မမှန်ပါ။ စမ်းသပ်ရန် THINK2026 ဟု ရိုက်ထည့်နိုင်ပါသည်။"
          : "Code not recognized. For teacher/owner preview, try THINK2026."
      );
    }
  };

  const features = [
    {
      icon: Calendar,
      en: "Personal Exam Preparation Strategy — custom day-by-day timetable built from your exact days left, unfinished chapters across all 6 subjects, study hours, and weak subjects.",
      my: "ကိုယ်ပိုင် စာမေးပွဲပြင်ဆင်မှု မဟာဗျူဟာ — စာမေးပွဲရန် ကျန်ရက်နှင့် ဘာသာ (၆) ခုမှ ကျန်ရှိသော အခန်းများအပေါ်မူတည်၍ သင့်အတွက် သီးသန့် နေ့စဉ်စာလေ့လာရန် ဇယား။",
    },
    {
      icon: FileCheck2,
      en: "Matriculation Exam Hall (All 44 Full 100-Mark Exams) — timed papers, 2025–2026 predictions, and Distinction (80+) score tracking.",
      my: "တက္ကသိုလ်ဝင်တန်း အစမ်းစာမေးပွဲ ခန်းမ (စာမေးပွဲ ၄၄ စုံ) — အမှတ် ၁၀၀ ပြည့် စာမေးပွဲများ၊ ၂၀၂၅–၂၀၂၆ ခန့်မှန်းမေးခွန်းများနှင့် ရမှတ်မှတ်တမ်း။",
    },
    {
      icon: Flag,
      en: "Flag Mistakes & Automatic Mistake Notebook — capture wrong answers and re-practice only weak spots.",
      my: "အမှားမှတ်စု (Flag Mistakes) — မှားသွားသော မေးခွန်းများကို မှတ်သားပြီး အားနည်းချက်များကိုသာ ပြန်လည်လေ့ကျင့်နိုင်ခြင်း။",
    },
    {
      icon: RefreshCw,
      en: "Smart 1 / 3 / 7-Day Revision Queue — reminds you what to revise before you forget, plus Weak-Subject Coach.",
      my: "၁ / ၃ / ၇ ရက် စနစ်တကျ ပြန်လည်လေ့ကျင့်စနစ် — မမေ့ခင် ပြန်နွှေးရန် အလိုအလျောက် သတိပေးခြင်း။",
    },
    {
      icon: FileBarChart2,
      en: "Parent & Teacher Weekly Progress Report Card — 1-tap print or share on Viber/Telegram.",
      my: "မိဘ/ဆရာ ပြရန် ရမှတ်မှတ်တမ်း — Viber/Telegram တွင် ၁ ချက်နှိပ်ပြီး မျှဝေနိုင်ခြင်း။",
    },
    {
      icon: Download,
      en: "1-Tap Full 6-Subject Offline Download — study all lessons & 44 exams during power cuts.",
      my: "ဘာသာရပ် (၆) ခုလုံး အော့ဖ်လိုင်း ဒေါင်းလုဒ် — မီးပျက်ချိန်၊ အင်တာနက်မရှိချိန် အပြည့်အစုံ ဖတ်ရှုနိုင်ခြင်း။",
    },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Think Education Premium">
      <div className="premium-modal" onClick={(e) => e.stopPropagation()}>
        <div className="premium-modal-head">
          <div className="premium-head-left">
            <span className="premium-pill">
              <Crown size={13} />
              <span>{isPremium ? (isMy ? "PREMIUM ဖွင့်ပြီး" : "PREMIUM ACTIVE") : "THINK EDUCATION PREMIUM"}</span>
            </span>
            <h2>
              {isMy
                ? "သင်ခန်းစာအားလုံး အခမဲ့ — စာမေးပွဲခန်းမနှင့် စမတ်လေ့ကျင့်ရေး Premium"
                : "Learn All Chapters Free — Upgrade for Exam Hall & Smart Tools"}
            </h2>
            <p>
              {isMy
                ? "ဘာသာရပ် (၆) ခုလုံး၏ သင်ခန်းစာအခန်းများ၊ ဖော်မြူလာ၊ ခက်ဆစ်နှင့် လေ့ကျင့်ရေးစင်တာအားလုံးကို ကိုယ်တိုင် အခမဲ့ လေ့လာနိုင်ပါသည်။ Premium ဖြင့် အစမ်းစာမေးပွဲ (၄၄) စုံ၊ အမှားမှတ်စု၊ ၁/၃/၇ ရက် ပြန်လည်လေ့ကျင့်စနစ်နှင့် အော့ဖ်လိုင်းဒေါင်းလုဒ်ကို ဖွင့်လှစ်ပါ။"
                : "Every chapter, textbook unit, formula, ခက်ဆစ်, and practice center stays 100% free to learn by yourself. Upgrade to unlock the 44-Exam Hall, Mistake Tracking, Smart Revision, Report Cards, and Full Offline Download."}
            </p>
          </div>
          <button className="icon-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {reasonFeature && !isPremium && (
          <div className="premium-reason-banner">
            <Sparkles size={15} />
            <span>
              {isMy
                ? `“${reasonFeature}” သည် Premium အထူးအဆင့် ဝန်ဆောင်မှု ဖြစ်ပါသည်။`
                : `"${reasonFeature}" is part of Think Education Premium.`}
            </span>
          </div>
        )}

        <div className="premium-modal-body">
          <div className="premium-compare-grid">
            <div className="premium-plan-box free-box">
              <div className="plan-tag">{isMy ? "အခမဲ့ (FREE)" : "FREE FOREVER"}</div>
              <div className="plan-price">0 MMK</div>
              <div className="plan-sub">
                {isMy ? "ကိုယ်တိုင် အပြည့်အစုံ လေ့လာနိုင်သည်" : "Learn everything by yourself"}
              </div>
              <ul>
                <li><Check size={14} /> {isMy ? "ဘာသာရပ် (၆) ခု သင်ခန်းစာအခန်းများ အားလုံး" : "All 6 subjects' chapters & textbook units"}</li>
                <li><Check size={14} /> {isMy ? "ဖော်မြူလာ၊ ခက်ဆစ်နှင့် လေ့ကျင့်ရေးစင်တာအားလုံး" : "All formulas, definitions, ခက်ဆစ် & practice centers"}</li>
                <li><Check size={14} /> {isMy ? "နေ့စဉ် လေ့လာမှု Streak၊ မှတ်စုနှင့် ရှာဖွေမှု" : "Daily Study Streak, Notes & Search"}</li>
              </ul>
            </div>

            <div className="premium-plan-box pro-box">
              <div className="plan-tag pro-tag">{isMy ? "အထူးအဆင့် (PREMIUM)" : "EXAM YEAR PASS"}</div>
              <div className="plan-price">15,000 MMK</div>
              <div className="plan-sub">
                {isMy ? "စာမေးပွဲပြီးသည်အထိ တစ်ကြိမ်သာ (KBZPay / WavePay)" : "One-time until March exams · KBZPay / WavePay"}
              </div>
              <ul>
                {features.map((f, idx) => {
                  const Icon = f.icon;
                  return (
                    <li key={idx}>
                      <Icon size={14} />
                      <span>{isMy ? f.my : f.en}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="premium-unlock-box">
            <div className="unlock-header">
              <KeyRound size={15} />
              <strong>
                {isMy ? "Premium ကုဒ်ဖြင့် ဖွင့်ရန် / စမ်းသပ်ရန်" : "Have an Unlock Code? (or Owner/Teacher Preview)"}
              </strong>
            </div>

            {!isPremium ? (
              <>
                <form className="unlock-form" onSubmit={handleApplyCode}>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder={isMy ? "ကုဒ်ထည့်ပါ (ဥပမာ THINK2026)" : "Enter code (e.g. THINK2026)"}
                    aria-label="Premium unlock code"
                  />
                  <button type="submit" className="btn-emerald">
                    {isMy ? "ကုဒ်အတည်ပြုမည်" : "Unlock Premium"}
                  </button>
                </form>
                <div className="unlock-preview-row">
                  <button
                    type="button"
                    className="btn-lime-preview"
                    onClick={() => {
                      onSetPlan("premium");
                      setMsg(
                        isMy
                          ? "Premium စမ်းသပ်မုဒ် ဖွင့်လိုက်ပါပြီ!"
                          : "Premium Preview Mode enabled! Try Flag Mistakes, Smart Revision, and Report Card now."
                      );
                    }}
                  >
                    <Sparkles size={14} />
                    <span>{isMy ? "Premium စမ်းသပ်ကြည့်မည် (အခမဲ့)" : "Try Premium Preview Now (Free Demo)"}</span>
                  </button>
                  <span className="unlock-hint">
                    {isMy
                      ? "KBZPay/WavePay ဖြင့် ငွေလွှဲပြီးပါက Think Education သို့ ပြေစာပို့၍ ကုဒ်ရယူနိုင်ပါသည်။"
                      : "Students pay via KBZPay/WavePay, send receipt, and receive an unlock code. Scholarship codes are free for students in need."}
                  </span>
                </div>
              </>
            ) : (
              <div className="premium-active-bar">
                <div className="premium-active-status">
                  <ShieldCheck size={18} />
                  <span>
                    {isMy
                      ? "သင့်စက်တွင် Think Education Premium ဖွင့်ထားပြီးဖြစ်ပါသည်။"
                      : "Think Education Premium is active on this device."}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn-subtle-switch"
                  onClick={() => {
                    onSetPlan("free");
                    setMsg(
                      isMy
                        ? "အခမဲ့ (Free) မုဒ်သို့ ပြန်ပြောင်းပြီးပါပြီ။"
                        : "Switched back to Free Mode so you can preview the free student experience."
                    );
                  }}
                >
                  {isMy ? "Free မုဒ် ပြန်စမ်းမည်" : "Switch to Free Mode (Preview)"}
                </button>
              </div>
            )}

            {msg && <div className="unlock-feedback">{msg}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
