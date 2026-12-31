const ts = require('typescript');

// Compiles TypeScript for Jest. Vite provides import.meta.env in the app, but
// Jest runs CommonJS, which has no import.meta, so tests run as non-production.
module.exports = {
  process(source, fileName) {
    // Styles have no effect in jsdom.
    if (fileName.endsWith('.css')) return { code: '' };
    const { outputText } = ts.transpileModule(source.replaceAll('import.meta.env?.PROD', 'false'), {
      fileName,
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
        inlineSourceMap: true,
      },
    });
    return { code: outputText };
  },
};
