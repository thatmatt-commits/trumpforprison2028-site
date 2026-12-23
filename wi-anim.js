/* Walk-in retheme animation layer (trial mockup, not live).
   Reveal on scroll, count-ups, a stamp moment, parallax bands,
   and the Road to Jail stop plan. Reduced motion: everything
   lands in its final state with no movement. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- reveal on scroll ---------- */
  var REVEAL = [
    "section.wrap", ".week-item", ".pwall-card", ".poster-card", ".entry",
    ".photo-strip figure", ".ledger-head", ".tool-sec", ".wi-spot", ".wi-band",
    ".nx-sitemap-grid a", ".bubble-card", ".cost-entry", ".song-sec",
    ".ledger-card", ".lib-book", ".brand-card", ".qa-head"
  ];
  var seen = new Set();
  REVEAL.forEach(function (sel) {
    document.querySelectorAll(sel).forEach(function (el) {
      if (seen.has(el) || el.closest(".nx-jail-scene")) return;
      seen.add(el);
      el.classList.add("wi-rv");
    });
  });
  /* alternate directions on card-like items for variety */
  document.querySelectorAll(".week-item, .pwall-card, .poster-card").forEach(function (el, i) {
    if (i % 3 === 1) el.classList.add("wi-rv-l");
    if (i % 3 === 2) el.classList.add("wi-rv-r");
  });
  document.querySelectorAll(".photo-strip figure, .wi-spot").forEach(function (el) {
    el.classList.add("wi-rv-z");
  });

  /* B6: one reveal level per section, never parent and child together,
     with a 60ms stagger across siblings, capped at five */
  document.querySelectorAll(".wi-rv").forEach(function (el) {
    if (el.parentElement && el.parentElement.closest(".wi-rv")) {
      el.classList.remove("wi-rv", "wi-rv-l", "wi-rv-r", "wi-rv-z");
    }
  });
  var byParent = new Map();
  document.querySelectorAll(".wi-rv").forEach(function (el) {
    var p = el.parentElement;
    if (!byParent.has(p)) byParent.set(p, []);
    byParent.get(p).push(el);
  });
  byParent.forEach(function (kids) {
    kids.forEach(function (el, i) {
      el.style.transitionDelay = (Math.min(i, 4) * 60) + "ms";
    });
  });

  var io = null;
  if ("IntersectionObserver" in window && !reduce) {
    var reveal = function (entries, obs) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("wi-in"); obs.unobserve(e.target); }
      });
    };
    io = new IntersectionObserver(reveal, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });
    /* Tall sections (2026-12-23 fix): an element much taller than the
       viewport can never reach 10 percent visibility, so the old single
       threshold left the 8,500px This Week section at opacity 0 forever
       on phones. Tall elements reveal at 2 percent instead. */
    var ioTall = new IntersectionObserver(reveal, { threshold: 0.02, rootMargin: "0px 0px -6% 0px" });
    document.querySelectorAll(".wi-rv").forEach(function (el) {
      if (el.offsetHeight > window.innerHeight * 1.2) ioTall.observe(el); else io.observe(el);
    });
  } else {
    document.querySelectorAll(".wi-rv").forEach(function (el) { el.classList.add("wi-in"); });
  }

  /* ---------- count-up on stat figures ---------- */
  function countUp(el) {
    var raw = el.textContent.trim();
    var m = raw.match(/^(\D*)([\d,]*\.?\d+)(.*)$/);
    if (!m) return;
    var target = parseFloat(m[2].replace(/,/g, ""));
    if (isNaN(target) || target === 0) return;
    var dec = (m[2].split(".")[1] || "").length;
    var comma = m[2].indexOf(",") > -1;
    function fmt(v) {
      var s = dec ? v.toFixed(dec) : String(Math.round(v));
      if (comma) s = Number(s).toLocaleString("en-US");
      return m[1] + s + m[3];
    }
    if (reduce) { el.textContent = fmt(target); return; }
    var t0 = null, dur = 950;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(target * e);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var statIO = ("IntersectionObserver" in window && !reduce)
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { countUp(e.target); statIO.unobserve(e.target); }
        });
      }, { threshold: 0.4 })
    : null;
  document.querySelectorAll(".stat b").forEach(function (el) {
    if (statIO) statIO.observe(el); else countUp(el);
  });

  /* ---------- stamp moment on the stats blocks ---------- */
  var stampText = /rap-sheet/.test(location.pathname) ? "On the Record"
                : /contact-reps/.test(location.pathname) ? "In the Count"
                : /epstein/.test(location.pathname) ? "From the Files"
                : /pardons/.test(location.pathname) ? "Signed & Sealed"
                : /books/.test(location.pathname) ? "In Print"
                : /claims/.test(location.pathname) ? "Checked" : null;
  if (stampText) {
    document.querySelectorAll(".stats").forEach(function (box) {
      var s = document.createElement("div");
      s.className = "wi-stamp";
      s.textContent = stampText;
      box.appendChild(s);
      if ("IntersectionObserver" in window && !reduce) {
        var so = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) {
              so.disconnect();
              /* B4: the stamp lands the moment the count-up settles (950ms),
                 and the stats block settles like paper as it hits */
              setTimeout(function () {
                s.classList.add("wi-in");
                box.classList.add("wi-settle");
              }, 950);
            }
          });
        }, { threshold: 0.35 });
        so.observe(box);
      } else { s.classList.add("wi-in"); }
    });
  }

  /* ---------- parallax: bands, the hero photo, and (B7) the interior spots ---------- */
  var plx = Array.prototype.slice.call(document.querySelectorAll(".wi-band img.plx"));
  var spotImgs = Array.prototype.slice.call(document.querySelectorAll(".wi-spot img"));
  var heroImg = document.querySelector(".hero-photo img");
  if (!reduce && (plx.length || heroImg || spotImgs.length)) {
    var ticking = false;
    function update() {
      ticking = false;
      var vh = window.innerHeight;
      plx.forEach(function (img) {
        var r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var off = (r.top + r.height / 2 - vh / 2) * -0.07;
        img.style.transform = "translateY(" + off.toFixed(1) + "px)";
      });
      /* B7: the interior spots drift on the same driver, clamped to the
         scale headroom (the spots were re-encoded under 250 KB first, C5) */
      spotImgs.forEach(function (img) {
        var fr = img.closest(".wi-frame") || img.parentElement;
        var r = fr.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var off = (r.top + r.height / 2 - vh / 2) * -0.07;
        off = Math.max(-16, Math.min(16, off));
        img.style.transform = "translateY(" + off.toFixed(1) + "px) scale(1.15)";
      });
      if (heroImg) {
        var hr = heroImg.getBoundingClientRect();
        if (hr.bottom > 0 && hr.top < vh) {
          var ho = Math.max(0, -hr.top) * 0.05;
          heroImg.style.transform = "translateY(" + ho.toFixed(1) + "px) scale(1.07)";
        }
      }
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ---------- Road to Jail: the walk-in stop plan ---------- */
  var pctEl = document.getElementById("inmate-pct");
  var stopsBox = document.getElementById("wi-stops");
  if (pctEl && stopsBox) {
    var STOPS = [
      { k: "Stop 1 of 6 · The Desk",        h: "Behind the desk",     s: "It starts where it always starts: the big chair, the flags, the grievance." },
      { k: "Stop 2 of 6 · On His Feet",     h: "Up from the desk",    s: "The walk begins. No motorcade for this one." },
      { k: "Stop 3 of 6 · Wardrobe",        h: "The suit comes off",  s: "Out of the navy, into the orange. Tailoring by the state." },
      { k: "Stop 4 of 6 · Cuffs",           h: "Cuffs on",            s: "Steel bracelets. Not gold, whatever he tells you." },
      { k: "Stop 5 of 6 · Shackles",        h: "Shackles on",         s: "Short steps from here to the door." },
      { k: "Stop 6 of 6 · End of the Road", h: "Behind bars",         s: "Home, at last. Now read what got him here." }
    ];
    var kEl = stopsBox.querySelector(".wi-stop-kicker");
    var hEl = stopsBox.querySelector(".wi-stop-head");
    var sEl = stopsBox.querySelector(".wi-stop-sub");
    var dots = stopsBox.querySelectorAll(".wi-dots i");
    var fills = [];
    dots.forEach(function (d) {
      var b = document.createElement("b");
      d.appendChild(b);
      fills.push(b);
    });
    var cur = -1, swapTimer = null;
    function setStop(idx) {
      kEl.textContent = STOPS[idx].k;
      hEl.textContent = STOPS[idx].h;
      sEl.textContent = STOPS[idx].s;
    }
    function syncStops() {
      var pct = parseFloat(pctEl.textContent) || 0;
      /* B3: the six segments fill continuously from the scene percentage */
      fills.forEach(function (b, i) {
        var fr = (pct - i * (100 / STOPS.length)) / (100 / STOPS.length);
        fr = Math.max(0, Math.min(1, fr));
        b.style.transform = "scaleX(" + fr.toFixed(3) + ")";
      });
      stopsBox.classList.toggle("at-end", pct >= 99);
      var idx = Math.min(STOPS.length - 1, Math.floor(pct / 100 * STOPS.length));
      if (pct >= 99) idx = STOPS.length - 1;
      if (idx !== cur) {
        var first = cur === -1;
        cur = idx;
        if (reduce || first) { setStop(idx); return; }
        /* B3: on a stop change the narration crossfades and rises */
        stopsBox.classList.add("wi-swapping");
        if (swapTimer) clearTimeout(swapTimer);
        swapTimer = setTimeout(function () {
          setStop(idx);
          stopsBox.classList.remove("wi-swapping");
        }, 130);
      }
    }
    syncStops();
    /* B2: the stop plan is driven by the percentage node itself.
       No polling loop: the observer returns the idle cost. */
    if ("MutationObserver" in window) {
      new MutationObserver(syncStops).observe(pctEl, { childList: true, characterData: true, subtree: true });
    } else {
      setInterval(syncStops, 120);
    }
  }

  /* ---------- B5: roll the termbar clock figures as they change ---------- */
  if (!reduce && "MutationObserver" in window) {
    ["tb-d", "tb-h", "tb-m", "tb-s"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      new MutationObserver(function () {
        el.classList.remove("wi-roll");
        void el.offsetWidth;
        el.classList.add("wi-roll");
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });
  }

  /* ---------- A9: filter the Sections panel directory as the visitor types ---------- */
  var panelFilter = document.getElementById("wi-panel-filter");
  var navGrid = document.getElementById("navGrid");
  if (panelFilter && navGrid) {
    panelFilter.addEventListener("input", function () {
      var q = panelFilter.value.trim().toLowerCase();
      navGrid.querySelectorAll("a").forEach(function (a) {
        a.style.display = (!q || a.textContent.toLowerCase().indexOf(q) > -1) ? "" : "none";
      });
    });
  }

  /* ---------- C6: contact step tracker, filled by the tool's own state ---------- */
  var stepsBox = document.getElementById("wi-steps");
  if (stepsBox) {
    var stepDone = function (name) {
      var st = stepsBox.querySelector('[data-step="' + name + '"]');
      if (st) st.classList.add("done");
    };
    var resultsBox = document.getElementById("results");
    if (resultsBox && "MutationObserver" in window) {
      new MutationObserver(function () {
        if (resultsBox.children.length) stepDone("find");
      }).observe(resultsBox, { childList: true, subtree: true });
    }
    var recipientLine = document.getElementById("recipientLine");
    if (recipientLine && "MutationObserver" in window) {
      new MutationObserver(function () {
        if (recipientLine.textContent.indexOf("find your three") === -1) stepDone("pick");
      }).observe(recipientLine, { childList: true, characterData: true, subtree: true });
    }
    var letterText = document.getElementById("letterText");
    if (letterText) {
      letterText.addEventListener("input", function () {
        if (letterText.value.trim().length > 0) stepDone("write");
      });
      var topicsBox = document.getElementById("topics");
      if (topicsBox) {
        topicsBox.addEventListener("click", function () {
          setTimeout(function () {
            if (letterText.value.trim().length > 0) stepDone("write");
          }, 60);
        });
      }
    }
    document.addEventListener("click", function (e) {
      if (!e.target.closest) return;
      if (e.target.closest("#copyOpenBtn, a[href*='resist.bot'], a[href^='mailto:']")) stepDone("send");
    });
  }

  /* ---------- C7: claims verdict distribution strip ---------- */
  var claimCards = document.querySelectorAll(".ledger-card.poster-card");
  var ledgerTools = document.querySelector(".ledger-tools");
  if (claimCards.length && ledgerTools) {
    var RATING_COLORS = {
      "False": "#c2521e", "Contradicted": "#8f3a12", "Not supported": "#c98d54",
      "Overstated": "#d98a3a", "Unverifiable": "#6a707c", "Unproven": "#3a3f47",
      "No evidence": "#141821"
    };
    var ratingCounts = {}, ratingOrder = [];
    var stripWrap = document.createElement("div");
    stripWrap.className = "wi-strip-wrap";
    var strip = document.createElement("div");
    strip.className = "wi-strip";
    strip.setAttribute("role", "group");
    strip.setAttribute("aria-label", "The 15 claims, one segment each, colored by verdict. Activate a segment to filter the ledger to that claim's topic and jump to the claim.");
    claimCards.forEach(function (card, i) {
      var stampEl = card.querySelector(".lc-stamp");
      var rating = stampEl ? stampEl.textContent.trim().replace(/\s+/g, " ") : "False";
      if (!ratingCounts[rating]) { ratingCounts[rating] = 0; ratingOrder.push(rating); }
      ratingCounts[rating]++;
      var seg = document.createElement("button");
      seg.type = "button";
      seg.style.background = RATING_COLORS[rating] || "#141821";
      seg.title = "Claim " + (i + 1) + ": " + rating;
      seg.setAttribute("aria-label", "Claim " + (i + 1) + ", rated " + rating + ". Filter to its topic and jump to it.");
      seg.addEventListener("click", function () {
        var chip = ledgerTools.querySelector('[data-lfilter="' + card.getAttribute("data-topic") + '"]');
        if (chip) chip.click();
        card.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      });
      strip.appendChild(seg);
    });
    var legend = document.createElement("p");
    legend.className = "wi-strip-legend";
    var legendParts = ratingOrder.map(function (r) { return ratingCounts[r] + " " + r; });
    legend.innerHTML = "<b>The shape of the ledger:</b> " + legendParts.join(" · ") + ". Tap a segment to filter to that claim's topic.";
    stripWrap.appendChild(strip);
    stripWrap.appendChild(legend);
    ledgerTools.parentNode.insertBefore(stripWrap, ledgerTools);
  }

  /* ---------- C8: books tap to turn spread ---------- */
  if (!reduce) {
    document.querySelectorAll(".plates").forEach(function (grid) {
      var front = null, back = null;
      grid.querySelectorAll(".plate").forEach(function (plate) {
        var tag = plate.querySelector(".pg-tag");
        if (!tag) return;
        var t = tag.textContent.toLowerCase();
        if (t.indexOf("front cover") > -1) front = plate;
        if (t.indexOf("back cover") > -1) back = plate;
      });
      if (!front || !back) return;
      var fImg = front.querySelector("img"), bImg = back.querySelector("img");
      if (!fImg || !bImg) return;
      var frontCap = front.querySelector("figcaption");
      var backCap = back.querySelector("figcaption");
      if (frontCap) frontCap.classList.add("wi-front-cap");
      var flip = document.createElement("div");
      flip.className = "wi-flip";
      flip.setAttribute("role", "button");
      flip.setAttribute("tabindex", "0");
      flip.setAttribute("aria-label", "Turn the book over to see the back cover");
      var inner = document.createElement("div");
      inner.className = "wi-flip-in";
      var faceF = document.createElement("div");
      faceF.className = "wi-face wi-front";
      var faceB = document.createElement("div");
      faceB.className = "wi-face wi-back";
      faceF.appendChild(fImg);
      faceB.appendChild(bImg);
      inner.appendChild(faceF);
      inner.appendChild(faceB);
      flip.appendChild(inner);
      front.insertBefore(flip, frontCap);
      var hint = document.createElement("span");
      hint.className = "wi-flip-hint";
      hint.textContent = "Tap the cover to turn it over";
      front.insertBefore(hint, frontCap);
      if (backCap) {
        backCap.classList.add("wi-back-cap");
        front.appendChild(backCap);
      }
      back.remove();
      var toggleFlip = function () {
        flip.classList.toggle("flipped");
        front.classList.toggle("wi-turned");
        hint.textContent = flip.classList.contains("flipped") ? "Tap to turn it back" : "Tap the cover to turn it over";
      };
      flip.addEventListener("click", toggleFlip);
      flip.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleFlip(); }
      });
    });
  }
})();
