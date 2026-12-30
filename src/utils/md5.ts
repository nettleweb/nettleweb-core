import { encodeUTF8 } from "../coder/Charset.js";
import { HEX } from "../coder/Hex.js";
import { Int32Array } from "../misc/intrinsics.js";

const rh = (n: number): string =>
	HEX[n & 0xff] + HEX[(n >>> 8) & 0xff] + HEX[(n >>> 16) & 0xff] + HEX[(n >>> 24) & 0xff];

const rl = (n: number, c: number) => (n << c) | (n >>> (32 - c));
const cm = (q: number, a: number, b: number, x: number, s: number, t: number) => (rl((a + q + x + t) | 0, s) + b) | 0;
const ff = (a: number, b: number, c: number, d: number, x: number, s: number, t: number) => cm((b & c) | ((~b) & d), a, b, x, s, t);
const gg = (a: number, b: number, c: number, d: number, x: number, s: number, t: number) => cm((b & d) | (c & (~d)), a, b, x, s, t);
const hh = (a: number, b: number, c: number, d: number, x: number, s: number, t: number) => cm(b ^ c ^ d, a, b, x, s, t);
const ii = (a: number, b: number, c: number, d: number, x: number, s: number, t: number) => cm(c ^ (b | (~d)), a, b, x, s, t);

const block = new Int32Array(16);

export default function md5(data: string | NettleWeb.BufferView): string {
	if (typeof data === "string")
		data = encodeUTF8(data);

	const buflen = data.length;
	let a = 1732584193;
	let b = -271733879;
	let c = -1732584194;
	let d = 271733878;

	let off = 0;
	let rem = buflen;
	let processed = false;
	let padded = false;

	while (!processed) {
		if (rem >= 64) {
			for (let j = 0; j < 16; j++) {
				const p = off + (j << 2);
				block[j] = data[p] | (data[p + 1] << 8) | (data[p + 2] << 16) | (data[p + 3] << 24);
			}
			off += 64;
			rem -= 64;
		} else {
			block.fill(0);
			let i = 0;
			if (!padded) {
				for (; i + 4 <= rem; i += 4) {
					const p = off + i;
					block[i >>> 2] = data[p] | (data[p + 1] << 8) | (data[p + 2] << 16) | (data[p + 3] << 24);
				}
				for (; i < rem; i++)
					block[i >>> 2] |= data[off + i] << ((i & 3) << 3);

				block[rem >>> 2] |= 0x80 << ((rem & 3) << 3);
				padded = true;
			}
			if (rem < 56) {
				block[14] = (buflen << 3) | 0;
				block[15] = (buflen >>> 29) | 0;
				processed = true;
			} else {
				rem = 0;
			}
		}

		const olda = a, oldb = b, oldc = c, oldd = d;
		a = ff(a, b, c, d, block[0], 7, -680876936); d = ff(d, a, b, c, block[1], 12, -389564586); c = ff(c, d, a, b, block[2], 17, 606105819);
		b = ff(b, c, d, a, block[3], 22, -1044525330); a = ff(a, b, c, d, block[4], 7, -176418897); d = ff(d, a, b, c, block[5], 12, 1200080426);
		c = ff(c, d, a, b, block[6], 17, -1473231341); b = ff(b, c, d, a, block[7], 22, -45705983); a = ff(a, b, c, d, block[8], 7, 1770035416);
		d = ff(d, a, b, c, block[9], 12, -1958414417); c = ff(c, d, a, b, block[10], 17, -42063); b = ff(b, c, d, a, block[11], 22, -1990404162);
		a = ff(a, b, c, d, block[12], 7, 1804603682); d = ff(d, a, b, c, block[13], 12, -40341101); c = ff(c, d, a, b, block[14], 17, -1502002290);
		b = ff(b, c, d, a, block[15], 22, 1236535329); a = gg(a, b, c, d, block[1], 5, -165796510); d = gg(d, a, b, c, block[6], 9, -1069501632);
		c = gg(c, d, a, b, block[11], 14, 643717713); b = gg(b, c, d, a, block[0], 20, -373897302); a = gg(a, b, c, d, block[5], 5, -701558691);
		d = gg(d, a, b, c, block[10], 9, 38016083); c = gg(c, d, a, b, block[15], 14, -660478335); b = gg(b, c, d, a, block[4], 20, -405537848);
		a = gg(a, b, c, d, block[9], 5, 568446438); d = gg(d, a, b, c, block[14], 9, -1019803690); c = gg(c, d, a, b, block[3], 14, -187363961);
		b = gg(b, c, d, a, block[8], 20, 1163531501); a = gg(a, b, c, d, block[13], 5, -1444681467); d = gg(d, a, b, c, block[2], 9, -51403784);
		c = gg(c, d, a, b, block[7], 14, 1735328473); b = gg(b, c, d, a, block[12], 20, -1926607734); a = hh(a, b, c, d, block[5], 4, -378558);
		d = hh(d, a, b, c, block[8], 11, -2022574463); c = hh(c, d, a, b, block[11], 16, 1839030562); b = hh(b, c, d, a, block[14], 23, -35309556);
		a = hh(a, b, c, d, block[1], 4, -1530992060); d = hh(d, a, b, c, block[4], 11, 1272893353); c = hh(c, d, a, b, block[7], 16, -155497632);
		b = hh(b, c, d, a, block[10], 23, -1094730640); a = hh(a, b, c, d, block[13], 4, 681279174); d = hh(d, a, b, c, block[0], 11, -358537222);
		c = hh(c, d, a, b, block[3], 16, -722521979); b = hh(b, c, d, a, block[6], 23, 76029189); a = hh(a, b, c, d, block[9], 4, -640364487);
		d = hh(d, a, b, c, block[12], 11, -421815835); c = hh(c, d, a, b, block[15], 16, 530742520); b = hh(b, c, d, a, block[2], 23, -995338651);
		a = ii(a, b, c, d, block[0], 6, -198630844); d = ii(d, a, b, c, block[7], 10, 1126891415); c = ii(c, d, a, b, block[14], 15, -1416354905);
		b = ii(b, c, d, a, block[5], 21, -57434055); a = ii(a, b, c, d, block[12], 6, 1700485571); d = ii(d, a, b, c, block[3], 10, -1894986606);
		c = ii(c, d, a, b, block[10], 15, -1051523); b = ii(b, c, d, a, block[1], 21, -2054922799); a = ii(a, b, c, d, block[8], 6, 1873313359);
		d = ii(d, a, b, c, block[15], 10, -30611744); c = ii(c, d, a, b, block[6], 15, -1560198380); b = ii(b, c, d, a, block[13], 21, 1309151649);
		a = ii(a, b, c, d, block[4], 6, -145523070); d = ii(d, a, b, c, block[11], 10, -1120210379); c = ii(c, d, a, b, block[2], 15, 718787259);
		b = ii(b, c, d, a, block[9], 21, -343485551);
		a = (a + olda) | 0; b = (b + oldb) | 0; c = (c + oldc) | 0; d = (d + oldd) | 0;
	}

	return rh(a) + rh(b) + rh(c) + rh(d);
}
