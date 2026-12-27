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
        (/^(\.\.\/)+(?:EXAM\/)?index\.html$/i.test(raw) ||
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

  // Unified Navigation Bridge: route any remaining internal study link through the new
  // Think Education app shell so students NEVER fall into old standalone pages and the
  // top bar title, prev/next buttons, and Premium Exam Hall stay 100% in sync.
  if (inFrame) {
    document.addEventListener("click", function (ev) {
      if (ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      var target = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
      if (!target || target.hasAttribute("download")) return;
      var rawHref = (target.getAttribute("href") || "").trim();
      if (!rawHref || rawHref.charAt(0) === "#" || /^(mailto:|tel:|javascript:)/i.test(rawHref)) {
        return;
      }
      var resolved;
      try {
        resolved = new URL(rawHref, window.location.href);
      } catch {
        return;
      }
      if (resolved.origin !== window.location.origin) return;
      // Allow opening raw image/PDF assets directly if linked
      if (/\.(png|jpe?g|gif|webp|svg|pdf)$/i.test(resolved.pathname)) return;

      var path = resolved.pathname;
      var isLegacyHub =
        /\/(PHYSICS|CHEMISTRY|MATHEMATICS|BIOLOGY|ENGLISH|MYANMAR)\/(?:EXAM\/)?index\.html$/i.test(
          path
        ) || path === "/";

      ev.preventDefault();
      try {
        if (isLegacyHub) {
          window.parent.postMessage({ type: "THINK_CLOSE_VIEWER" }, "*");
        } else {
          window.parent.postMessage({ type: "THINK_NAVIGATE", pathname: path }, "*");
        }
      } catch {
        // ignore
      }
    });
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

  /* ==========================================================================
     ThinkMath — Offline Textbook Physics & Math Equation Renderer
     Turns raw E_th, a/b, and | pipes into clean stacked rows, real fractions,
     square-root radicals, and proper subscripts/superscripts.
     ========================================================================== */
  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function formatSubSupText(str) {
    str = str.replace(/([A-Za-z])_½/g, "$1<sub>½</sub>");
    str = str.replace(/\^\(([^)]+)\)/g, function (_, inner) {
      return "<sup>" + formatSubSupText(inner) + "</sup>";
    });
    str = str.replace(/\^([A-Za-z0-9γλθπ±−-]+)/g, function (_, inner) {
      return "<sup>" + inner + "</sup>";
    });
    str = str.replace(
      /([A-Za-zΑ-Ωα-ωΦΔημθλρωεγ])_([A-Za-z0-9]+(?:\.[0-9]+)?)/g,
      "$1<sub>$2</sub>"
    );
    return str;
  }

  // Safely format subscripts inside HTML strings without touching HTML tags
  function formatSubscripts(html) {
    if (!html) return "";
    return String(html)
      .split(/(<[^>]+>)/g)
      .map(function (part) {
        if (part.charAt(0) === "<") return part;
        return formatSubSupText(part);
      })
      .join("");
  }

  function findMatchingClose(s, openIdx) {
    var open = s[openIdx];
    var close = open === "(" ? ")" : open === "[" ? "]" : null;
    if (!close) return -1;
    var depth = 0;
    for (var i = openIdx; i < s.length; i++) {
      if (s[i] === open) depth++;
      else if (s[i] === close) {
        depth--;
        if (depth === 0) return i;
      }
    }
    return -1;
  }

  function stripOuterGroup(expr) {
    expr = expr.trim();
    while (
      (expr.charAt(0) === "(" && findMatchingClose(expr, 0) === expr.length - 1) ||
      (expr.charAt(0) === "[" && findMatchingClose(expr, 0) === expr.length - 1)
    ) {
      expr = expr.slice(1, -1).trim();
    }
    return expr;
  }

  function splitTopLevel(s) {
    var tokens = [];
    var buf = "";
    var depthP = 0;
    var depthB = 0;
    var i = 0;
    while (i < s.length) {
      var ch = s[i];
      if (ch === "(") {
        depthP++;
        buf += ch;
        i++;
        continue;
      }
      if (ch === ")") {
        depthP = Math.max(0, depthP - 1);
        buf += ch;
        i++;
        continue;
      }
      if (ch === "[") {
        depthB++;
        buf += ch;
        i++;
        continue;
      }
      if (ch === "]") {
        depthB = Math.max(0, depthB - 1);
        buf += ch;
        i++;
        continue;
      }

      if (depthP === 0 && depthB === 0) {
        var rest = s.slice(i);
        var m;
        if ((m = rest.match(/^(\s*(?:⇒|→|≈|=|∝|≥|≤|>|<)\s*)/))) {
          if (buf) tokens.push({ type: "term", val: buf });
          tokens.push({ type: "op", val: m[1].trim() });
          buf = "";
          i += m[1].length;
          continue;
        }
        if ((m = rest.match(/^(\s+(?:\+|−|±|∓|×)\s+)/))) {
          if (buf) tokens.push({ type: "term", val: buf });
          tokens.push({ type: "op", val: m[1].trim() });
          buf = "";
          i += m[1].length;
          continue;
        }
        if ((m = rest.match(/^(,\s+)/))) {
          if (buf) tokens.push({ type: "term", val: buf });
          tokens.push({ type: "op", val: "," });
          buf = "";
          i += m[1].length;
          continue;
        }
        if ((m = rest.match(/^(\s+where\s+|\s+or\s+|\s+then\s+)/i))) {
          if (buf) tokens.push({ type: "term", val: buf });
          tokens.push({ type: "word", val: m[1].trim() });
          buf = "";
          i += m[1].length;
          continue;
        }
      }
      buf += ch;
      i++;
    }
    if (buf) tokens.push({ type: "term", val: buf });
    return tokens;
  }

  function isProseSlash(s, slashIdx) {
    var around = s.slice(Math.max(0, slashIdx - 14), Math.min(s.length, slashIdx + 14));
    return /(?:vacuum\/air|Thermal\/Electrical|AC\/DC|DC\/AC|series\/parallel|rise\/fall|light\/dark|m\/s²?|rad\/s|km\/h|J\/kg)/i.test(
      around
    );
  }

  function findTopLevelSlash(s) {
    var depthP = 0;
    var depthB = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (ch === "(") depthP++;
      else if (ch === ")") depthP = Math.max(0, depthP - 1);
      else if (ch === "[") depthB++;
      else if (ch === "]") depthB = Math.max(0, depthB - 1);
      else if (ch === "/" && depthP === 0 && depthB === 0) {
        if (isProseSlash(s, i)) continue;
        return i;
      }
    }
    return -1;
  }

  function renderNoteGroup(fullGroup) {
    var inner = fullGroup.slice(1, -1).trim();
    if (inner.indexOf("=") !== -1 || findTopLevelSlash(inner) !== -1) {
      var m = inner.match(
        /^((?:in\s+vacuum\/air|in\s+air|relaxed\s+eye|general|since|or|for\s+n₁\s*>\s*n₂;\s*in\s+air)\s*:?)\s+(.+)$/i
      );
      if (m) {
        return (
          '<span class="te-eq-note"><span class="te-note-lbl">' +
          formatSubSupText(escapeHtml(m[1])) +
          "</span> " +
          parseTopLevel(m[2]) +
          "</span>"
        );
      }
      return '<span class="te-eq-note">' + parseTopLevel(inner) + "</span>";
    }
    return '<span class="te-eq-note">' + formatSubSupText(escapeHtml(inner)) + "</span>";
  }

  function parseTopLevel(s) {
    var parts = splitTopLevel(s);
    return parts
      .map(function (p) {
        if (p.type === "op") {
          if (p.val === "⇒" || p.val === "→") return '<span class="te-arrow">' + p.val + "</span>";
          if (p.val === ",") return '<span class="te-comma">,</span> ';
          return ' <span class="te-op">' + escapeHtml(p.val) + "</span> ";
        }
        if (p.type === "word") {
          return ' <span class="te-kw">' + escapeHtml(p.val) + "</span> ";
        }
        return renderTerm(p.val.trim());
      })
      .join("");
  }

  function renderTerm(t) {
    if (!t) return "";

    var slashIdx = findTopLevelSlash(t);
    if (slashIdx !== -1) {
      var left = t.slice(0, slashIdx).trim();
      var right = t.slice(slashIdx + 1).trim();

      var signPrefix = "";
      if (/^[−-]\s*/.test(left) && left.charAt(0) !== "(") {
        signPrefix = '<span class="te-op">−</span>';
        left = left.replace(/^[−-]\s*/, "");
      }

      var trailingNote = "";
      var noteMatch = right.match(
        /^(.*?)\s+([([](?:ideal|at constant Q|for small θ|f in metres|radially outward|n₁\s*>\s*n₂|m = [^)\]]+|J = [^)\]]+|relaxed eye:[^)\]]+|in vacuum\/air:[^)\]]+|for n₁[^)\]]+|or\s+[^)\]]+|since\s+[^)\]]+|general:[^)\]]+|real,[^)\]]+|apparent,[^)\]]+|Kelvin[^)\]]+|both cases[^)\]]+)[)\]])$/i
      );
      if (noteMatch) {
        right = noteMatch[1].trim();
        trailingNote = " " + renderNoteGroup(noteMatch[2]);
      }

      var numHtml = parseTopLevel(stripOuterGroup(left));
      var denHtml = parseTopLevel(stripOuterGroup(right));
      return (
        signPrefix +
        '<span class="te-frac"><span class="te-num">' +
        numHtml +
        '</span><span class="te-den">' +
        denHtml +
        "</span></span>" +
        trailingNote
      );
    }

    var out = "";
    var i = 0;
    while (i < t.length) {
      if (/^[A-Za-z]_½$/.test(t.slice(i, i + 3))) {
        out += escapeHtml(t[i]) + "<sub>½</sub>";
        i += 3;
        continue;
      }

      if (t[i] === "√" && t[i + 1] === "(") {
        var closeSqrt = findMatchingClose(t, i + 1);
        if (closeSqrt !== -1) {
          var innerSqrt = t.slice(i + 2, closeSqrt);
          out +=
            '<span class="te-sqrt"><span class="te-rad">√</span><span class="te-radicand">' +
            parseTopLevel(innerSqrt) +
            "</span></span>";
          i = closeSqrt + 1;
          continue;
        }
      }

      if (t[i] === "√" && /[A-Za-z0-9]/.test(t[i + 1] || "")) {
        var jSqrt = i + 1;
        while (jSqrt < t.length && /[A-Za-z0-9₀-₉]/.test(t[jSqrt])) jSqrt++;
        out +=
          '<span class="te-sqrt"><span class="te-rad">√</span><span class="te-radicand">' +
          escapeHtml(t.slice(i + 1, jSqrt)) +
          "</span></span>";
        i = jSqrt;
        continue;
      }

      if (t[i] === "^" && t[i + 1] === "(") {
        var closePow = findMatchingClose(t, i + 1);
        if (closePow !== -1) {
          var innerPow = t.slice(i + 2, closePow).trim();
          if (findTopLevelSlash(innerPow) !== -1) {
            out += '<sup class="te-sup-frac">' + parseTopLevel(innerPow) + "</sup>";
          } else {
            out += "<sup>" + formatSubSupText(escapeHtml(innerPow)) + "</sup>";
          }
          i = closePow + 1;
          continue;
        }
      }

      if (t[i] === "(" || t[i] === "[") {
        var closeGrp = findMatchingClose(t, i);
        if (closeGrp !== -1) {
          var fullGroup = t.slice(i, closeGrp + 1);
          var innerGrp = t.slice(i + 1, closeGrp).trim();
          var nextChar = t[closeGrp + 1] || "";
          var prevChar = t[i - 1] || "";
          var isPowerAfter = /[²³⁴^]/.test(nextChar);
          var isFuncArg = /(?:sin|cos|tan|log₁₀|log|ln)\s*$/.test(t.slice(0, i));
          var isProseNote =
            /^(?:radially outward|for small|for n|n₁\s*>\s*n₂|f in metres|at constant|ideal|general:|in vacuum|since |or |m = |relaxed eye:|J = |real,|apparent,|convert |Temperatures |Kelvin|both cases)/i.test(
              innerGrp
            );

          if (isProseNote) {
            out += renderNoteGroup(fullGroup);
            i = closeGrp + 1;
            continue;
          }

          var hasFracInside =
            findTopLevelSlash(innerGrp) !== -1 ||
            (innerGrp.indexOf("/") !== -1 && !/vacuum\/air/i.test(innerGrp));
          var innerHtml = parseTopLevel(innerGrp);

          if (hasFracInside) {
            var isPureFrac =
              findTopLevelSlash(innerGrp) !== -1 && splitTopLevel(innerGrp).length === 1;
            if (isPureFrac && !isPowerAfter && !isFuncArg) {
              var needParens =
                nextChar === "(" || nextChar === "[" || prevChar === ")" || prevChar === "]";
              if (needParens) {
                out +=
                  '<span class="te-paren-group"><span class="te-paren">(</span>' +
                  innerHtml +
                  '<span class="te-paren">)</span></span>';
              } else {
                out += '<span class="te-frac-wrap">' + innerHtml + "</span>";
              }
            } else {
              out +=
                '<span class="te-paren-group"><span class="te-paren">(</span>' +
                innerHtml +
                '<span class="te-paren">)</span></span>';
            }
          } else {
            out += "(" + innerHtml + ")";
          }
          i = closeGrp + 1;
          continue;
        }
      }

      if (t[i] === "½") {
        out +=
          '<span class="te-frac te-frac-sm"><span class="te-num">1</span><span class="te-den">2</span></span>';
        i++;
        continue;
      }

      var j = i;
      while (j < t.length && "√([]½^".indexOf(t[j]) === -1) {
        if (t[j] === "_" && t[j + 1] === "½") break;
        j++;
      }
      if (j === i) {
        out += escapeHtml(t[i]);
        i++;
        continue;
      }
      var chunk = t.slice(i, j);
      if (t.indexOf("¬") === -1 && !/^[A-Z]\s*·\s*[A-Z]$/.test(chunk.trim())) {
        chunk = chunk.replace(/\s·\s/g, " × ");
      }
      out += formatSubSupText(escapeHtml(chunk));
      i = j;
    }

    return out;
  }

  var ROW_LABEL_RE =
    /^(Isothermal|Isochoric|Adiabatic|In air|Relaxed eye|Vacuum \/ Air|General|where|or|Series|Parallel|Approach|Recede|Water|Mercury|Conduction|Radiation|Isolated|Connected|Charging|Discharging|Astronomical|Terrestrial \(Galilean\)|Single-slit minima|Grating maxima|Interference bright|Diffraction dark|Joule Heating|Mains|Myanmar Mains|Fault|Biomass|Geothermal):\s*(.+)$/i;

  function formatEquationBlock(raw) {
    if (!raw) return "";
    var pre = String(raw)
      .replace(/\s+\(or\s+([^)]+)\)\s*$/i, " | or: $1")
      .replace(/\s+\(since\s+([^)]+)\)\s*$/i, " | where: $1")
      .replace(/\s+\(for\s+n₁\s*>\s*n₂;\s*in\s+air:\s*([^)]+)\)\s*$/i, " (n₁ > n₂) | In air: $1")
      .replace(/\s+\[relaxed eye:\s*([^\]]+)\]\s*$/i, " | Relaxed eye: M = $1")
      .replace(/\s+\(in vacuum\/air:\s*([^)]+)\)\s*$/i, " | Vacuum / Air: $1")
      .replace(/\s+\(general:\s*([^)]+)\)\s*$/i, " | General: $1")
      .replace(/\s+where\s+(ε₀\s*=|I₀\s*=|d\s*=)(.+)$/i, " | where: $1$2");

    var rows = pre
      .split(/\s+\|\s+|\s*;\s+/)
      .map(function (r) {
        return r.trim();
      })
      .filter(Boolean);

    var html = rows
      .map(function (row) {
        var lblMatch = row.match(ROW_LABEL_RE);
        if (lblMatch) {
          return (
            '<div class="te-eq-row"><span class="te-eq-label">' +
            escapeHtml(lblMatch[1]) +
            '</span><span class="te-eq-math">' +
            parseTopLevel(lblMatch[2]) +
            "</span></div>"
          );
        }
        return (
          '<div class="te-eq-row"><span class="te-eq-math">' + parseTopLevel(row) + "</span></div>"
        );
      })
      .join("");

    return '<div class="te-eq-stack">' + html + "</div>";
  }

  function formatInlineEquation(raw) {
    if (!raw) return "";
    var rows = String(raw)
      .split(/\s+\|\s+|\s*;\s+/)
      .map(function (r) {
        return r.trim();
      })
      .filter(Boolean);
    if (rows.length > 1) {
      return '<span class="te-inline-math">' + formatEquationBlock(raw) + "</span>";
    }
    var row = rows[0] || "";
    var lblMatch = row.match(ROW_LABEL_RE);
    if (lblMatch) {
      return (
        '<span class="te-inline-math"><span class="te-eq-label">' +
        escapeHtml(lblMatch[1]) +
        "</span> " +
        parseTopLevel(lblMatch[2]) +
        "</span>"
      );
    }
    return '<span class="te-inline-math">' + parseTopLevel(row) + "</span>";
  }

  function formatUnits(raw) {
    if (!raw) return "";
    return String(raw)
      .split(/\s+\|\s+/)
      .map(function (u) {
        return '<span class="unit-pill">' + formatSubSupText(escapeHtml(u.trim())) + "</span>";
      })
      .join(" ");
  }

  window.ThinkMath = {
    formatEquationBlock: formatEquationBlock,
    formatInlineEquation: formatInlineEquation,
    formatSubscripts: formatSubscripts,
    formatUnits: formatUnits,
  };
})();

