export interface DevForgePlusConfig {
    componentPath?: string;
    pagePath?: string;
    uiPath?: string;
    hookPath?: string;
    storePath?: string;
    apiPath?: string;
    contextPath?: string;
    layoutPath?: string;
    modelPath?: string;
    testPath?: string;
    testSuffix?: string;
    supabase?: {
        url?: string;
        key?: string;
    };
}
export declare function loadConfig(): Promise<DevForgePlusConfig>;
export declare function hasConfig(): Promise<boolean>;
export declare function detectProjectType(): Promise<'nextjs' | 'vite' | 'cra' | 'unknown'>;
//# sourceMappingURL=config.d.ts.map