// Précompile page.h et page.hpp (à relancer après toute modification de ces fichiers, de LANG dans worker.js ou de la version de clang) :
//   npm install --prefix /tmp/clang @yowasp/clang@22.0.0-git20695-13
//   node cpp/build.mjs /tmp/clang/node_modules/@yowasp/clang/gen/bundle.js
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { pathToFileURL } from "node:url";

const { commands } = await import(pathToFileURL(process.argv[2]));
const read = name => readFileSync(new URL(name, import.meta.url), "utf8");
const LANG = new Function(read("lang.js") + "; return LANG;")();
for (const { header, type, flags } of Object.values(LANG)) {
  const args = [...flags.slice(1), "-x", type, header, "-o", "page.pch"];
  const files = await commands[flags[0]](args, { [header]: read(header) }, { fetchProgress() {} });
  writeFileSync(new URL(header + ".pch.gz", import.meta.url), gzipSync(files["page.pch"], { level: 9 }));
}
