const ts = require('typescript');

/*
 * Jest can't read TypeScript or import/export as this project is set up, so this
 * converts each file to plain JavaScript before the tests run.
 *
 * It also replaces import.meta.env.PROD, which only Vite provides. Tests run as if
 * in development unless they set globalThis.__TEST_PROD__ to true.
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
