/* Think Education (သင့်ပညာရေး) — Live Light/Dark Theme Sync + Auto Mistake Capture Bridge */
(function () {
  var STORAGE_KEY = "g12_study_studio_v1";
  var FREEMIUM_KEY = "think_ed_g12_freemium_v1";

  function applyTheme(theme) {
    var mode = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", mode);
  }

  function readStoredTheme() {
    try {
      var raw = localStorage.getItem(FREEMIUM_KEY) || localStorage.getItem(STORAGE_KEY);
      if (!raw) return "light";
      var parsed = JSON.parse(raw);
      return parsed && parsed.theme === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  }

  applyTheme(readStoredTheme());

  var inFrame = false;
  try {
    inFrame = window.self !== window.top;
  } catch {
    inFrame = true;
  }
  if (inFrame) {
    document.documentElement.classList.add("in-think-frame");
  }

  window.addEventListener("storage", function (ev) {
    if (ev.key === STORAGE_KEY || ev.key === FREEMIUM_KEY) {
      applyTheme(readStoredTheme());
    }
  });

  window.addEventListener("message", function (ev) {
    if (ev && ev.data && ev.data.type === "THINK_THEME") {
      applyTheme(ev.data.theme);
    }
  });

  function cleanLegacyHomeLinks() {
    if (!document.body) return;
    var anchors = document.querySelectorAll("a[href]");
    for (var i = 0; i < anchors.length; i++) {
      var a = anchors[i];
      var raw = (a.getAttribute("href") || "").trim();
      var isBrokenRoot = raw === "/";
      var isLegacyHome =
        inFrame &&
        (/^(\.\.\/)+index\.html$/i.test(raw) ||
          raw === "./index.html" ||
          raw === "index.html" ||
          raw === "../" ||
          raw === "../../");
      if (!isBrokenRoot && !isLegacyHome) continue;

      var parent = a.parentElement;
      a.remove();

      if (parent && parent !== document.body && parent.tagName !== "MAIN" && parent.tagName !== "HEADER") {
        var remaining = (parent.textContent || "").replace(/[·|•\-\s]/g, "");
        if (!remaining && !parent.querySelector("button, input, select, img, svg, a")) {
          parent.style.display = "none";
        }
      }
    }
  }

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", cleanLegacyHomeLinks);
  } else {
    cleanLegacyHomeLinks();
  }

  // Smart Auto-Capture Bridge: when a student answers a quiz question wrong inside an iframe,
  // notify the parent Think Education shell so Premium users can capture it into Mistake Notebook.
  if (inFrame && typeof MutationObserver !== "undefined") {
    var reported = {};
    function extractQuestionFromNode(el) {
      var card = el.closest(".q-card, .card, .question, .item, fieldset, li, article, section");
      if (!card) return "";
      var stem = card.querySelector(".q-stem, .stem, .q-text, .prompt, h3, h4, p, legend");
      var text = (stem ? stem.textContent : card.textContent) || "";
      text = text.replace(/\s+/g, " ").trim();
      if (text.length < 12) return "";
      return text.slice(0, 180);
    }

    function inspectWrong(node) {
      if (!node || node.nodeType !== 1) return;
      var cls = typeof node.className === "string" ? node.className : "";
      if (/\b(wrong|is-wrong|incorrect)\b/i.test(cls)) {
        var qText = extractQuestionFromNode(node);
        if (qText && !reported[qText]) {
          reported[qText] = true;
          try {
            window.parent.postMessage({ type: "THINK_AUTO_MISTAKE", questionText: qText }, "*");
          } catch {
            // ignore
          }
        }
      }
    }

    window.addEventListener("DOMContentLoaded", function () {
      var obs = new MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i++) {
          var m = mutations[i];
          if (m.type === "attributes" && m.attributeName === "class") {
            inspectWrong(m.target);
          } else if (m.type === "childList" && m.addedNodes) {
            for (var j = 0; j < m.addedNodes.length; j++) {
              var n = m.addedNodes[j];
              inspectWrong(n);
              if (n.nodeType === 1 && n.querySelectorAll) {
                var hits = n.querySelectorAll(".wrong, .is-wrong, .incorrect");
                for (var k = 0; k < hits.length; k++) inspectWrong(hits[k]);
              }
            }
          }
        }
      });
      if (document.body) {
        obs.observe(document.body, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ["class"],
        });
      }
    });
  }
})();
