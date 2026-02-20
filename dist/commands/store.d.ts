interface StoreOptions {
    persist?: boolean;
    devtools?: boolean;
    immer?: boolean;
    slice?: boolean;
    dir?: string;
    force?: boolean;
}
export declare function generateStore(name: string, options: StoreOptions): Promise<void>;
export {};
//# sourceMappingURL=store.d.ts.map