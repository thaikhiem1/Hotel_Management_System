/**
 * Deterministic test data & boundary generators matching TestDesignSpecification_V2.docx
 * and Lab1_V2.xls BVA/EP rules.
 */

let seq = 0;

export function uniqueSuffix() {
  seq += 1;
  return `${Date.now().toString(36)}${seq}`;
}

export function uniqueAlpha(prefix = "Test", length = 12) {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  let seed = Date.now() + (seq += 1) * 97;
  let suffix = "";
  while (suffix.length < 6) {
    suffix += letters[seed % letters.length];
    seed = Math.floor(seed / letters.length) + 7;
  }
  const combined = `${prefix} ${suffix}`.replace(/[^A-Za-zÀ-ỹ\s]/g, "");
  return combined.slice(0, length).padEnd(length, "a");
}

export function uniquePhone() {
  seq += 1;
  const tail = String((Date.now() + seq * 131) % 1_000_000_000).padStart(9, "0");
  return `0${tail}`;
}

export function uniqueCitizenId() {
  seq += 1;
  const partA = String(Math.floor(Date.now() / 1000) % 1_000_000).padStart(6, "0");
  const partB = String(seq % 100_000).padStart(5, "0");
  return `0${partA}${partB}`; // 12 digits starting with 0
}

export function uniqueEmail(prefix = "emp") {
  return `${prefix}.${uniqueSuffix()}@grandpalace.vn`;
}

export function repeatChar(char = "a", count = 10) {
  return char.repeat(count);
}

/**
 * Generates a unique alphabetic string of exact length using A-Z/a-z only.
 */
export function exactAlphaString(length, prefix = "") {
  const cleanPrefix = prefix.replace(/[^A-Za-z]/g, "");
  const randLetters = () => {
    seq += 1;
    let n = Date.now() + seq * 37;
    let out = "";
    for (let i = 0; i < 6; i += 1) {
      out += String.fromCharCode(97 + (n % 26));
      n = Math.floor(n / 26) + 3;
    }
    return out;
  };
  if (length <= 0) return "";
  if (length === 1) return String.fromCharCode(65 + ((seq += 1) % 26));
  const base = cleanPrefix || randLetters();
  if (base.length >= length) return base.slice(0, length);
  return (base + "a".repeat(length)).slice(0, length);
}

/**
 * Generates an email of exact total length (minimum 12 chars).
 */
export function exactEmailOfLength(totalLength) {
  const domain = "@hotel.vn";
  const localLen = Math.max(1, totalLength - domain.length);
  const tag = uniqueSuffix().replace(/[^a-z0-9]/g, "");
  const local = (tag + "a".repeat(localLen)).slice(0, localLen);
  return `${local}${domain}`;
}

/**
 * Computes YYYY-MM-DD relative to today.
 * e.g. dateYearsAgo(18, 0) -> exactly 18 years ago today.
 * dateYearsAgo(18, -1) -> 18 years minus 1 day (17 years 364 days -> born 1 day later).
 * dateYearsAgo(18, +1) -> 18 years plus 1 day (born 1 day earlier).
 */
export function dateYearsAgo(years, extraOlderDays = 0) {
  const now = new Date();
  const target = new Date(
    now.getFullYear() - years,
    now.getMonth(),
    now.getDate() - extraOlderDays
  );
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, "0");
  const d = String(target.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isoDateOffsetDays(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function isoDateTimeOffsetHours(offsetHours = 0) {
  const d = new Date(Date.now() + offsetHours * 3600_000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

/**
 * Valid minimal 1x1 PNG buffer and optional size padding for avatar upload boundary tests.
 */
const MIN_PNG_HEADER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
  0xde, 0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41,
  0x54, 0x08, 0xd7, 0x63, 0xf8, 0xcf, 0xc0, 0x00,
  0x00, 0x03, 0x01, 0x01, 0x00, 0x18, 0xdd, 0x8d,
  0xb0, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e,
  0x44, 0xae, 0x42, 0x60, 0x82,
]);

export function makePngBuffer(targetBytes = 1024) {
  if (targetBytes <= MIN_PNG_HEADER.length) {
    return Buffer.from(MIN_PNG_HEADER);
  }
  const buf = Buffer.alloc(targetBytes, 0);
  MIN_PNG_HEADER.copy(buf, 0);
  return buf;
}

export function makeJpgBuffer(targetBytes = 1024) {
  const jpgHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
  const buf = Buffer.alloc(Math.max(targetBytes, jpgHeader.length + 2), 0);
  jpgHeader.copy(buf, 0);
  buf[buf.length - 2] = 0xff;
  buf[buf.length - 1] = 0xd9;
  return buf;
}
