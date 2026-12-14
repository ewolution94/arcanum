import { EwoElement } from './base';
/**
 * A settings sheet in sections: a list with drill-in pages on a phone, vertical tabs beside the
 * chosen section on a computer. Goes inside an `<ewo-sheet wide>`.
 *
 * @tagname ewo-settings-sections
 * @attr {string} section - The chosen section's `data-section`; none is the phone's list (and the first on a computer). Set it to open the sheet on a section.
 * @attr {string} label - Accessible name of the tabs (default "Sections" / "Bereiche").
 * @attr {string} back-label - The way back's name (default "Back" / "Zurück").
 * @attr {'list' | 'panes'} layout - Set by the element: "list" below 720 px, "panes" from there (show the sheet's footer then).
 * @slot - One element per section, with `data-section` (its key), `data-name` and `data-summary` (its values in short, for the phone's list).
 * @slot below - Under the list on a phone (a feedback button, a privacy line).
 * @fires {CustomEvent<{ section: string }>} section-change - A section was chosen, or the list came back ("").
 * @fires {CustomEvent<{ layout: 'list' | 'panes' }>} layout-change - The layout changed with the window.
 * @csspart stage - The phone's list or page.
 * @csspart rows - The phone's list.
 * @csspart row - A section in the list (a button).
 * @csspart name - Its name.
 * @csspart summary - Its values in short.
 * @csspart chevron
 * @csspart page - A section's page on a phone.
 * @csspart panes - The two panes from 720 px.
 * @csspart tabs
 * @csspart tab
 * @csspart pane - The chosen section from 720 px.
 * @csspart pane-heading - Its name over it.
 * @cssprop --ewo-sections-min-height - The phone's list and pages, so the sheet keeps one height.
 * @cssprop --ewo-sections-height - The two panes' height.
 * @cssprop --ewo-sections-tabs-width - The tabs' column (10.5rem).
 */
export declare class EwoSettingsSections extends EwoElement {
    #private;
    static styles: CSSStyleSheet[];
    static observedAttributes: string[];
    constructor();
    connectedCallback(): void;
    disconnectedCallback(): void;
    attributeChangedCallback(name: string): void;
    /** The chosen section's key; "" is the phone's list. */
    get section(): string;
    set section(key: string);
    /** "list" below 720 px, "panes" from there. */
    get layout(): 'list' | 'panes';
    /** Back to the phone's list (what the way back and Esc do). */
    back(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        'ewo-settings-sections': EwoSettingsSections;
    }
}
