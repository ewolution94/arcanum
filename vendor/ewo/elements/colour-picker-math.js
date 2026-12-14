//#region packages/elements/src/colour-picker-math.ts
var e = (e, t = 0, n = 1) => Math.min(n, Math.max(t, e));
function t(e) {
	if (typeof e != "string") return null;
	let t = /^\s*#?\s*([0-9a-f]{6}|[0-9a-f]{3})\s*;?\s*$/i.exec(e);
	if (!t) return null;
	let n = t[1].toLowerCase();
	return `#${n.length === 3 ? [...n].map((e) => e + e).join("") : n}`;
}
var n = (e) => /^\s*#?\s*[0-9a-f]{6}\s*;?\s*$/i.test(e) ? t(e) : null;
function r(e) {
	let n = t(e);
	if (n) return n;
	let r = /#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z])/i.exec(e);
	return r ? t(r[0]) : null;
}
function i(e) {
	let n = t(e);
	if (n) return n;
	let r = /^\s*rgba?\(\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)/i.exec(e);
	return r ? o({
		r: Number(r[1]),
		g: Number(r[2]),
		b: Number(r[3])
	}) : null;
}
function a(e) {
	let t = parseInt(e.slice(1, 7), 16);
	return {
		r: t >> 16 & 255,
		g: t >> 8 & 255,
		b: t & 255
	};
}
function o({ r: t, g: n, b: r }) {
	return `#${[
		t,
		n,
		r
	].map((t) => Math.round(e(t, 0, 255)).toString(16).padStart(2, "0")).join("")}`;
}
function s({ r: e, g: t, b: n }) {
	let r = e / 255, i = t / 255, a = n / 255, o = Math.max(r, i, a), s = o - Math.min(r, i, a), c = 0;
	return s && (c = 60 * (o === r ? (i - a) / s % 6 : o === i ? (a - r) / s + 2 : (r - i) / s + 4), c < 0 && (c += 360)), {
		h: c,
		s: o ? s / o : 0,
		v: o
	};
}
function c({ h: e, s: t, v: n }) {
	let r = (r) => {
		let i = (r + e / 60) % 6;
		return 255 * (n - n * t * Math.max(0, Math.min(i, 4 - i, 1)));
	};
	return {
		r: r(5),
		g: r(3),
		b: r(1)
	};
}
var l = (e) => o(c(e));
function u(e, t) {
	if (l(t) === e) return t;
	let n = s(a(e));
	return n.v === 0 ? {
		h: t.h,
		s: t.s,
		v: 0
	} : n.s === 0 ? {
		h: t.h,
		s: 0,
		v: n.v
	} : n;
}
var d = (t, n, r, i) => ({
	h: i,
	s: e((t - r.left) / Math.max(1, r.width)),
	v: 1 - e((n - r.top) / Math.max(1, r.height))
}), f = (t, n) => 360 * e((t - n.left) / Math.max(1, n.width));
function p(t, n, r, i = !1) {
	let a = i ? 10 : 1;
	if (n === "h") {
		let i = Math.round(t.h), o = r === "ArrowRight" || r === "ArrowUp" ? i + a : r === "ArrowLeft" || r === "ArrowDown" ? i - a : r === "PageUp" ? i + 10 : r === "PageDown" ? i - 10 : r === "Home" ? 0 : r === "End" ? 360 : null;
		return o === null ? null : {
			hsv: {
				...t,
				h: e(o, 0, 360)
			},
			axis: n
		};
	}
	let o = (n, r) => ({
		hsv: {
			...t,
			[n]: e((Math.round(t[n] * 100) + r) / 100)
		},
		axis: n
	}), s = (e, n) => ({
		hsv: {
			...t,
			[e]: n
		},
		axis: e
	});
	switch (r) {
		case "ArrowRight": return o("s", a);
		case "ArrowLeft": return o("s", -a);
		case "ArrowUp": return o("v", a);
		case "ArrowDown": return o("v", -a);
		case "PageUp": return o(n, 10);
		case "PageDown": return o(n, -10);
		case "Home": return s(n, 0);
		case "End": return s(n, 1);
		default: return null;
	}
}
var m = /* @__PURE__ */ new Map();
function h(e, t) {
	let n = m.get(t);
	return n || m.set(t, n = new Intl.NumberFormat(t === "de" ? "de-DE" : "en-GB", {
		style: "percent",
		maximumFractionDigits: 0
	})), n.format(e);
}
//#endregion
export { d as areaAt, r as findHex, n as fullHex, a as hexToRgb, u as hsvFor, l as hsvToHex, c as hsvToRgb, f as hueAt, p as keyed, t as parseHex, i as parseScreen, h as percent, o as rgbToHex, s as rgbToHsv };
