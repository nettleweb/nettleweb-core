import { Array, freeze, Uint8Array } from "../misc/intrinsics.js";
import { emptyBuffer } from "../misc/misc.js";

const LOOKUP = new Uint8Array(256);
const HEX_CHARS = "0123456789abcdef";

export const HEX = new Array<string>(256);

for (let i = 0; i < 256; i++)
	HEX[i] = HEX_CHARS[i >>> 4] + HEX_CHARS[i & 0x0f];

for (let i = 0; i < 10; i++)
	LOOKUP[48 + i] = i; // '0'-'9'
for (let i = 0; i < 6; i++) {
	LOOKUP[65 + i] = 10 + i; // 'A'-'F'
	LOOKUP[97 + i] = 10 + i; // 'a'-'f'
}

export function encodeHex(data: NettleWeb.BufferView): string {
	const length = data.length;
	let out = "";

	for (let i = 0; i < length; i++)
		out += HEX[data[i] & 0xff];

	return out;
}

export function decodeHex(data: string): NettleWeb.Buffer {
	const length = data.length >>> 1;
	if (length === 0)
		return emptyBuffer;

	const buffer = new Uint8Array(length);

	for (let i = 0, p = 0; i < length; i++, p += 2)
		buffer[i] = (LOOKUP[data.charCodeAt(p)] << 4) | LOOKUP[data.charCodeAt(p + 1)];

	return buffer;
}

const Hex: _NullProto<typeof NettleWeb.Hex> = {
	__proto__: null,
	encode: encodeHex,
	decode: decodeHex
};

export default freeze(Hex);
