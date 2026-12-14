import { EwoElement as e, css as t, define as n, pageLanguage as r } from "./base.js";
import { choiceFull as i, formatChoice as a, parseChoice as o, tapChoice as s } from "./choice-math.js";
//#region packages/elements/src/choice.ts
var c = "<svg viewBox=\"0 0 12 12\" width=\"12\" height=\"12\" aria-hidden=\"true\"><path d=\"M2.5 6.2 5 8.6 9.6 3.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>", l = t`
  :host {
    --_h: 44px;
    --_font: var(--ewo-text-sm);
    --_pad: 8px 10px;
    display: block;
  }
  :host([size='sm']) {
    --_h: 34px;
    --_font: var(--ewo-text-xs);
    --_pad: 6px 9px;
  }
  :host([disabled]) { opacity: 0.5; pointer-events: none; }

  .group {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: 6px;
  }
  :host([layout='wrap']) .group { display: flex; flex-wrap: wrap; }
  :host([layout='stack']) .group { grid-auto-flow: row; }

  button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-width: 0;
    min-height: var(--_h);
    padding: var(--_pad);
    border: 1px solid var(--ewo-line-strong);
    border-radius: var(--ewo-r-md);
    background: var(--ewo-bg-raised);
    color: var(--ewo-fg);
    font-size: var(--_font);
    font-weight: 500;
    line-height: 1.25;
    text-align: center;
    overflow-wrap: break-word;
    hyphens: auto;
    transition: background-color var(--ewo-dur-2) var(--ewo-ease), border-color var(--ewo-dur-2) var(--ewo-ease), color var(--ewo-dur-2) var(--ewo-ease);
  }
  :host([layout='wrap']) button { flex: 0 1 auto; }
  :host([layout='stack']) button { justify-content: flex-start; text-align: start; }
  @media (hover: hover) and (pointer: fine) {
    button:not([aria-checked='true']):not([aria-disabled='true']):hover { border-color: var(--ewo-fg-3); }
  }
  button[aria-checked='true'] { background: var(--ewo-invert); color: var(--ewo-invert-ink); border-color: transparent; }
  :host([tone='accent']) button[aria-checked='true'] { background: var(--ewo-accent); color: var(--ewo-accent-ink); }
  button[aria-disabled='true'] { color: var(--ewo-fg-3); cursor: default; }
  button:focus-visible { outline-offset: 2px; }

  /* The box in front of each option when several may be picked. */
  .box {
    display: grid;
    place-items: center;
    flex: none;
    width: 16px;
    height: 16px;
    border: 1.5px solid currentColor;
    border-radius: var(--ewo-r-xs);
  }
  .box svg { opacity: 0; }
  button[aria-checked='true'] .box svg { opacity: 1; }
  .text { min-width: 0; }
`, u = class extends e {
	static styles = [l];
	static formAssociated = !0;
	static observedAttributes = [
		"value",
		"label",
		"disabled",
		"multiple",
		"max",
		"required"
	];
	#e = this.attachInternals();
	#t = null;
	#n = document.createElement("div");
	#r = new MutationObserver(() => this.#s());
	constructor() {
		super(), this.#n.className = "group", this.#n.part.add("group"), this.#n.addEventListener("click", (e) => {
			let t = e.target.closest("button");
			t && this.#a(t.value, !1);
		}), this.#n.addEventListener("keydown", (e) => this.#o(e)), this.root.append(this.#n);
	}
	connectedCallback() {
		this.#r.observe(this, {
			childList: !0,
			subtree: !0,
			characterData: !0,
			attributes: !0
		}), this.#s();
	}
	disconnectedCallback() {
		this.#r.disconnect();
	}
	attributeChangedCallback() {
		this.isConnected && this.#s();
	}
	get value() {
		return this.multiple ? a(this.values) : this.values[0] ?? "";
	}
	set value(e) {
		e === "" || e == null ? this.removeAttribute("value") : this.setAttribute("value", e);
	}
	get values() {
		let e = new Set(this.options.map((e) => e.value)), t = o(this.getAttribute("value")).filter((t) => e.has(t));
		return this.multiple ? [...new Set(t)] : t.slice(0, 1);
	}
	set values(e) {
		this.value = a(e);
	}
	get options() {
		return this.#t ? this.#t : Array.from(this.querySelectorAll("option"), (e) => ({
			value: e.value,
			label: e.textContent?.trim() ?? e.value,
			only: e.hasAttribute("data-only")
		}));
	}
	set options(e) {
		this.#t = e, this.#s();
	}
	get multiple() {
		return this.flag("multiple");
	}
	set multiple(e) {
		this.flag("multiple", e);
	}
	get max() {
		let e = Number(this.getAttribute("max"));
		return Number.isInteger(e) && e > 0 ? e : Infinity;
	}
	set max(e) {
		Number.isFinite(e) ? this.setAttribute("max", String(e)) : this.removeAttribute("max");
	}
	get label() {
		return this.getAttribute("label") ?? "";
	}
	set label(e) {
		this.setAttribute("label", e);
	}
	get required() {
		return this.flag("required");
	}
	set required(e) {
		this.flag("required", e);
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
	get validity() {
		return this.#e.validity;
	}
	checkValidity() {
		return this.#e.checkValidity();
	}
	reportValidity() {
		return this.#e.reportValidity();
	}
	formResetCallback() {
		this.removeAttribute("value");
	}
	#i() {
		return {
			multiple: this.multiple,
			max: this.max,
			only: new Set(this.options.filter((e) => e.only).map((e) => e.value))
		};
	}
	#a(e, t) {
		let n = this.values, r = s(n, e, this.#i());
		if (a(r) === a(n)) return;
		this.values = r;
		let i = {
			value: r[0] ?? "",
			values: r
		};
		this.emit("input", i), this.emit("change", i), t && this.#n.querySelector("button[aria-checked='true']")?.focus();
	}
	#o(e) {
		if (this.multiple) return;
		let t = this.options, n = this.root.activeElement?.value, r = t.findIndex((e) => e.value === (n ?? this.values[0])), i = t.length - 1, a = e.key === "ArrowRight" || e.key === "ArrowDown" ? (r + 1) % t.length : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (r - 1 + t.length) % t.length : e.key === "Home" ? 0 : e.key === "End" ? i : -1;
		a < 0 || !t.length || (e.preventDefault(), this.#a(t[a].value, !0));
	}
	#s() {
		let e = this.options, t = this.values, n = this.multiple, a = this.#i(), o = Array.from(this.#n.querySelectorAll("button"));
		if (!(o.length === e.length && o.every((t, r) => t.value === e[r].value && t.dataset.mode === String(n)))) {
			this.#n.replaceChildren();
			for (let t of e) {
				let e = document.createElement("button");
				if (e.type = "button", e.value = t.value, e.dataset.mode = String(n), e.setAttribute("role", n ? "checkbox" : "radio"), e.part.add("option"), n) {
					let t = document.createElement("span");
					t.className = "box", t.part.add("box"), t.innerHTML = c, e.append(t);
				}
				let r = document.createElement("span");
				r.className = "text", e.append(r), this.#n.append(e);
			}
		}
		let s = n ? -1 : Math.max(0, e.findIndex((e) => e.value === t[0]));
		if (this.#n.querySelectorAll("button").forEach((r, o) => {
			let c = t.includes(e[o].value);
			r.querySelector(".text").textContent = e[o].label, r.setAttribute("aria-checked", String(c)), i(t, e[o].value, a) ? r.setAttribute("aria-disabled", "true") : r.removeAttribute("aria-disabled"), r.tabIndex = this.disabled ? -1 : n || o === s ? 0 : -1, r.part.toggle("selected", c);
		}), this.#e.role = n ? "group" : "radiogroup", this.#e.ariaLabel = this.label || null, this.#e.ariaDisabled = this.disabled ? "true" : null, this.#e.ariaRequired = this.required ? "true" : null, n && this.getAttribute("name")) {
			let e = new FormData();
			for (let n of t) e.append(this.getAttribute("name"), n);
			this.#e.setFormValue(t.length ? e : null);
		} else this.#e.setFormValue(t[0] ?? null);
		let l = this.#n.querySelector("button") ?? void 0;
		this.required && !t.length ? this.#e.setValidity({ valueMissing: !0 }, r() === "de" ? "Bitte wähle eine Antwort." : "Please pick an answer.", l) : this.#e.setValidity({});
	}
};
n("ewo-choice", u);
//#endregion
export { u as EwoChoice };
