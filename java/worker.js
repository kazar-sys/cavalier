// Compilateur Java (javac + TeaVM, https://github.com/konsoletyper/teavm-javac) dans un worker.
// Reçoit { id, files: { "Main.java": source… }, wasm } et répond { id, ok, diags, wasm } ;
// sans wasm, il ne fait que vérifier le code.
const ready = (async () => {
  const { load } = await import("./compiler.wasm-runtime.js");
  const bin = async name => {
    const r = await fetch(name);
    if (!r.ok) throw new Error("Impossible de charger " + name);
    return new Int8Array(await r.arrayBuffer());
  };
  const [teavm, sdk, classlib] = await Promise.all([
    load("compiler.wasm"), bin("compile-classlib-teavm.bin"), bin("runtime-classlib-teavm.bin")]);
  const compiler = teavm.exports.createCompiler();
  compiler.setSdk(sdk);
  compiler.setTeaVMClasslib(classlib);
  return compiler;
})();
ready.catch(() => {}); // l'erreur est renvoyée à chaque demande

let last = Promise.resolve(); // une demande à la fois
onmessage = ({ data }) => { last = last.then(() => handle(data)); };

async function handle({ id, files, wasm }) {
  try {
    const compiler = await ready, diags = [];
    const sub = compiler.onDiagnostic(d => diags.push({
      type: d.type, severity: d.severity, file: d.fileName, line: d.lineNumber, message: d.message,
      start: d.type === "javac" ? d.position : -1, end: d.type === "javac" ? d.endPosition : -1,
    }));
    let ok, out = null;
    try {
      compiler.clearSourceFiles();
      compiler.clearOutputFiles();
      for (const [name, text] of Object.entries(files)) compiler.addSourceFile(name, text);
      ok = compiler.compile();
      if (ok && wasm) {
        ok = await compiler.generateWebAssembly({ outputName: "app", mainClass: "Main", asyncEnabled: false });
        if (ok) out = new Uint8Array(compiler.getWebAssemblyOutputFile("app.wasm"));
      }
    } finally { sub.destroy(); }
    postMessage({ id, ok, diags, wasm: out });
  } catch (e) { postMessage({ id, error: String(e && e.message || e) }); }
}
