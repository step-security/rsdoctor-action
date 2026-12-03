const fs = require('node:fs');
const module_ = require('node:module');
const path = require('node:path');

module.exports = function inlineCaniuseData(source) {
  const resolver = module_.createRequire(this.resourcePath);

  const SUBSTITUTIONS = new Map([
    [
      /__rspack_createRequire_require\("caniuse-lite\/dist\/unpacker\/agents"\)\.agents/g,
      '__caniuse.agents',
    ],
    [
      /__rspack_createRequire_require\("caniuse-lite\/dist\/unpacker\/feature"\)\.default/g,
      '__caniuse.feature',
    ],
    [
      /__rspack_createRequire_require\("caniuse-lite\/dist\/unpacker\/region"\)\.default/g,
      '__caniuse.region',
    ],
    [
      /require\('caniuse-lite\/data\/features\/' \+ name \+ '\.js'\)/g,
      '__features[name]',
    ],
    [
      /require\('caniuse-lite\/data\/regions\/' \+ code \+ '\.js'\)/g,
      '__regions[code]',
    ],
  ]);
  const pkgDir = path.dirname(resolver.resolve('caniuse-lite/package.json'));

  SUBSTITUTIONS.forEach((replacement, pattern) => {
    if (!pattern.test(source))
      throw new Error(`inline-caniuse-data: pattern not matched — ${pattern}`);
    source = source.replace(pattern, replacement);
  });

  const regionFiles = fs
    .readdirSync(path.join(pkgDir, 'data/regions'))
    .filter((f) => f.endsWith('.js'));

  let header = "import * as __caniuse from 'caniuse-lite';\n";
  header += "import __features from 'caniuse-lite/data/features.js';\n";

  const regionMap = [];
  regionFiles.forEach((file, i) => {
    const name = file.slice(0, -3);
    header += `import __region${i} from 'caniuse-lite/data/regions/${name}.js';\n`;
    regionMap.push(`${JSON.stringify(name)}:__region${i}`);
  });
  header += `const __regions={${regionMap.join(',')}};`;

  return `${header}\n${source}`;
};
