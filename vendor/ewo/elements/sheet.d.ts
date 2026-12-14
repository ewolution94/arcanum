import { EwoElement } from './base';
/**
 * A modal: a bottom sheet on phones, a centred card from 720px.
 *
 * @tagname ewo-sheet
 * @attr {boolean} open
 * @attr {string} label - Accessible name of the dialog.
 * @attr {boolean} wide - 720px instead of 480px on desktop.
 * @attr {'center' | 'top'} placement - `top` anchors it high (a search palette).
 * @slot - The content (scrolls).
 * @slot heading
 * @slot footer
 * @fires cancel - Cancelable: Escape, backdrop, close button or drag asked to close.
 * @fires close - After it has closed.
 * @fires {CustomEvent<{ key: boolean }>} back - The way back of a page (setPage) was pressed; `key` when by a key.
 * @csspart dialog
 * @csspart header
 * @csspart page - The way back and the page's title, while a page is set.
 * @csspart back - The way back.
 * @csspart page-title
 * @csspart page-line - The line under the page's title.
 * @csspart body
 * @csspart footer
 * @csspart close
 * @csspart grip
 */
export declare class EwoSheet extends EwoElement {
    #private;
    static styles: CSSStyleSheet[];
    static observedAttributes: string[];
    constructor();
    connectedCallback(): void;
    disconnectedCallback(): void;
    attributeChangedCallback(name: string): void;
    get open(): boolean;
    set open(v: boolean);
    show(): void;
    close(): void;
    /**
     * Shows a page inside the sheet: the header gets a way back (it fires `back`) and the page's
     * title, in place of the heading slot; null brings the heading back. `turn` slides the header in
     * (from the right going forward, from the left going back); `focus` moves the focus to the title,
     * so a screen reader announces the new page.
     */
    setPage(page: {
        title: string;
        line?: string;
        back?: string;
    } | null, how?: {
        turn?: 'forward' | 'back';
        focus?: boolean;
    }): void;
    /** Scrolls the sheet's content back to its top (a new page starts there). */
    toTop(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        'ewo-sheet': EwoSheet;
    }
}
