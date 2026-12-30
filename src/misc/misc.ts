import { getRandomBytes, random, Uint8Array } from "./intrinsics.js";

export const DEFAULT_CMP = (a: any, b: any) => a < b ? -1 : a > b ? 1 : 0;
export const emptyBuffer = new Uint8Array(0);
export const singleBuffer = new Uint8Array(1);

export function bufferMerge(b1: NettleWeb.BufferView, b2: NettleWeb.BufferView): NettleWeb.Buffer {
	const offset = b1.length;
	const buffer = new Uint8Array(offset + b2.length);
	buffer.set(b1, 0);
	buffer.set(b2, offset);
	return buffer;
}

export function bufferConcat(data: Iterable<NettleWeb.BufferView>, length?: number | nul): NettleWeb.Buffer {
	if (typeof length !== "number" || length < 0) {
		length = 0;

		for (const e of data)
			length += e.length;
	}

	const buffer = new Uint8Array(length);
	let offset: number = 0;

	for (const e of data) {
		const length = e.length;
		buffer.set(e, offset);
		offset += length;
	}

	return buffer;
}

export function seedgen(len: number): Uint8Array {
	const seed = new Uint8Array(len);
	if (len === 0)
		return seed;
	if (getRandomBytes != null)
		return getRandomBytes(seed);

	const rem = len & 3;
	const end = len - rem;
	let i = 0;

	while (i < end) {
		const rand = (random() * 0x1_0000_0000) >>> 0;
		seed[i++] = rand & 0xff;
		seed[i++] = (rand >>> 8) & 0xff;
		seed[i++] = (rand >>> 16) & 0xff;
		seed[i++] = (rand >>> 24) & 0xff;
	}

	if (rem > 0) {
		let rand = (random() * 0x1_0000_0000) >>> 0;
		while (i < len) {
			seed[i++] = rand & 0xff;
			rand >>>= 8;
		}
	}

	return seed;
}
