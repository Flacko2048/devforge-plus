interface ModelOptions {
    supabase?: boolean;
    prisma?: boolean;
    drizzle?: boolean;
    validation?: boolean;
    dir?: string;
    force?: boolean;
}
export declare function generateModel(name: string, options: ModelOptions): Promise<void>;
export {};
//# sourceMappingURL=model.d.ts.map