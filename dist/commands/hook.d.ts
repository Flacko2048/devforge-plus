interface HookOptions {
    state?: boolean;
    effect?: boolean;
    callback?: boolean;
    memo?: boolean;
    reducer?: boolean;
    async?: boolean;
    dir?: string;
    force?: boolean;
}
export declare function generateHook(name: string, options: HookOptions): Promise<void>;
export {};
//# sourceMappingURL=hook.d.ts.map