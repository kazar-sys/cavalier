// Fourni par la page au code C++ : check, showBoard, showPath
#include <algorithm>
#include <array>
#include <climits>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cxxabi.h>
#include <deque>
#include <functional>
#include <iostream>
#include <limits>
#include <map>
#include <memory>
#include <numeric>
#include <optional>
#include <queue>
#include <set>
#include <sstream>
#include <stack>
#include <stdexcept>
#include <string>
#include <tuple>
#include <type_traits>
#include <typeinfo>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>

// Pas d'exceptions dans ce compilateur : un throw affiche l'exception et arrête le programme
extern "C" {
void *__cxa_allocate_exception(size_t size) noexcept { return std::malloc(size); }
void __cxa_throw(void *, std::type_info *type, void *(*)(void *)) {
    int status = 0;
    char *name = abi::__cxa_demangle(type->name(), nullptr, nullptr, &status);
    std::cout << std::flush;
    std::fprintf(stderr, "Exception : %s\n", name ? name : type->name());
    std::exit(1);
}
}

namespace page {
template <class T> std::string show(const T &x) {
    if constexpr (std::is_same_v<T, bool>) return x ? "true" : "false";
    else if constexpr (std::is_same_v<T, char>) return std::string("'") + x + "'";
    else if constexpr (std::is_same_v<T, std::nullopt_t>) return "nullopt";
    else if constexpr (std::is_convertible_v<T, std::string>) return '"' + std::string(x) + '"';
    else if constexpr (std::is_arithmetic_v<T>) { std::ostringstream s; s << x; return s.str(); }
    else if constexpr (requires { x.has_value(); *x; }) return x ? show(*x) : "nullopt";
    else if constexpr (requires { x.row; x.col; }) return "(" + show(x.row) + ", " + show(x.col) + ")";
    else if constexpr (requires { x.first; x.second; }) return "(" + show(x.first) + ", " + show(x.second) + ")";
    else if constexpr (requires { x.begin(); x.end(); }) {
        std::string s = "[";
        bool first = true;
        for (const auto &item : x) { if (!first) s += ", "; first = false; s += show(static_cast<const std::decay_t<decltype(item)> &>(item)); }
        return s + "]";
    } else return "?";
}
}

// Une ligne qui commence par \x01 est une commande pour la page
template <class T> bool check(const std::string &label, const T &got, const std::type_identity_t<T> &expected) {
    bool ok;
    if constexpr (std::is_same_v<T, const char *> || std::is_same_v<T, char *>) ok = got && expected ? !std::strcmp(got, expected) : got == expected;
    else ok = got == expected;
    std::cout << "\x01report " << (ok ? '1' : '0') << "\n"; // sans dépendre de boolalpha ou hex
    if (ok) std::cout << "✓ " << label << std::endl;
    else std::cout << "✗ " << label << " : attendu " << page::show(expected) << ", obtenu " << page::show(got) << std::endl;
    return ok;
}
// Entier obtenu, réel attendu : comparés comme des réels, sans tronquer l'attendu
template <class T, class U> requires (std::is_integral_v<T> && std::is_floating_point_v<U>)
bool check(const std::string &label, const T &got, const U &expected) { return check<double>(label, got, expected); }
template <class Path> void showPath(const Path &path) {
    std::cout << "\x01path ";
    for (const auto &square : path) std::cout << page::show(square) << ";";
    std::cout << std::endl;
}
template <class Grid> void showBoard(const Grid &grid, int row = -1, int col = -1) {
    std::cout << "\x01grid " << std::to_string(row) << " " << std::to_string(col) << " ";
    for (const auto &line : grid) {
        for (bool seen : line) std::cout << (seen ? 'x' : '.');
        std::cout << ";";
    }
    std::cout << std::endl;
}
