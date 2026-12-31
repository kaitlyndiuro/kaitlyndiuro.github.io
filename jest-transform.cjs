const ts = require('typescript');

/*
 * Compiles TypeScript and ES modules for Jest. Vite provides import.meta.env in
 * the app, but Jest runs CommonJS, which has no import.meta. Tests run as
 * non-production unless they set globalThis.__TEST_PROD__ to true.
 */
module.exports = {
  process(source, fileName) {
    // Styles have no effect in jsdom.
    if (fileName.endsWith('.css')) return { code: '' };
    const { outputText } = ts.transpileModule(
      source.replaceAll('import.meta.env?.PROD', '(globalThis.__TEST_PROD__ === true)'),
      {
        // TypeScript always keeps .mjs files as ES modules, so treat them as .js.
        fileName: fileName.replace(/\.mjs$/, '.js'),
        compilerOptions: {
          target: ts.ScriptTarget.ES2022,
          module: ts.ModuleKind.CommonJS,
          jsx: ts.JsxEmit.ReactJSX,
          esModuleInterop: true,
          inlineSourceMap: true,
        },
      },
    );
    return { code: outputText };
  },
};
