interface TestOptions {
    hook?: boolean;
    store?: boolean;
    api?: boolean;
    e2e?: boolean;
    coverage?: boolean;
    dir?: string;
    force?: boolean;
}
export declare function generateTest(name: string, options: TestOptions): Promise<void>;
export {};
//# sourceMappingURL=test.d.ts.map