/**
 * Bộ sinh dữ liệu kiểm thử xác định (EP / BVA / chuỗi biên độ dài chính xác)
 * và định dạng ngày giờ theo Asia/Ho_Chi_Minh.
 */
import zlib from "node:zlib";

let seq = 0;

export function nextSeq() {
  seq += 1;
  return seq;
}

export function uniqueSuffix() {
  const n = nextSeq();
  return `${Date.now().toString(36).slice(-4)}${n}`;
}

export function uniqueLetters(len = 12, prefix = "") {
  const alphabet = "abcdefghijklmnopqrstuvwxyz";
  const n = nextSeq();
  let tag = "";
  let x = (Date.now() % 100000) + n * 73;
  for (let i = 0; i < 6; i += 1) {
    tag += alphabet[x % 26];
    x = Math.floor(x / 26) + 11;
  }
  const cleanPre = prefix.replace(/[^A-Za-zÀ-ỹ\s]/g, "");
  if (len <= 0) return "";
  if (len === 1) return String.fromCharCode(65 + (n % 26));
  const raw = cleanPre ? `${cleanPre} ${tag}` : tag;
  if (raw.length >= len) return raw.slice(0, len).trimEnd().padEnd(len, "a");
  return raw + "a".repeat(len - raw.length);
}

export function uniqueVnLetters(len = 100) {
  const n = nextSeq();
  const tail = String.fromCharCode(65 + (n % 26)) + String.fromCharCode(97 + ((n * 7) % 26));
  const core = ("Ánh Dương Đẹp " .repeat(10)).slice(0, Math.max(0, len - 2));
  const out = (core + tail).slice(0, len);
  return out.endsWith(" ") ? out.slice(0, -1) + "Ả" : out;
}

export function uniquePhone() {
  const n = nextSeq();
  const val = String((Math.floor(Date.now() / 10) + n * 197) % 1_000_000_000).padStart(9, "0");
  return `0${val}`;
}

export function uniqueCitizenId(len = 12) {
  const n = nextSeq();
  const body = String((Date.now() % 10_000_000) * 10000 + n).padStart(len - 1, "0").slice(-(len - 1));
  return `0${body}`;
}

export function uniqueEmail(prefix = "nv", exactTotalLen = null) {
  if (exactTotalLen) {
    if (exactTotalLen <= 57) {
      const dom = "@hotel.vn";
      return `${uniqueLetters(exactTotalLen - dom.length)}${dom}`;
    }
    const localLen = 40;
    const remDomain = exactTotalLen - localLen - 1; // excluding '@'
    const tail = ".hotel.vn";
    const subLen = remDomain - tail.length;
    const sub = subLen > 0 ? "h".repeat(subLen) : "";
    return `${uniqueLetters(localLen)}@${sub}${tail}`;
  }
  return `${prefix}.${uniqueSuffix()}@hotel.vn`;
}

export function uniqueRoomCode(len = 6, startsWithP = true) {
  const n = nextSeq();
  const num = String((Date.now() % 100000) * 100 + n);
  const head = startsWithP ? "P" : "R";
  if (len <= 3) return `${head}${num.slice(0, len - 1)}`;
  const raw = `${head}${num}`;
  if (raw.length >= len) return raw.slice(0, len);
  return raw + "1".repeat(len - raw.length);
}

export function formatIsoLocal(date) {
  const pad = (v) => String(v).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function formatDateOnly(date) {
  const pad = (v) => String(v).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(days, hour = 14, minute = 0, second = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, second, 0);
  return d;
}

export function addMinutesFromNow(minutes) {
  return new Date(Date.now() + minutes * 60_000);
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function buildValidPng(paddingLen = 0) {
  const sig = Buffer.from("89504e470d0a1a0a", "hex");
  const ihdrData = Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
  const idatData = zlib.deflateSync(Buffer.from([0, 255, 0, 0]));
  const chunks = [pngChunk("IHDR", ihdrData), pngChunk("IDAT", idatData)];
  if (paddingLen > 0) {
    const padData = Buffer.alloc(paddingLen, 0x61); // 'a' inside tEXt chunk before IEND
    chunks.push(pngChunk("tEXt", padData));
  }
  chunks.push(pngChunk("IEND", Buffer.alloc(0)));
  return Buffer.concat([sig, ...chunks]);
}

export const VALID_PNG_BYTES = buildValidPng(0);

export const VALID_JPG_BYTES = Buffer.from(
  "ffd8ffe000104a46494600010101004800480000ffdb0043000302020302020303030304030304050805050404050a070706080c0a0c0c0b0a0b0b0d0e12100d0e110e0b0b1016101113141515150c0f171816141812141514ffc0000b080001000101011100ffc40014000100000000000000000000000000000009ffc40014100100000000000000000000000000000000ffda0008010100003f00d2cf20ffd9",
  "hex",
);

export function makePaddedPng(targetBytes) {
  if (targetBytes <= VALID_PNG_BYTES.length) return VALID_PNG_BYTES.subarray(0, targetBytes);
  const overhead = VALID_PNG_BYTES.length + 12; // tEXt chunk header+crc = 12 bytes
  if (targetBytes <= overhead) return Buffer.concat([VALID_PNG_BYTES, Buffer.alloc(targetBytes - VALID_PNG_BYTES.length, 0)]);
  return buildValidPng(targetBytes - overhead);
}
