import { EwoElement as e, css as t, define as n, onPageLanguage as r, pageLanguage as i } from "./base.js";
//#region packages/elements/src/settings-sections.ts
var a = {
	en: {
		sections: "Sections",
		back: "Back"
	},
	de: {
		sections: "Bereiche",
		back: "Zurück"
	}
}, o = "<svg viewBox=\"0 0 24 24\" part=\"chevron\" aria-hidden=\"true\"><path d=\"m9 18 6-6-6-6\"/></svg>", s = t`
  :host { display: block; }
  [hidden] { display: none !important; }

  /* ── The phone: the list, then a page ── */

  /* A clip for the slide, a little wider than the content so focus rings stay whole. The sheet keeps
     one height from list to page: as tall as it gets, less its grip, header and Safari's toolbar room. */
  .sections-stage {
    margin-inline: -8px;
    padding-inline: 8px;
    overflow-x: clip;
    min-height: var(--ewo-sections-min-height, calc(min(92dvh, 900px) - 171px - env(safe-area-inset-bottom)));
  }
  @media (display-mode: standalone) {
    .sections-stage { min-height: var(--ewo-sections-min-height, calc(min(92dvh, 900px) - 119px - env(safe-area-inset-bottom))); }
  }

  .sections-rows { list-style: none; margin: 0; padding: 0; border-top: 1.5px solid var(--ewo-line-strong); }
  .sections-rows li { border-bottom: 1px solid var(--ewo-line); }
  .sections-row { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 52px; padding: 8px 0; text-align: left; }
  .sections-name { flex: none; font-size: 16px; font-weight: 600; }
  .sections-summary {
    flex: 1;
    min-width: 0;
    text-align: right;
    font-size: var(--ewo-text-sm);
    color: var(--ewo-fg-2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  svg { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .sections-row svg { flex: none; width: 18px; height: 18px; margin-right: -3px; color: var(--ewo-fg-2); }
  @media (hover: hover) and (pointer: fine) {
    .sections-row:hover .sections-name { text-decoration: underline; text-underline-offset: 3px; }
    .sections-row:hover svg { color: var(--ewo-fg); }
  }

  .sections-page { border-top: 1.5px solid var(--ewo-line-strong); }

  /* ── From 720 px: two panes ── */

  /* One height for every section, inside the sheet's card, so neither the card nor the tabs move. The
     clip keeps the slide from widening the sheet's scroller; the margin leaves room for focus rings. */
  .sections-panes {
    display: grid;
    grid-template-columns: var(--ewo-sections-tabs-width, 10.5rem) minmax(0, 1fr);
    height: var(--ewo-sections-height, max(240px, min(520px, calc(80dvh - 200px))));
    margin-inline: -6px;
    padding-inline: 6px;
    overflow: clip;
  }
  .sections-tabs {
    display: grid;
    align-content: start;
    gap: 2px;
    padding: 4px 14px 4px 0;
    border-right: 1px solid var(--ewo-line);
    overflow-y: auto;
    outline: none;
  }
  .sections-tab {
    min-height: 38px;
    padding: 6px 8px 6px 11px;
    border-left: 3px solid transparent;
    text-align: left;
    font-size: 15px;
    font-weight: 600;
    color: var(--ewo-fg-2);
  }
  .sections-tab[aria-selected='true'] { color: var(--ewo-fg); border-left-color: var(--ewo-fg); }
  @media (hover: hover) and (pointer: fine) {
    .sections-tab[aria-selected='false']:hover { color: var(--ewo-fg); }
  }
  .sections-pane { min-width: 0; overflow-y: auto; overscroll-behavior: contain; padding: 0 6px 12px 24px; }
  .sections-pane h3 {
    margin: 0;
    padding: 4px 0 8px;
    font-size: var(--ewo-text-sm);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    border-bottom: 1.5px solid var(--ewo-line-strong);
  }

  /* A short slide between the list and a page, and between sections: from the right going in, from
     the left coming back. */
  @media (prefers-reduced-motion: no-preference) {
    .sections-slide { animation: slide-in 200ms var(--ewo-ease, ease-out); }
    .sections-slide.sections-backwards { animation-name: slide-back; }
    .sections-pane.sections-slide { animation-duration: 160ms; }
  }
  @keyframes slide-in { from { opacity: 0; translate: 24px 0; } }
  @keyframes slide-back { from { opacity: 0; translate: -24px 0; } }
`, c = (e, t) => e.dataset.section || String(t), l = class extends e {
	static styles = [s];
	static observedAttributes = [
		"section",
		"label",
		"back-label"
	];
	#e;
	#t;
	#n;
	#r;
	#i;
	#a;
	#o;
	#s;
	#c;
	#l;
	#u;
	#d;
	#f = matchMedia("(min-width: 720px)");
	#p = null;
	#m = "null";
	#h = !1;
	#g = new MutationObserver(() => this.#x());
	#_;
	constructor() {
		super({
			mode: "open",
			slotAssignment: "manual"
		}), this.root.innerHTML = "\n      <div class=\"sections-stage\" part=\"stage\">\n        <div class=\"sections-view\">\n          <div class=\"sections-list\">\n            <ul class=\"sections-rows\" part=\"rows\"></ul>\n            <slot name=\"below\"></slot>\n          </div>\n          <div class=\"sections-page\" part=\"page\"><slot name=\"page\"></slot></div>\n        </div>\n      </div>\n      <div class=\"sections-panes\" part=\"panes\" hidden>\n        <div class=\"sections-tabs\" part=\"tabs\" role=\"tablist\" aria-orientation=\"vertical\" tabindex=\"-1\"></div>\n        <div class=\"sections-pane\" part=\"pane\" id=\"sections-pane\" role=\"tabpanel\">\n          <h3 part=\"pane-heading\"></h3>\n          <slot name=\"pane\"></slot>\n        </div>\n      </div>";
		let e = (e) => this.root.querySelector(e);
		this.#e = e(".sections-stage"), this.#t = e(".sections-view"), this.#n = e(".sections-list"), this.#r = e(".sections-rows"), this.#i = e(".sections-page"), this.#a = e(".sections-panes"), this.#o = e(".sections-tabs"), this.#s = e(".sections-pane"), this.#c = e(".sections-pane h3"), this.#l = e("slot[name=\"page\"]"), this.#u = e("slot[name=\"pane\"]"), this.#d = e("slot[name=\"below\"]");
		for (let e of [this.#t, this.#s]) e.addEventListener("animationend", (t) => t.target === e && e.classList.remove("sections-slide", "sections-backwards"));
		this.#r.addEventListener("click", (e) => {
			let t = e.target.closest(".sections-row");
			t && this.#D(t.dataset.key);
		}), this.#o.addEventListener("click", (e) => {
			let t = e.target.closest(".sections-tab");
			t && t.dataset.key !== this.#y() && this.#D(t.dataset.key);
		}), this.#o.addEventListener("keydown", (e) => this.#k(e));
	}
	connectedCallback() {
		this.#p = this.closest("ewo-sheet"), this.#g.observe(this, { childList: !0 }), this.#p && this.#g.observe(this.#p, {
			attributes: !0,
			attributeFilter: ["label"]
		}), this.#f.addEventListener("change", this.#N), (this.#p ?? this).addEventListener("keydown", this.#A), this.#p?.addEventListener("back", this.#j), this.#p?.addEventListener("close", this.#M), this.#_ = r(() => this.#x()), this.#x();
	}
	disconnectedCallback() {
		this.#g.disconnect(), this.#f.removeEventListener("change", this.#N), (this.#p ?? this).removeEventListener("keydown", this.#A), this.#p?.removeEventListener("back", this.#j), this.#p?.removeEventListener("close", this.#M), this.#p?.setPage(null), this.#m = "null", this.#p = null, this.#_?.();
	}
	attributeChangedCallback(e) {
		e === "section" && this.#h || this.isConnected && this.#x();
	}
	get section() {
		return this.getAttribute("section") ?? "";
	}
	set section(e) {
		e ? this.setAttribute("section", e) : this.removeAttribute("section");
	}
	get layout() {
		return this.#f.matches ? "panes" : "list";
	}
	back() {
		this.#O(!1);
	}
	#v() {
		return [...this.children].filter((e) => !e.hasAttribute("slot"));
	}
	#y() {
		let e = this.#v().map(c), t = this.section;
		return e.includes(t) ? t : this.layout === "panes" ? e[0] ?? "" : "";
	}
	#b() {
		let e = a[i()];
		return {
			sections: this.getAttribute("label") ?? e.sections,
			back: this.getAttribute("back-label") ?? e.back
		};
	}
	#x() {
		let e = this.#v();
		for (let t of e) this.#g.observe(t, {
			attributes: !0,
			attributeFilter: [
				"data-section",
				"data-name",
				"data-summary",
				"slot"
			]
		});
		this.#S(e), this.#C(e), this.#d.assign(...[...this.children].filter((e) => e.getAttribute("slot") === "below")), this.#w();
	}
	#S(e) {
		let t = e.map(c);
		[...this.#r.querySelectorAll(".sections-row")].map((e) => e.dataset.key).join("\n") !== t.join("\n") && (this.#r.innerHTML = t.map((e, t) => `<li><button type="button" class="sections-row" part="row" data-i="${t}"><b class="sections-name" part="name"></b><span class="sections-summary" part="summary" id="sections-summary-${t}"></span>${o}</button></li>`).join("")), e.forEach((e, n) => {
			let r = this.#r.querySelector(`[data-i="${n}"]`), i = e.dataset.name ?? "";
			r.dataset.key = t[n], r.setAttribute("aria-label", i), r.setAttribute("aria-describedby", `sections-summary-${n}`), r.querySelector(".sections-name").textContent = i, r.querySelector(".sections-summary").textContent = e.dataset.summary ?? "";
		});
	}
	#C(e) {
		let t = e.map(c);
		[...this.#o.querySelectorAll(".sections-tab")].map((e) => e.dataset.key).join("\n") !== t.join("\n") && (this.#o.innerHTML = t.map((e, t) => `<button type="button" class="sections-tab" part="tab" role="tab" id="sections-tab-${t}" aria-controls="sections-pane" data-i="${t}"></button>`).join("")), e.forEach((e, n) => {
			let r = this.#o.querySelector(`[data-i="${n}"]`);
			r.dataset.key = t[n], r.textContent = e.dataset.name ?? "";
		}), this.#o.setAttribute("aria-label", this.#b().sections);
	}
	#w(e) {
		let t = this.layout;
		this.getAttribute("layout") !== t && this.setAttribute("layout", t);
		let n = t === "panes", r = this.#v(), i = this.#y(), a = r.findIndex((e, t) => c(e, t) === i), o = r[a], s = o?.dataset.name ?? "";
		if (this.#e.hidden = n, this.#a.hidden = !n, n) {
			this.#l.assign(), this.#u.assign(...o ? [o] : []);
			for (let e of this.#o.querySelectorAll(".sections-tab")) {
				let t = e.dataset.key === i;
				e.setAttribute("aria-selected", String(t)), e.tabIndex = t ? 0 : -1;
			}
			this.#s.setAttribute("aria-labelledby", `sections-tab-${a}`), this.#c.textContent = s, e && (this.#s.scrollTo(0, 0), this.#T(this.#s, !1)), this.#m !== "null" && this.#p?.setPage(null), this.#m = "null";
			return;
		}
		this.#u.assign(), this.#l.assign(...o ? [o] : []), this.#n.hidden = !!o, this.#i.hidden = !o, e && this.#T(this.#t, e === "back");
		let l = o ? {
			title: s,
			line: this.#p?.getAttribute("label") ?? "",
			back: this.#b().back
		} : null, u = JSON.stringify(l);
		(e || u !== this.#m) && this.#p?.setPage(l, {
			turn: e,
			focus: e === "forward"
		}), this.#m = u;
	}
	#T(e, t) {
		e.classList.remove("sections-slide", "sections-backwards"), e.offsetWidth, e.classList.add("sections-slide"), e.classList.toggle("sections-backwards", t);
	}
	#E(e) {
		this.#h = !0, this.section = e, this.#h = !1, this.emit("section-change", { section: e });
	}
	#D(e) {
		this.#E(e), this.#p?.toTop(), this.#w("forward");
	}
	async #O(e) {
		let t = this.#y();
		t && this.layout !== "panes" && (this.#E(""), this.#p?.toTop(), this.#w("back"), [...this.#r.querySelectorAll(".sections-row")].find((e) => e.dataset.key === t)?.focus({
			preventScroll: !0,
			focusVisible: e
		}));
	}
	#k(e) {
		let t = this.#v().map(c), n = t.indexOf(this.#y());
		if (n < 0) return;
		let r = t.length - 1, i = {
			ArrowDown: n === r ? 0 : n + 1,
			ArrowUp: n === 0 ? r : n - 1,
			Home: 0,
			End: r
		}[e.key];
		i !== void 0 && (e.preventDefault(), this.#D(t[i]), this.#o.querySelector(`[data-i="${i}"]`)?.focus());
	}
	#A = (e) => {
		e.key === "Escape" && !e.defaultPrevented && this.layout !== "panes" && this.#y() && (e.preventDefault(), this.#O(!0));
	};
	#j = (e) => {
		e.target === this.#p && this.#O(e.detail?.key ?? !1);
	};
	#M = (e) => {
		e.target === this.#p && (this.#h = !0, this.section = "", this.#h = !1, this.#t.classList.remove("sections-slide", "sections-backwards"), this.#s.classList.remove("sections-slide", "sections-backwards"), this.#w());
	};
	#N = () => {
		this.#w(), this.emit("layout-change", { layout: this.layout });
	};
};
n("ewo-settings-sections", l);
//#endregion
export { l as EwoSettingsSections };
