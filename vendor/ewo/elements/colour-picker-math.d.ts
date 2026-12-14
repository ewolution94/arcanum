export type Hsv = {
    h: number;
    s: number;
    v: number;
};
export type Rgb = {
    r: number;
    g: number;
    b: number;
};
/** Which slider: the area's saturation (across) or value (up), or the strip's hue. */
export type Axis = 's' | 'v' | 'h';
/** '#rrggbb' from a hex as typed or pasted ('#FFE14A', 'ffe14a', ' #fe4 ', '#ffe14a;'), or null. */
export declare function parseHex(text: unknown): string | null;
/** Six digits, as they're typed: three wait for Enter, or the colour would jump on the way to six. */
export declare const fullHex: (text: string) => string | null;
/** A hex out of a pasted line ("color: #ffe14a;"), or the whole of it as one. */
export declare function findHex(text: string): string | null;
/** What EyeDropper gives: '#rrggbb', or rgb() in older builds. */
export declare function parseScreen(text: string): string | null;
export declare function hexToRgb(hex: string): Rgb;
export declare function rgbToHex({ r, g, b }: Rgb): string;
export declare function rgbToHsv({ r, g, b }: Rgb): Hsv;
export declare function hsvToRgb({ h, s, v }: Hsv): Rgb;
export declare const hsvToHex: (hsv: Hsv) => string;
/** The picker's HSV for a hex set from outside: unchanged when it already shows that hex; a grey keeps the hue it had, black the hue and saturation. */
export declare function hsvFor(hex: string, was: Hsv): Hsv;
/** A pointer at (x, y) over the area's box: saturation across, value up. */
export declare const areaAt: (x: number, y: number, box: {
    left: number;
    top: number;
    width: number;
    height: number;
}, h: number) => Hsv;
/** A pointer at x over the strip's box: the hue, 0 to 360. */
export declare const hueAt: (x: number, box: {
    left: number;
    width: number;
}) => number;
/**
 * A key on one of the sliders: the new HSV and the axis it moved, or null for a key it leaves alone.
 * On the area the arrows move saturation (across) and value (up and down) from either of its two
 * sliders; Page Up and Page Down, Home and End move the focused one. Arrows step 1 % (the hue 1°),
 * Shift ten times that, Page Up and Down ten.
 */
export declare function keyed(hsv: Hsv, axis: Axis, key: string, shift?: boolean): {
    hsv: Hsv;
    axis: Axis;
} | null;
/** 0.62 → '62%' (English) or '62 %' (German). */
export declare function percent(n: number, lang: 'en' | 'de'): string;
