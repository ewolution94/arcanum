import { EwoElement as e, css as t, define as n, onPageLanguage as r, pageLanguage as i } from "./base.js";
import { areaAt as a, findHex as o, fullHex as s, hsvFor as c, hsvToHex as l, hueAt as u, keyed as d, parseHex as f, parseScreen as p, percent as m } from "./colour-picker-math.js";
//#region packages/elements/src/colour-picker.ts
var h = () => globalThis.EyeDropper, g = {
	en: {
		saturation: "Saturation",
		brightness: "Brightness",
		hue: "Hue",
		hex: "Hex",
		screen: "Pick from the screen",
		presets: "Presets"
	},
	de: {
		saturation: "Sättigung",
		brightness: "Helligkeit",
		hue: "Farbton",
		hex: "Hex",
		screen: "Vom Bildschirm wählen",
		presets: "Vorgaben"
	}
}, _ = "<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m12 9-8.414 8.414A2 2 0 0 0 3 18.828v1.344a2 2 0 0 1-.586 1.414A2 2 0 0 1 3.828 21h1.344a2 2 0 0 0 1.414-.586L15 12\"/><path d=\"m18 9 .4.4a1 1 0 1 1-3 3l-3.8-3.8a1 1 0 1 1 3-3l.4.4 3.4-3.4a1 1 0 1 1 3 3z\"/><path d=\"m2 22 .414-.414\"/></svg>", v = t`
  :host {
    --_h: var(--ewo-colour-picker-height, 160px);
    --_r: var(--ewo-colour-picker-radius, var(--ewo-r-sm));
    --_line: var(--ewo-colour-picker-line, var(--ewo-line-strong));
    display: grid;
    gap: 10px;
    min-width: 200px;
    color: var(--ewo-fg);
  }
  :host([disabled]) { opacity: 0.5; pointer-events: none; }
  [hidden] { display: none !important; }

  /* Saturation across, brightness up: white to the hue, then down to black. A size container, so
     the thumb moves in cqw and cqh: a transform, nothing measured. */
  .area {
    position: relative;
    height: var(--_h);
    border-radius: var(--_r);
    background: linear-gradient(to top, #000, rgb(0 0 0 / 0)), linear-gradient(to right, #fff, hsl(var(--_hue, 0) 100% 50%));
    outline: 1px solid var(--ewo-line);
    outline-offset: -1px;
    container-type: size;
    touch-action: none;
    cursor: crosshair;
    user-select: none;
    -webkit-user-select: none;
  }

  /* The strip: 44 px to hit, the rainbow in the middle. A vertical swipe on it still scrolls. */
  .hue {
    position: relative;
    height: 44px;
    container-type: inline-size;
    touch-action: pan-y;
    cursor: pointer;
    user-select: none;
    -webkit-user-select: none;
  }
  .track {
    position: absolute;
    inset-inline: 0;
    top: 50%;
    height: 14px;
    margin-top: -7px;
    border-radius: var(--_r);
    background: linear-gradient(to right, #f00, #ff0 16.667%, #0f0 33.333%, #0ff 50%, #00f 66.667%, #f0f 83.333%, #f00);
    outline: 1px solid var(--ewo-line);
    outline-offset: -1px;
  }

  /* Zero-sized anchors moved by a transform; the ring sits centred on each. */
  .pin { position: absolute; left: 0; top: 0; width: 0; height: 0; pointer-events: none; }
  .hue .pin { top: 50%; }
  .ring {
    position: absolute;
    left: -11px;
    top: -11px;
    width: 22px;
    height: 22px;
    border: 3px solid #fff;
    border-radius: 50%;
    outline: 1px solid rgb(0 0 0 / 0.55);
    outline-offset: 0;
    background: var(--_c, transparent);
  }
  .ring:focus-visible { outline: 1px solid rgb(0 0 0 / 0.55); outline-offset: 0; }
  .ring::after { content: ''; position: absolute; inset: -4px; border-radius: 50%; }
  .ring:focus-visible::after,
  .ring:has(.axis:focus-visible)::after { outline: var(--ewo-focus); outline-offset: 1px; }
  :host([dragging]) .ring { scale: 1.12; }
  .axis { position: absolute; inset: 0; border-radius: 50%; }
  .axis:focus-visible { outline: none; }

  .row { display: flex; gap: 8px; min-width: 0; }
  :host([nofield]) .row { display: none; }
  .field {
    flex: 1;
    min-width: 0;
    height: 44px;
    margin: 0;
    padding: 0 12px;
    border: 1px solid var(--_line);
    border-radius: var(--_r);
    background: var(--ewo-bg);
    color: inherit;
    /* 16 px: iOS zooms the page into anything smaller. */
    font: 500 16px/1 var(--ewo-mono);
    letter-spacing: 0.02em;
  }
  .field:focus-visible { outline-offset: 1px; }
  .drop {
    flex: none;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border: 1px solid var(--_line);
    border-radius: var(--_r);
    background: var(--ewo-bg-raised);
    color: var(--ewo-fg);
  }
  @media (hover: hover) and (pointer: fine) {
    .drop:hover { background: var(--ewo-fill-2); }
    .swatch:hover i { outline-color: var(--ewo-fg); }
  }

  .swatches { display: flex; flex-wrap: wrap; gap: 2px; margin-inline: -7px; }
  .swatches:empty { display: none; }
  .swatch { display: grid; place-items: center; width: 44px; height: 44px; border-radius: var(--_r); }
  .swatch i {
    width: 30px;
    height: 30px;
    border-radius: var(--_r);
    background: var(--_c);
    outline: 1px solid var(--ewo-line-strong);
    outline-offset: -1px;
  }
  .swatch[aria-pressed='true'] i { outline: 2px solid var(--ewo-colour-picker-chosen, var(--ewo-fg)); outline-offset: 2px; }

  @media (prefers-reduced-motion: no-preference) {
    .ring { transition: scale 140ms var(--ewo-ease); }
  }
`, y = class extends e {
	static styles = [v];
	static formAssociated = !0;
	static observedAttributes = [
		"value",
		"label",
		"disabled"
	];
	#e = this.attachInternals();
	#t = {
		h: 0,
		s: 0,
		v: 0
	};
	#n = "#000000";
	#r = "#000000";
	#i = null;
	#a = !1;
	#o = !1;
	#s = null;
	#c = null;
	#l = new MutationObserver(() => this.#D());
	#u = null;
	#d;
	#f;
	#p;
	#m;
	#h;
	#g;
	#_;
	#v;
	#y;
	#b;
	constructor() {
		super({
			mode: "open",
			delegatesFocus: !0
		}), this.root.innerHTML = `
      <div class="area" part="area">
        <div class="pin"><span class="ring" part="thumb"><span class="axis" data-axis="s" role="slider" aria-orientation="horizontal" aria-valuemin="0" aria-valuemax="100" tabindex="0"></span><span class="axis" data-axis="v" role="slider" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" tabindex="-1"></span></span></div>
      </div>
      <div class="hue" part="hue">
        <div class="track" part="track"></div>
        <div class="pin"><span class="ring" part="hue-thumb" role="slider" aria-orientation="horizontal" aria-valuemin="0" aria-valuemax="360" tabindex="0"></span></div>
      </div>
      <div class="row">
        <input class="field" part="field" type="text" inputmode="text" enterkeyhint="done" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
        <button class="drop" part="eyedropper" type="button" hidden>${_}</button>
      </div>
      <div class="swatches" part="swatches" role="group"></div>`;
		let e = (e) => this.root.querySelector(e);
		this.#d = e(".area"), this.#f = e(".area .pin"), this.#p = e(".area .ring"), this.#m = {
			s: e("[data-axis=\"s\"]"),
			v: e("[data-axis=\"v\"]")
		}, this.#h = e(".hue"), this.#g = e(".hue .pin"), this.#_ = e(".hue .ring"), this.#v = e(".field"), this.#y = e(".drop"), this.#b = e(".swatches"), this.#e.role = "group";
		for (let e of [this.#d, this.#h]) e.addEventListener("pointerdown", (t) => this.#A(t, e === this.#d ? "area" : "hue")), e.addEventListener("pointermove", (e) => this.#M(e)), e.addEventListener("pointerup", (e) => this.#P(e)), e.addEventListener("pointercancel", (e) => this.#F(e)), e.addEventListener("lostpointercapture", (e) => this.#F(e));
		this.#d.addEventListener("keydown", (e) => this.#k(e, e.target.dataset.axis === "v" ? "v" : "s")), this.#_.addEventListener("keydown", (e) => this.#k(e, "h")), this.#v.addEventListener("input", (e) => {
			e.stopPropagation(), this.#o = !0;
			let t = s(this.#v.value);
			t && this.#S(c(t, this.#t), !1);
		}), this.#v.addEventListener("paste", (e) => {
			let t = o(e.clipboardData?.getData("text/plain") ?? "");
			t && (e.preventDefault(), this.#S(c(t, this.#t)), this.#C());
		}), this.#v.addEventListener("change", (e) => {
			e.stopPropagation(), this.#w();
		}), this.#v.addEventListener("keydown", (e) => {
			e.key === "Enter" && this.#w();
		}), this.#v.addEventListener("blur", () => this.#w()), this.#y.addEventListener("click", () => void this.#T()), this.#b.addEventListener("click", (e) => {
			let t = e.target.closest("button"), n = t && f(t.value);
			n && (this.#S(c(n, this.#t)), this.#C());
		});
	}
	connectedCallback() {
		this.#l.observe(this, {
			childList: !0,
			subtree: !0,
			characterData: !0,
			attributes: !0
		}), this.#u = r(() => this.#E()), this.#i ??= this.#n, this.#y.hidden = !h(), this.#D(), this.#E();
	}
	disconnectedCallback() {
		this.#l.disconnect(), this.#u?.(), this.#u = null, this.#s = null, this.removeAttribute("dragging");
	}
	attributeChangedCallback(e) {
		if (e === "value") {
			this.#a || this.#x(this.getAttribute("value"));
			return;
		}
		this.#E();
	}
	get value() {
		return this.#n;
	}
	set value(e) {
		let t = f(e);
		t && this.setAttribute("value", t);
	}
	get swatches() {
		return (this.#c ?? Array.from(this.querySelectorAll("option"), (e) => ({
			value: e.value,
			label: e.textContent?.trim() || e.value
		}))).flatMap((e) => {
			let t = f(e.value);
			return t ? [{
				value: t,
				label: e.label || t
			}] : [];
		});
	}
	set swatches(e) {
		this.#c = e, this.#D();
	}
	get label() {
		return this.getAttribute("label") ?? "";
	}
	set label(e) {
		this.setAttribute("label", e);
	}
	get nofield() {
		return this.flag("nofield");
	}
	set nofield(e) {
		this.flag("nofield", e);
	}
	get disabled() {
		return this.flag("disabled");
	}
	set disabled(e) {
		this.flag("disabled", e);
	}
	get form() {
		return this.#e.form;
	}
	formResetCallback() {
		this.value = this.#i ?? "#000000";
	}
	#x(e) {
		let t = f(e);
		t && t !== this.#n && (this.#r = t, this.#t = c(t, this.#t), this.#n = t, this.#o = !1, this.#E());
	}
	#S(e, t = !0) {
		this.#t = e;
		let n = l(e), r = n !== this.#n;
		this.#n = n, t && (this.#o = !1), r && (this.#a = !0, this.setAttribute("value", n), this.#a = !1), this.#E(), r && this.emit("input", { value: n });
	}
	#C() {
		this.#n !== this.#r && (this.#r = this.#n, this.emit("change", { value: this.#n }));
	}
	#w() {
		let e = o(this.#v.value);
		e && e !== this.#n && this.#S(c(e, this.#t)), this.#o = !1, this.#E(), this.#C();
	}
	async #T() {
		let e = h();
		if (e) try {
			let t = p((await new e().open()).sRGBHex);
			if (!t) return;
			this.#S(c(t, this.#t)), this.#C();
		} catch {}
	}
	#E() {
		let { h: e, s: t, v: n } = this.#t, r = this.#n, a = r.toUpperCase(), o = i(), s = g[o];
		for (let t of [this.#d, this.#h]) t.style.setProperty("--_hue", e.toFixed(2));
		this.#f.style.transform = `translate(${(t * 100).toFixed(3)}cqw, ${((1 - n) * 100).toFixed(3)}cqh)`, this.#p.style.setProperty("--_c", r), this.#g.style.transform = `translateX(${(e / 360 * 100).toFixed(3)}cqw)`, this.#_.style.setProperty("--_c", `hsl(${e.toFixed(2)} 100% 50%)`);
		let c = this.disabled, l = (e, t, n, r) => {
			e.setAttribute("aria-label", t), e.setAttribute("aria-valuenow", String(n)), e.setAttribute("aria-valuetext", `${r}, ${a}`), c ? e.setAttribute("aria-disabled", "true") : e.removeAttribute("aria-disabled");
		};
		l(this.#m.s, s.saturation, Math.round(t * 100), m(t, o)), l(this.#m.v, s.brightness, Math.round(n * 100), m(n, o)), l(this.#_, s.hue, Math.round(e), `${Math.round(e)}°`);
		let u = this.#m.v.tabIndex === 0 ? "v" : "s";
		this.#m.s.tabIndex = c || u !== "s" ? -1 : 0, this.#m.v.tabIndex = c || u !== "v" ? -1 : 0, this.#_.tabIndex = c ? -1 : 0, this.#v.setAttribute("aria-label", s.hex), this.#v.disabled = c, this.#o || (this.#v.value = a), this.#y.setAttribute("aria-label", s.screen), this.#y.title = s.screen, this.#y.disabled = c, this.#b.setAttribute("aria-label", s.presets);
		for (let e of this.#b.querySelectorAll("button")) e.setAttribute("aria-pressed", String(e.value === r)), e.disabled = c;
		this.#e.ariaLabel = this.label || null, this.#e.ariaDisabled = c ? "true" : null, this.#e.setFormValue(r);
	}
	#D() {
		let e = this.swatches, t = Array.from(this.#b.querySelectorAll("button"));
		t.length === e.length && t.every((t, n) => t.value === e[n].value && t.getAttribute("aria-label") === e[n].label) || this.#b.replaceChildren(...e.map((e) => {
			let t = document.createElement("button");
			t.type = "button", t.className = "swatch", t.part.add("swatch"), t.value = e.value, t.title = e.label, t.setAttribute("aria-label", e.label);
			let n = document.createElement("i");
			return n.style.setProperty("--_c", e.value), t.append(n), t;
		})), this.#E();
	}
	#O(e) {
		let t = e === "s" ? "v" : "s";
		this.#m[e].tabIndex = 0, this.#m[t].tabIndex = -1, this.#m[e].focus({ preventScroll: !0 });
	}
	#k(e, t) {
		if (this.disabled || e.altKey || e.ctrlKey || e.metaKey) return;
		let n = d(this.#t, t, e.key, e.shiftKey);
		n && (e.preventDefault(), n.axis !== t && n.axis !== "h" && this.#O(n.axis), this.#S(n.hsv), this.#C());
	}
	#A(e, t) {
		if (this.disabled || this.#s || e.pointerType === "mouse" && e.button !== 0) return;
		let n = t === "area" ? this.#d : this.#h, r = e.pointerType === "touch";
		this.#s = {
			id: e.pointerId,
			on: t,
			box: n.getBoundingClientRect(),
			touch: r,
			active: !1,
			x0: e.clientX
		};
		try {
			n.setPointerCapture(e.pointerId);
		} catch {}
		(t === "area" || !r) && (e.preventDefault(), r || (t === "area" ? this.#m[this.#m.v.tabIndex === 0 ? "v" : "s"] : this.#_).focus({
			preventScroll: !0,
			focusVisible: !1
		}), this.#j(), this.#N(e));
	}
	#j() {
		this.#s.active = !0, this.setAttribute("dragging", "");
	}
	#M(e) {
		let t = this.#s;
		if (t && e.pointerId === t.id) {
			if (!t.active) {
				if (Math.abs(e.clientX - t.x0) < 3) return;
				this.#j();
			}
			this.#N(e);
		}
	}
	#N(e) {
		let t = this.#s;
		t.on === "area" ? this.#S(a(e.clientX, e.clientY, t.box, this.#t.h)) : this.#S({
			...this.#t,
			h: u(e.clientX, t.box)
		});
	}
	#P(e) {
		let t = this.#s;
		t && e.pointerId === t.id && (t.active || this.#N(e), this.#F(e));
	}
	#F(e) {
		let t = this.#s;
		if (!t || e.pointerId !== t.id) return;
		this.#s = null;
		let n = t.on === "area" ? this.#d : this.#h;
		n.hasPointerCapture(t.id) && n.releasePointerCapture(t.id), this.removeAttribute("dragging"), this.#C();
	}
};
n("ewo-colour-picker", y);
//#endregion
export { y as EwoColourPicker };
