// Preserve native runtime ESM import() in CommonJS TypeScript output
export const dynamicImport = new Function(
  "specifier",
  "return import(specifier)",
) as <T>(specifier: string) => Promise<T>;
