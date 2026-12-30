import { freeze, Uint8Array } from "../misc/intrinsics.js";
import { emptyBuffer } from "../misc/misc.js";

const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const lookup = new Uint8Array(256);

for (let i = 0; i < 64; i++)
	lookup[chars.charCodeAt(i)] = i;

export function encodeBase64(data: NettleWeb.BufferView): string {
	const len = data.length;
	if (len === 0)
		return "";

	let out = "";
	let i = 0;
	const rem = len % 3;
	const mainEnd = len - rem;

	while (i < mainEnd) {
		const b0 = data[i++];
		const b1 = data[i++];
		const b2 = data[i++];

		out += chars[b0 >> 2]
			+ chars[((b0 & 0x03) << 4) | (b1 >> 4)]
			+ chars[((b1 & 0x0f) << 2) | (b2 >> 6)]
			+ chars[b2 & 0x3f];
	}

	if (rem === 1) {
		const b0 = data[i];
		out += chars[b0 >> 2]
			+ chars[(b0 & 0x03) << 4]
			+ "==";
	} else if (rem === 2) {
		const b0 = data[i++];
		const b1 = data[i];
		out += chars[b0 >> 2]
			+ chars[((b0 & 0x03) << 4) | (b1 >> 4)]
			+ chars[(b1 & 0x0f) << 2]
			+ "=";
	}

	return out;
}

export function decodeBase64(data: string): NettleWeb.Buffer {
	let end = data.length;
	while (end > 0 && data.charCodeAt(end - 1) === 61)
		end--;
	if (end < 2)
		return emptyBuffer;

	const outLen = ((end * 3) >>> 2);
	const out = new Uint8Array(outLen);

	let i = 0;
	let j = 0;
	const rem = end & 3;
	const limit = end - rem;

	while (i < limit) {
		const c0 = lookup[data.charCodeAt(i++)];
		const c1 = lookup[data.charCodeAt(i++)];
		const c2 = lookup[data.charCodeAt(i++)];
		const c3 = lookup[data.charCodeAt(i++)];

		out[j++] = (c0 << 2) | (c1 >> 4);
		out[j++] = ((c1 & 0x0f) << 4) | (c2 >> 2);
		out[j++] = ((c2 & 0x03) << 6) | c3;
	}

	if (rem >= 2) {
		const c0 = lookup[data.charCodeAt(i++)];
		const c1 = lookup[data.charCodeAt(i++)];
		out[j++] = (c0 << 2) | (c1 >> 4);
		if (rem === 3) {
			const c2 = lookup[data.charCodeAt(i)];
			out[j] = ((c1 & 0x0f) << 4) | (c2 >> 2);
		}
	}

	return out;
}

const Base64: _NullProto<typeof NettleWeb.Base64> = {
	__proto__: null,
	encode: encodeBase64,
	decode: decodeBase64
};
export default freeze(Base64);
