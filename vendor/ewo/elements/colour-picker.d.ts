import { EwoElement } from './base';
export type ColourSwatch = {
    value: string;
    label: string;
};
/**
 * A colour picked by eye: a saturation and brightness area, a hue strip, a hex field, an eyedropper
 * where the browser has one, and optional preset swatches. The value is '#rrggbb'.
 *
 * @tagname ewo-colour-picker
 * @attr {string} value - The colour, '#rrggbb' (a three-digit hex is taken too). Default '#000000'.
 * @attr {string} label - Accessible name of the whole picker.
 * @attr {string} name - Form field name.
 * @attr {boolean} nofield - No hex field or eyedropper: for a page that has its own field beside it.
 * @attr {boolean} disabled
 * @prop {ColourSwatch[]} swatches - Preset colours, `{ value, label }`; or write `<option value="#rrggbb">Name</option>` children.
 * @slot - `<option value="#rrggbb">Name</option>` elements, one per preset swatch.
 * @fires input - `detail: { value }` while dragging and typing, each time the hex changes.
 * @fires change - `detail: { value }` once the user lets go, presses a key, picks a swatch or the screen, or leaves the field (Enter too), if the colour changed.
 * @cssprop [--ewo-colour-picker-height=160px] - The area's height.
 * @cssprop [--ewo-colour-picker-radius=var(--ewo-r-sm)] - Corners of the area, the strip, the field and the buttons.
 * @cssprop [--ewo-colour-picker-line=var(--ewo-line-strong)] - The field's and the buttons' border.
 * @cssprop [--ewo-colour-picker-chosen=var(--ewo-fg)] - The ring round the swatch that is the colour now.
 * @csspart area - Saturation and brightness.
 * @csspart thumb - The ring on the area.
 * @csspart hue - The hue strip's hit area.
 * @csspart track - The hue strip's rainbow.
 * @csspart hue-thumb - The ring on the strip.
 * @csspart field - The hex field.
 * @csspart eyedropper - The button that picks from the screen.
 * @csspart swatches - The row of presets.
 * @csspart swatch - Each preset; the one that is the colour now has `aria-pressed="true"`.
 */
export declare class EwoColourPicker extends EwoElement {
    #private;
    static styles: CSSStyleSheet[];
    static formAssociated: boolean;
    static observedAttributes: string[];
    constructor();
    connectedCallback(): void;
    disconnectedCallback(): void;
    attributeChangedCallback(name: string): void;
    /** The colour, '#rrggbb'. Anything that isn't a hex is ignored. */
    get value(): string;
    set value(v: string);
    /** Preset colours. Set it from JS, or leave it and write <option> children. */
    get swatches(): ColourSwatch[];
    set swatches(list: ColourSwatch[] | null);
    get label(): string;
    set label(v: string);
    get nofield(): boolean;
    set nofield(v: boolean);
    get disabled(): boolean;
    set disabled(v: boolean);
    get form(): HTMLFormElement | null;
    formResetCallback(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        'ewo-colour-picker': EwoColourPicker;
    }
}
