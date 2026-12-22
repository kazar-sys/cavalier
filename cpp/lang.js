// Réglages de clang par langage, communs à worker.js et build.mjs
const LANG = {
  c: { main: "main.c", header: "page.h", type: "c-header",
    flags: ["clang", "-std=c23", "-fsanitize=bounds,integer-divide-by-zero", "-fsanitize-trap=all"] },
  cpp: { main: "main.cpp", header: "page.hpp", type: "c++-header",
    flags: ["clang++", "-std=c++20", "-D_LIBCPP_HARDENING_MODE=_LIBCPP_HARDENING_MODE_EXTENSIVE"] },
};
// clock() n'existe dans WASI que par cette émulation
for (const l of Object.values(LANG)) l.flags.push("-D_WASI_EMULATED_PROCESS_CLOCKS");
