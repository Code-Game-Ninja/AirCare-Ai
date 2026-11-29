import { registerHooks } from 'node:module';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import ts from 'typescript';

const projectRoot = process.cwd();

function isFile(filePath) {
  try {
    return statSync(filePath).isFile();
  } catch {
    return false;
  }
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'next/server') {
      return nextResolve('next/server.js', context);
    }

    let mapped = specifier;
    if (mapped.startsWith('@/')) {
      mapped = pathToFileURL(path.join(projectRoot, mapped.slice(2))).href;
    }

    if (
      mapped.startsWith('./') ||
      mapped.startsWith('../') ||
      mapped.startsWith('file://')
    ) {
      const parentPath = context.parentURL
        ? path.dirname(fileURLToPath(context.parentURL))
        : projectRoot;
      const targetPath = mapped.startsWith('file://')
        ? fileURLToPath(mapped)
        : path.resolve(parentPath, mapped);

      const candidates = [
        targetPath,
        `${targetPath}.ts`,
        `${targetPath}.tsx`,
        path.join(targetPath, 'index.ts'),
      ];
      for (const candidate of candidates) {
        if (isFile(candidate)) {
          return nextResolve(pathToFileURL(candidate).href, context);
        }
      }
    }

    return nextResolve(mapped, context);
  },

  load(url, context, nextLoad) {
    if (url.endsWith('.ts') || url.endsWith('.tsx')) {
      const filePath = fileURLToPath(url);
      const sourceText = readFileSync(filePath, 'utf8');
      const transpiled = ts.transpileModule(sourceText, {
        fileName: filePath,
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
          jsx: ts.JsxEmit.ReactJSX,
          esModuleInterop: true,
        },
      });
      return {
        format: 'module',
        shortCircuit: true,
        source: transpiled.outputText,
      };
    }

    return nextLoad(url, context);
  },
});
