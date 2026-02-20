interface LayoutOptions {
    sidebar?: boolean;
    header?: boolean;
    footer?: boolean;
    auth?: boolean;
    dashboard?: boolean;
    dir?: string;
    force?: boolean;
}
export declare function generateLayout(name: string, options: LayoutOptions): Promise<void>;
export {};
//# sourceMappingURL=layout.d.ts.map