// Fourni par la page au code C : check, check_square(s), show_board, show_path
#include <assert.h>
#include <ctype.h>
#include <limits.h>
#include <math.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// Une ligne qui commence par \x01 est une commande pour la page
static bool page_report(const char *label, bool ok) {
    printf("\x01report %d\n", ok);
    if (ok) printf("✓ %s\n", label);
    return ok;
}

static bool check_int(const char *label, long long got, long long expected) {
    bool ok = page_report(label, got == expected);
    if (!ok) printf("✗ %s : attendu %lld, obtenu %lld\n", label, expected, got);
    return ok;
}
static bool check_double(const char *label, double got, double expected) {
    bool ok = page_report(label, got == expected);
    if (!ok) printf("✗ %s : attendu %g, obtenu %g\n", label, expected, got);
    return ok;
}
static bool check_bool(const char *label, bool got, bool expected) {
    bool ok = page_report(label, got == expected);
    if (!ok) printf("✗ %s : attendu %s, obtenu %s\n", label, expected ? "true" : "false", got ? "true" : "false");
    return ok;
}
static bool check_str(const char *label, const char *got, const char *expected) {
    bool ok = page_report(label, got && expected ? !strcmp(got, expected) : got == expected);
    if (!ok) printf("✗ %s : attendu %s, obtenu %s\n", label, expected ? expected : "NULL", got ? got : "NULL");
    return ok;
}
#define check(label, got, expected) _Generic((got), bool: check_bool, char *: check_str, const char *: check_str, \
    float: check_double, double: check_double, \
    default: _Generic((expected), float: check_double, double: check_double, default: check_int))(label, got, expected)

// Cases : des paires d'entiers (ligne, colonne)
static void page_squares(const void *squares, int n) {
    const int *s = squares;
    printf("[");
    for (int i = 0; i < n; i++) printf("%s(%d, %d)", i ? ", " : "", s[2 * i], s[2 * i + 1]);
    printf("]");
}
static bool page_check_squares(const char *label, const void *got, int n, const void *expected, int m) {
    bool ok = page_report(label, n == m && !memcmp(got, expected, m * 2 * sizeof(int)));
    if (ok) return ok;
    printf("✗ %s : attendu ", label);
    page_squares(expected, m);
    printf(", obtenu ");
    if (n < 0 || n > 64) printf("%d cases", n); else page_squares(got, n);
    printf("\n");
    return ok;
}
#define check_squares(label, got, n, ...) page_check_squares(label, got, n, (Square[]){__VA_ARGS__}, sizeof((Square[]){__VA_ARGS__}) / sizeof(Square))
#define check_square(label, got, ...) page_check_squares(label, (Square[]){got}, 1, (Square[]){__VA_ARGS__}, 1)

static void show_path(const void *path, int n) {
    const int *s = path;
    printf("\x01path ");
    for (int i = 0; i < n; i++) printf("%d %d;", s[2 * i], s[2 * i + 1]);
    printf("\n");
}
static void show_board(bool grid[8][8], int row, int col) {
    printf("\x01grid %d %d ", row, col);
    for (int r = 0; r < 8; r++) {
        for (int c = 0; c < 8; c++) putchar(grid[r][c] ? 'x' : '.');
        putchar(';');
    }
    printf("\n");
}
