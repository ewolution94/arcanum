export type ChoiceRules = {
    multiple?: boolean;
    max?: number;
    only?: ReadonlySet<string>;
};
export declare function tapChoice(values: readonly string[], value: string, { multiple, max, only }?: ChoiceRules): string[];
/** Whether an option can't be picked now: several are allowed and `max` of the others are on. */
export declare function choiceFull(values: readonly string[], value: string, { multiple, max, only }?: ChoiceRules): boolean;
/** The `value` attribute: one value, or several separated by commas (values never hold a comma). */
export declare const parseChoice: (attr: string | null) => string[];
export declare const formatChoice: (values: readonly string[]) => string;
