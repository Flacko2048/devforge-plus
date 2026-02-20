export interface WriteFileOptions {
    overwrite?: boolean;
    silent?: boolean;
}
export declare function writeGeneratedFile(filePath: string, content: string, options?: WriteFileOptions): Promise<boolean>;
export declare function findClosestPackageJson(startDir?: string): Promise<string | null>;
export declare function getProjectRoot(): Promise<string>;
export declare function resolveOutputPath(basePath: string, name: string, extension?: string): string;
//# sourceMappingURL=file.d.ts.map