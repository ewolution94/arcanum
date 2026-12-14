import { EwoElement } from './base';
export type ChoiceOption = {
    value: string;
    label: string;
    only?: boolean;
};
/**
 * A row of answers that starts empty: one of them, or several with `multiple`.
 *
 * @tagname ewo-choice
 * @attr {string} value - The chosen value; with `multiple`, the chosen values separated by commas. None by default.
 * @attr {string} label - Accessible name of the group.
 * @attr {string} name - Form field name.
 * @attr {boolean} multiple - Any number may be picked (checkboxes); without it, one (radios).
 * @attr {number} max - With `multiple`: at most this many (the rest refuse until one goes off).
 * @attr {'row' | 'wrap' | 'stack'} layout - `row` (default): equal columns, labels wrap; `wrap`: options flow onto lines at their own width; `stack`: one per line.
 * @attr {'neutral' | 'accent'} tone - Colour of a chosen option.
 * @attr {'md' | 'sm'} size - `md` options are at least 44 px tall, `sm` 34 px.
 * @attr {boolean} required - In a form, empty is invalid.
 * @attr {boolean} disabled
 * @slot - `<option value>` elements, one per answer; `data-only` on one makes it stand alone.
 * @fires change - `detail: { value, values }` after the user picks: `value` the first chosen (or ''), `values` all of them.
 * @fires input - Same, fired first.
 * @csspart group - The row.
 * @csspart option - Each answer; a chosen one also has `selected`.
 * @csspart box - The tick box in front of each answer, with `multiple`.
 */
export declare class EwoChoice extends EwoElement {
    #private;
    static styles: CSSStyleSheet[];
    static formAssociated: boolean;
    static observedAttributes: string[];
    constructor();
    connectedCallback(): void;
    disconnectedCallback(): void;
    attributeChangedCallback(): void;
    /** The chosen value ('' for none); with `multiple`, the chosen values separated by commas. */
    get value(): string;
    set value(v: string);
    /** The chosen values, in the order they were picked. */
    get values(): string[];
    set values(list: string[]);
    /** The answers. Set it from JS, or leave it and write <option> children. */
    get options(): ChoiceOption[];
    set options(list: ChoiceOption[]);
    get multiple(): boolean;
    set multiple(v: boolean);
    get max(): number;
    set max(v: number);
    get label(): string;
    set label(v: string);
    get required(): boolean;
    set required(v: boolean);
    get disabled(): boolean;
    set disabled(v: boolean);
    get form(): HTMLFormElement | null;
    get validity(): ValidityState;
    checkValidity(): boolean;
    reportValidity(): boolean;
    formResetCallback(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        'ewo-choice': EwoChoice;
    }
}
