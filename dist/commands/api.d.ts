interface ApiOptions {
    method?: string;
    crud?: boolean;
    trpc?: boolean;
    express?: boolean;
    dir?: string;
    force?: boolean;
}
export declare function generateApi(name: string, options: ApiOptions): Promise<void>;
export {};
//# sourceMappingURL=api.d.ts.map