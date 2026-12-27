import { useEffect, useRef, useState } from "react";
import {
  BookMarked,
  CalendarClock,
  Crown,
  Download,
  FileCheck2,
  Flag,
  Globe,
  LayoutGrid,
  Lock,
  Menu,
  Moon,
  Search,
  Sun,
  WifiOff,
  X,
} from "lucide-react";

export function TopNav({
  activeTab,
  onSelectTab,
  onOpenSearch,
  onOpenOffline,
  onOpenPremium,
  isPremium,
  revisionAlertCount,
  isOnline,
  canInstallPrompt,
  theme,
  onToggleTheme,
  lang,
  onToggleLang,
  savedCount,
  t,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuWrapRef = useRef(null);
  const isMy = lang === "my";

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onDocClick = (e) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const navItems = [
    { id: "home", label: isMy ? "ဘာသာရပ်များ" : "Subjects", icon: LayoutGrid },
    { id: "exams", label: isMy ? "စာမေးပွဲ" : "Exams", icon: FileCheck2, locked: !isPremium },
    {
      id: "revision",
      label: isMy ? "ပြန်နွှေးရန်" : "Revision",
      icon: Flag,
      locked: !isPremium,
      hasDot: isPremium && revisionAlertCount > 0,
    },
    { id: "planner", label: isMy ? "အစီအစဉ်" : "Planner", icon: CalendarClock },
  ];

  return (
    <>
      <header className="top-nav quiet-top-nav">
        <div className="top-nav-inner quiet-nav-inner">
          <button
            id="brand-home-btn"
            className="quiet-brand-btn"
            onClick={() => onSelectTab("home")}
            aria-label="Go to Think Education home"
          >
            <img
              src="./brand/think-education-symbol.png"
              alt=""
              aria-hidden="true"
              className="quiet-brand-symbol"
            />
            <span className="quiet-brand-name">{t.brandTitle}</span>
          </button>

          <nav className="quiet-nav-links" aria-label="Main navigation">
            {navItems.map(({ id, label, locked, hasDot }) => (
              <button
                key={id}
                id={`nav-${id}-btn`}
                className={`quiet-nav-link ${activeTab === id ? "active" : ""}`}
                onClick={() => onSelectTab(id)}
              >
                <span>{label}</span>
                {locked && <Lock size={11} className="quiet-nav-lock" aria-hidden="true" />}
                {hasDot && <span className="quiet-nav-dot" aria-hidden="true" />}
              </button>
            ))}
          </nav>

          <div className="quiet-nav-actions">
            <button
              id="global-search-btn"
              className="quiet-icon-btn"
              onClick={onOpenSearch}
              aria-label={t.searchBtn}
              title={`${t.searchBtn} (/)`}
            >
              <Search size={18} strokeWidth={1.8} />
            </button>

            <div className="quiet-menu-wrap" ref={menuWrapRef}>
              <button
                id="header-menu-btn"
                className={`quiet-icon-btn ${menuOpen ? "is-open" : ""}`}
                onClick={() => setMenuOpen((v) => !v)}
                aria-label={isMy ? "မီနူးဖွင့်ရန်" : "Open menu"}
                aria-expanded={menuOpen}
              >
                {menuOpen ? <X size={18} strokeWidth={1.8} /> : <Menu size={18} strokeWidth={1.8} />}
                {(!isOnline || canInstallPrompt) && !menuOpen && (
                  <span className="quiet-menu-indicator" aria-hidden="true" />
                )}
              </button>

              {menuOpen && (
                <div className="quiet-menu-popover" role="menu">
                  <button
                    id="menu-premium-btn"
                    role="menuitem"
                    className={`quiet-menu-item quiet-menu-plan ${isPremium ? "is-pro" : ""}`}
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenPremium("");
                    }}
                  >
                    <span className="quiet-menu-item-left">
                      <Crown size={15} />
                      <span>
                        {isPremium
                          ? isMy
                            ? "Think Education Premium"
                            : "Think Education Premium"
                          : isMy
                            ? "Premium အထူးအဆင့် ဖွင့်ရန်"
                            : "Unlock Premium"}
                      </span>
                    </span>
                    <span className={`quiet-plan-tag ${isPremium ? "active" : ""}`}>
                      {isPremium ? (isMy ? "ဖွင့်ပြီး" : "Active") : "PRO"}
                    </span>
                  </button>

                  <div className="quiet-menu-divider" />

                  <button
                    id="nav-saved-btn"
                    role="menuitem"
                    className={`quiet-menu-item ${activeTab === "saved" ? "is-active" : ""}`}
                    onClick={() => {
                      setMenuOpen(false);
                      onSelectTab("saved");
                    }}
                  >
                    <span className="quiet-menu-item-left">
                      <BookMarked size={15} />
                      <span>{t.navSaved}</span>
                    </span>
                    {savedCount > 0 && <span className="quiet-menu-meta">{savedCount}</span>}
                  </button>

                  <button
                    id="offline-app-btn"
                    role="menuitem"
                    className="quiet-menu-item"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenOffline();
                    }}
                  >
                    <span className="quiet-menu-item-left">
                      {isOnline ? <Download size={15} /> : <WifiOff size={15} />}
                      <span>{isMy ? "အော့ဖ်လိုင်း ဖုန်းအက်ပ်" : "Offline Phone App"}</span>
                    </span>
                    <span className="quiet-menu-meta">
                      {!isOnline ? (isMy ? "အော့ဖ်လိုင်း" : "Offline") : canInstallPrompt ? "Install" : ""}
                    </span>
                  </button>

                  <div className="quiet-menu-divider" />

                  <button
                    id="toggle-lang-btn"
                    role="menuitem"
                    className="quiet-menu-item"
                    onClick={onToggleLang}
                  >
                    <span className="quiet-menu-item-left">
                      <Globe size={15} />
                      <span>{isMy ? "ဘာသာစကား" : "Language"}</span>
                    </span>
                    <span className="quiet-menu-meta">{lang === "en" ? "မြန်မာ" : "English"}</span>
                  </button>

                  <button
                    id="toggle-theme-btn"
                    role="menuitem"
                    className="quiet-menu-item"
                    onClick={onToggleTheme}
                  >
                    <span className="quiet-menu-item-left">
                      {theme === "light" ? <Moon size={15} /> : <Sun size={15} />}
                      <span>{isMy ? "မြင်ကွင်းအရောင်" : "Appearance"}</span>
                    </span>
                    <span className="quiet-menu-meta">
                      {theme === "light"
                        ? isMy
                          ? "အမှောင်"
                          : "Dark"
                        : isMy
                          ? "အလင်း"
                          : "Light"}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {!isOnline && (
          <div className="offline-top-strip" role="status">
            <WifiOff size={14} />
            <span>{t.offlineBannerText}</span>
          </div>
        )}
      </header>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`mobile-nav-btn ${activeTab === id ? "active" : ""}`}
            onClick={() => onSelectTab(id)}
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
