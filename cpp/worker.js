// Compilateur C et C++ (clang et lld en WebAssembly, https://github.com/YoWASP/clang) dans un worker.
// Reçoit { lang: "c" | "cpp", source, wasm } et répond { ok, out, wasm }, out étant la sortie de clang, une demande à la fois ;
// sans wasm, il ne fait que vérifier le code.
importScripts("lang.js");
const bundle = import("https://cdn.jsdelivr.net/npm/@yowasp/clang@22.0.0-git20695-13/gen/bundle.js");
bundle.catch(() => {}); // l'erreur est renvoyée à chaque demande

async function clang(args, files) {
  const { commands } = await bundle, text = new TextDecoder();
  let out = "";
  const options = { stdout: null, stderr: b => { if (b) out += text.decode(b, { stream: true }); }, fetchProgress() {} };
  try { return { ok: true, files: await commands[args[0]](args.slice(1), files, options), out }; }
  catch (e) {
    if (typeof e.code !== "number") throw e; // clang lui-même a échoué, et non le code compilé
    return { ok: false, out };
  }
}

// En-tête de la page, précompilé d'avance par build.mjs : le faire ici prendrait près de 30 s en C++
const headers = {};
function getHeader(lang) {
  headers[lang] ||= (async () => {
    const { header } = LANG[lang];
    const get = async name => {
      const r = await fetch(name);
      if (!r.ok) throw new Error("Impossible de charger " + name);
      return r;
    };
    const [text, pch] = await Promise.all([get(header).then(r => r.text()), get(header + ".pch.gz")
      .then(r => new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())]);
    return { [header]: text, "page.pch": new Uint8Array(pch) };
  })();
  return headers[lang];
}

onmessage = async ({ data: { lang, source, wasm } }) => {
  try {
    const { main, flags } = LANG[lang];
    const args = [...flags, "-include-pch", "page.pch", "-Wall", "-fno-caret-diagnostics", main,
      ...(wasm ? ["-lwasi-emulated-process-clocks", "-Wl,-z,stack-size=1048576", "-o", "app.wasm"] : ["-fsyntax-only"])];
    const res = await clang(args, { ...await getHeader(lang), [main]: source });
    postMessage({ ok: res.ok, out: res.out, wasm: res.ok && wasm ? res.files["app.wasm"] : null });
  } catch (e) { postMessage({ error: String(e && e.message || e) }); }
};
