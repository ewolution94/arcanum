//#region packages/elements/src/choice-math.ts
function e(e, t, { multiple: n = !1, max: r = Infinity, only: i = /* @__PURE__ */ new Set() } = {}) {
	if (!n) return [t];
	if (e.includes(t)) return e.filter((e) => e !== t);
	if (i.has(t)) return [t];
	let a = e.filter((e) => !i.has(e));
	return a.length >= r ? [...e] : [...a, t];
}
function t(e, t, { multiple: n = !1, max: r = Infinity, only: i = /* @__PURE__ */ new Set() } = {}) {
	return !n || e.includes(t) || i.has(t) ? !1 : e.filter((e) => !i.has(e)).length >= r;
}
var n = (e) => e === null || e === "" ? [] : e.split(",").map((e) => e.trim()).filter(Boolean), r = (e) => e.join(",");
//#endregion
export { t as choiceFull, r as formatChoice, n as parseChoice, e as tapChoice };
