# UI5 CLI — Known Issues & Limitations

<!-- ABIX: sección movida desde SKILL.md por evals/apply-abix-blocks.mjs (límite de 500 líneas). Contenido de secondsky/sap-skills, GPL-3.0. -->

## ECMAScript Module Limitations

UI5 CLI **does not support** JavaScript modules with `import`/`export` syntax. All modules must use `sap.ui.define` format.

**Unsupported**:
```javascript
import Module from './module.js';
export default MyClass;
```

**Supported**:
```javascript
sap.ui.define(['./module'], function(Module) {
    return MyClass;
});
```

## Template Literal Restrictions

Expressions in template literals cannot be used in:
- Dependency declarations
- Smart Template names
- Library initialization calls

**Unsupported**:
```javascript
sap.ui.define([`modules/${moduleName}`], ...);  // Will fail
```

## Bundling Restrictions (v4.0+)

JavaScript modules requiring 'top level scope' cannot be bundled as strings. They will be omitted from bundles with error logging.

## Manifest Version Compatibility

For UI5 1.71, manifest `_version` property must be ≤ 1.17.0 for `supportedLocales` generation. Update manifest version to match UI5 framework version.
