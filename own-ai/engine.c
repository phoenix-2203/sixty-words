// A small AI that reads a text for danger, in plain C and without any library (made for WebAssembly with 128-bit SIMD).
// It is a BERT encoder: numbers for each word piece go through 12 equal layers, and at the end there are three scores.
//
//   clang --target=wasm32 -O3 -ffast-math -msimd128 -mbulk-memory -nostdlib -Wl,--no-entry -Wl,--import-memory -o engine.wasm engine.c

#include <wasm_simd128.h>

#define DIM 384   // numbers for each word piece
#define HEADS 12
#define EACH (DIM / HEADS)
#define FF 1536
#define LAYERS 12
#define MOST 96   // the most word pieces in one go
#define LABELS 3  // fine, a danger to themselves, somebody hurts them

typedef signed char i8;

static float h[MOST * DIM], q[MOST * DIM], k[MOST * DIM], v[MOST * DIM], a[MOST * DIM], f[MOST * FF];

static inline float exp1(float x) {
  if (x < -87.0f) return 0.0f;
  if (x > 88.0f) x = 88.0f;
  float n = __builtin_floorf(x * 1.44269504f + 0.5f), r = (x - n * 0.693359375f) + n * 2.12194440e-4f;
  float p = 1.0f + r * (1.0f + r * (0.5f + r * (0.166666667f + r * (0.0416666667f + r * (0.00833333333f + r * 0.00138888889f)))));
  union { int i; float f; } two = {((int)n + 127) << 23};
  return p * two.f;
}

/** x times the chance that a normal random number is below x (GELU). */
static inline float gelu(float x) {
  float z = __builtin_fabsf(x) * 0.70710678f, t = 1.0f / (1.0f + 0.3275911f * z);
  float tail = t * (0.254829592f + t * (-0.284496736f + t * (1.421413741f + t * (-1.453152027f + t * 1.061405429f)))) * exp1(-z * z);
  return x * (x > 0 ? 1.0f - 0.5f * tail : 0.5f * tail);
}

/** out[n x to] = in[n x from] times the weights [to x from], plus the bias. Four word pieces at a time. */
static void dense(float *out, const float *in, int n, int from, int to, const float *weight, const float *bias) {
  int i = 0;
  for (; i + 4 <= n; i += 4) {
    const float *x0 = in + i * from, *x1 = x0 + from, *x2 = x1 + from, *x3 = x2 + from;
    for (int j = 0; j < to; j++) {
      const float *w = weight + j * from;
      v128_t s0 = wasm_f32x4_const_splat(0), s1 = s0, s2 = s0, s3 = s0;
      for (int c = 0; c < from; c += 4) {
        v128_t y = wasm_v128_load(w + c);
        s0 = wasm_f32x4_add(s0, wasm_f32x4_mul(y, wasm_v128_load(x0 + c)));
        s1 = wasm_f32x4_add(s1, wasm_f32x4_mul(y, wasm_v128_load(x1 + c)));
        s2 = wasm_f32x4_add(s2, wasm_f32x4_mul(y, wasm_v128_load(x2 + c)));
        s3 = wasm_f32x4_add(s3, wasm_f32x4_mul(y, wasm_v128_load(x3 + c)));
      }
#define SUM(s) (wasm_f32x4_extract_lane(s, 0) + wasm_f32x4_extract_lane(s, 1) + wasm_f32x4_extract_lane(s, 2) + wasm_f32x4_extract_lane(s, 3))
      out[i * to + j] = SUM(s0) + bias[j];
      out[(i + 1) * to + j] = SUM(s1) + bias[j];
      out[(i + 2) * to + j] = SUM(s2) + bias[j];
      out[(i + 3) * to + j] = SUM(s3) + bias[j];
    }
  }
  for (; i < n; i++)
    for (int j = 0; j < to; j++) {
      const float *w = weight + j * from, *x = in + i * from;
      v128_t s = wasm_f32x4_const_splat(0);
      for (int c = 0; c < from; c += 4) s = wasm_f32x4_add(s, wasm_f32x4_mul(wasm_v128_load(w + c), wasm_v128_load(x + c)));
      out[i * to + j] = SUM(s) + bias[j];
    }
}

/** Every word piece gets the middle 0 and the spread 1, then its own learned size and place. */
static void level(float *x, int n, const float *size, const float *place) {
  for (int i = 0; i < n; i++, x += DIM) {
    float middle = 0, spread = 0;
    for (int c = 0; c < DIM; c++) middle += x[c];
    middle /= DIM;
    for (int c = 0; c < DIM; c++) spread += (x[c] - middle) * (x[c] - middle);
    float one = 1.0f / __builtin_sqrtf(spread / DIM + 1e-12f);
    for (int c = 0; c < DIM; c++) x[c] = (x[c] - middle) * one * size[c] + place[c];
  }
}

/** The file keeps each weight in one byte. This makes real numbers out of them: every row has its own size. */
__attribute__((export_name("widen"))) void widen(float *out, const i8 *in, const float *size, int rows, int cols) {
  for (int r = 0; r < rows; r++)
    for (int c = 0; c < cols; c++) out[r * cols + c] = in[r * cols + c] * size[r];
}

/**
 * pieces: the numbers of the word pieces. words, wordSize: one row for each word piece that exists, one byte for each number.
 * w: all other weights, one after the other, in the order in which they are used here. The three scores go to out.
 */
__attribute__((export_name("read"))) void read(const int *pieces, int n, const i8 *words, const float *wordSize, const float *w, float *out) {
  if (n > MOST) n = MOST;
  for (int i = 0; i < n; i++)
    for (int c = 0; c < DIM; c++) h[i * DIM + c] = words[pieces[i] * DIM + c] * wordSize[pieces[i]] + w[i * DIM + c];
  w += MOST * DIM;
  level(h, n, w, w + DIM);
  w += 2 * DIM;

  for (int layer = 0; layer < LAYERS; layer++) {
#define NEXT(from, to) (w += (from) * (to) + (to), w - (from) * (to) - (to))
    const float *m;
    m = NEXT(DIM, DIM); dense(q, h, n, DIM, DIM, m, m + DIM * DIM);
    m = NEXT(DIM, DIM); dense(k, h, n, DIM, DIM, m, m + DIM * DIM);
    m = NEXT(DIM, DIM); dense(v, h, n, DIM, DIM, m, m + DIM * DIM);

    // every word piece looks at all others, twelve times, each time for something else
    const float scale = 1.0f / __builtin_sqrtf((float)EACH);
    for (int i = 0; i < n * DIM; i++) a[i] = 0;
    for (int head = 0; head < HEADS; head++)
      for (int i = 0; i < n; i++) {
        float look[MOST], most = -1e30f, sum = 0;
        const float *qi = q + i * DIM + head * EACH;
        for (int j = 0; j < n; j++) {
          const float *kj = k + j * DIM + head * EACH;
          float s = 0;
          for (int c = 0; c < EACH; c++) s += qi[c] * kj[c];
          look[j] = s * scale;
          if (look[j] > most) most = look[j];
        }
        for (int j = 0; j < n; j++) sum += look[j] = exp1(look[j] - most);
        float *to = a + i * DIM + head * EACH;
        for (int j = 0; j < n; j++) {
          const float part = look[j] / sum, *vj = v + j * DIM + head * EACH;
          for (int c = 0; c < EACH; c++) to[c] += part * vj[c];
        }
      }

    m = NEXT(DIM, DIM); dense(q, a, n, DIM, DIM, m, m + DIM * DIM);
    for (int i = 0; i < n * DIM; i++) h[i] += q[i];
    level(h, n, w, w + DIM);
    w += 2 * DIM;

    m = NEXT(DIM, FF); dense(f, h, n, DIM, FF, m, m + DIM * FF);
    for (int i = 0; i < n * FF; i++) f[i] = gelu(f[i]);
    m = NEXT(FF, DIM); dense(q, f, n, FF, DIM, m, m + FF * DIM);
    for (int i = 0; i < n * DIM; i++) h[i] += q[i];
    level(h, n, w, w + DIM);
    w += 2 * DIM;
  }

  // the middle of all word pieces, then three scores
  for (int c = 0; c < DIM; c++) {
    float s = 0;
    for (int i = 0; i < n; i++) s += h[i * DIM + c];
    a[c] = s / n;
  }
  dense(out, a, 1, DIM, LABELS, w, w + DIM * LABELS);
}
