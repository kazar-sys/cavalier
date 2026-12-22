// Compilateur Java (javac + TeaVM, https://github.com/konsoletyper/teavm-javac) dans un worker.
// Reçoit { id, files: { "Main.java": source… }, wasm } et répond { id, ok, diags, wasm } ;
// sans wasm, il ne fait que vérifier le code.
const files = (async () => {
  const bin = async name => {
    const r = await fetch(name);
    if (!r.ok) throw new Error("Impossible de charger " + name);
    return new Int8Array(await r.arrayBuffer());
  };
  const [{ load }, ...bins] = await Promise.all([import("./compiler.wasm-runtime.js"),
    bin("compiler.wasm"), bin("compile-classlib-teavm.bin"), bin("runtime-classlib-teavm.bin")]);
  return [load, ...bins];
})();
// TeaVM finit par planter quand un même compilateur génère plusieurs programmes : on en prend un neuf après chaque génération
async function create() {
  const [load, wasm, sdk, classlib] = await files;
  const compiler = (await load(wasm)).exports.createCompiler();
  compiler.setSdk(sdk);
  compiler.setTeaVMClasslib(classlib);
  return compiler;
}
let ready;
function renew() { ready = create(); ready.catch(() => {}); } // l'erreur est renvoyée à chaque demande
renew();

let last = Promise.resolve(); // une demande à la fois
onmessage = ({ data }) => { last = last.then(() => handle(data)); };

async function handle({ id, files, wasm }) {
  try {
    let res;
    try { res = await compile(files, wasm); }
    catch { renew(); res = await compile(files, wasm); } // compilateur planté : un second essai avec un neuf
    postMessage({ id, ...res });
  } catch (e) { postMessage({ id, error: String(e && e.message || e) }); }
  if (wasm) renew();
}

async function compile(files, wasm) {
  const compiler = await ready, diags = [];
  const sub = compiler.onDiagnostic(d => diags.push({
    type: d.type, severity: d.severity, file: d.fileName, line: d.lineNumber, message: d.message,
    start: d.type === "javac" ? d.position : -1, end: d.type === "javac" ? d.endPosition : -1,
  }));
  try {
    compiler.clearSourceFiles();
    compiler.clearOutputFiles();
    for (const [name, text] of Object.entries(files)) compiler.addSourceFile(name, text);
    let ok = compiler.compile(), out = null;
    if (ok && wasm) {
      ok = await compiler.generateWebAssembly({ outputName: "app", mainClass: "Main", asyncEnabled: false });
      if (ok) out = new Uint8Array(compiler.getWebAssemblyOutputFile("app.wasm"));
    }
    return { ok, diags, wasm: out };
  } finally { sub.destroy(); }
}
