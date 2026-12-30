import { decodeUTF8 } from "../coder/Charset.js";
import { Array, DataView, Error, freeze, getProps, isArray, isArrayBuffer, isArrayBufferView, isSafeInteger, isUint8Array, Uint32Array, Uint8Array } from "../misc/intrinsics.js";

const enum DataID {
	Void = 0,
	Null = 255,
	True = 1,
	False = 2,

	int8 = 20,
	int16 = 21,
	int32 = 22,
	int64 = 23,
	uint8 = 10,
	uint16 = 11,
	uint32 = 12,
	uint64 = 13,
	float32 = 32,
	float64 = 33,

	array = 99,
	object = 100,
	string = 101,
	binary = 102,
}

// Reusable memory pools for encoding
let encodeInUse = false;
let e_buf = new Uint8Array(1024);
let e_view = new DataView(e_buf.buffer);
let es_keys: any[] = [];
let es_target: any[] = [];
let es_isobject = new Uint8Array(32);
let es_length = new Uint32Array(32);
let es_index = new Uint32Array(32);

// Reusable memory pools for decoding
let decodeInUse = false;
let ds_target: any[] = [];
let ds_isobject = new Uint8Array(32);
let ds_length = new Uint32Array(32);
let ds_index = new Uint32Array(32);

function writeUTF8(buf: Uint8Array, off: number, str: string): number {
	const len = str.length;
	for (let i = 0; i < len; i++) {
		let c = str.charCodeAt(i);
		if (c < 0x80) {
			buf[off++] = c;
		} else if (c < 0x800) {
			buf[off++] = 0xc0 | (c >> 6);
			buf[off++] = 0x80 | (c & 0x3f);
		} else if (c < 0xd800 || c > 0xdfff) {
			buf[off++] = 0xe0 | (c >> 12);
			buf[off++] = 0x80 | ((c >> 6) & 0x3f);
			buf[off++] = 0x80 | (c & 0x3f);
		} else if (c < 0xdc00 && i + 1 < len) {
			const c2 = str.charCodeAt(i + 1);
			if (c2 >= 0xdc00 && c2 <= 0xdfff) {
				i++;
				c = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
				buf[off++] = 0xf0 | (c >> 18);
				buf[off++] = 0x80 | ((c >> 12) & 0x3f);
				buf[off++] = 0x80 | ((c >> 6) & 0x3f);
				buf[off++] = 0x80 | (c & 0x3f);
			} else {
				buf[off++] = 0xef;
				buf[off++] = 0xbf;
				buf[off++] = 0xbd;
			}
		} else {
			buf[off++] = 0xef;
			buf[off++] = 0xbf;
			buf[off++] = 0xbd;
		}
	}
	return off;
}

function encodeNTON(value: any): NettleWeb.Buffer {
	const pooled = !encodeInUse;
	let buf: typeof e_buf;
	let view: typeof e_view;
	let s_keys: any[];
	let s_target: any[];
	let s_isobject: typeof es_isobject;
	let s_length: typeof es_length;
	let s_index: typeof es_index;

	if (pooled) {
		encodeInUse = true;
		buf = e_buf;
		view = e_view;
		s_keys = es_keys;
		s_target = es_target;
		s_isobject = es_isobject;
		s_length = es_length;
		s_index = es_index;
	} else {
		buf = new Uint8Array(1024);
		view = new DataView(buf.buffer);
		s_keys = [];
		s_target = [];
		s_isobject = new Uint8Array(32);
		s_length = new Uint32Array(32);
		s_index = new Uint32Array(32);
	}

	const ensureCap = (offset: number, needed: number) => {
		const cur_cap = buf.length;
		const min_cap = offset + needed;
		if (min_cap > cur_cap) {
			let new_cap = cur_cap * 2;
			if (new_cap < min_cap)
				new_cap = min_cap;
			const nbuf = new Uint8Array(new_cap);
			nbuf.set(buf.subarray(0, offset));
			buf = nbuf;
			view = new DataView(nbuf.buffer);
		}
	};

	const growStack = () => {
		const n_cap = s_length.length * 2;
		const n_isobject = new Uint8Array(n_cap);
		n_isobject.set(s_isobject);
		s_isobject = n_isobject;
		const n_length = new Uint32Array(n_cap);
		n_length.set(s_length);
		s_length = n_length;
		const n_index = new Uint32Array(n_cap);
		n_index.set(s_index);
		s_index = n_index;
	};

	let off = 6;
	try {
		buf[0] = 0x80; buf[1] = 0x63; buf[2] = 0x62;
		buf[3] = 0x6a; buf[4] = 0x66; buf[5] = 0x02;

		let val = value;
		let hasVal = true;
		let depth = 0;

		while (hasVal || depth > 0) {
			if (hasVal) {
				hasVal = false;
				switch (typeof val) {
					case "undefined":
						ensureCap(off, 1);
						buf[off++] = DataID.Void;
						break;
					case "boolean":
						ensureCap(off, 1);
						buf[off++] = val ? DataID.True : DataID.False;
						break;
					case "string": {
						ensureCap(off, 5 + val.length * 3);
						buf[off++] = DataID.string;
						const lenOff = off;
						off += 4;
						const endOff = writeUTF8(buf, off, val);
						const len = endOff - off;
						buf[lenOff] = len & 0xff;
						buf[lenOff + 1] = (len >>> 8) & 0xff;
						buf[lenOff + 2] = (len >>> 16) & 0xff;
						buf[lenOff + 3] = (len >>> 24) & 0xff;
						off = endOff;
						break;
					}
					case "number": {
						if (isSafeInteger(val)) {
							if (val >= 0) {
								if (val < 0x100) {
									ensureCap(off, 2);
									buf[off++] = DataID.uint8;
									buf[off++] = val;
									break;
								}
								if (val < 0x1_0000) {
									ensureCap(off, 3);
									buf[off++] = DataID.uint16;
									buf[off++] = val & 0xff;
									buf[off++] = (val >>> 8) & 0xff;
									break;
								}
								if (val < 0x1_0000_0000) {
									ensureCap(off, 5);
									buf[off++] = DataID.uint32;
									buf[off++] = val & 0xff;
									buf[off++] = (val >>> 8) & 0xff;
									buf[off++] = (val >>> 16) & 0xff;
									buf[off++] = (val >>> 24) & 0xff;
									break;
								}
							} else {
								if (val >= -0x80) {
									ensureCap(off, 2);
									buf[off++] = DataID.int8;
									buf[off++] = val;
									break;
								}
								if (val >= -0x8000) {
									ensureCap(off, 3);
									buf[off++] = DataID.int16;
									buf[off++] = val & 0xff;
									buf[off++] = (val >>> 8) & 0xff;
									break;
								}
								if (val >= -0x8000_0000) {
									ensureCap(off, 5);
									buf[off++] = DataID.int32;
									buf[off++] = val & 0xff;
									buf[off++] = (val >>> 8) & 0xff;
									buf[off++] = (val >>> 16) & 0xff;
									buf[off++] = (val >>> 24) & 0xff;
									break;
								}
							}
						}

						ensureCap(off, 9);
						buf[off++] = DataID.float64;
						view.setFloat64(off, val, true);
						off += 8;
						break;
					}
					case "bigint": {
						ensureCap(off, 9);
						if (val >= 0n) {
							buf[off++] = DataID.uint64;
							view.setBigUint64(off, val, true);
						} else {
							buf[off++] = DataID.int64;
							view.setBigInt64(off, val, true);
						}
						off += 8;
						break;
					}
					case "object": {
						if (val === null) {
							ensureCap(off, 1);
							buf[off++] = DataID.Null;
						} else if (isArray(val)) {
							const len = val.length;
							ensureCap(off, 5);
							buf[off++] = DataID.array;
							buf[off++] = len & 0xff;
							buf[off++] = (len >>> 8) & 0xff;
							buf[off++] = (len >>> 16) & 0xff;
							buf[off++] = (len >>> 24) & 0xff;

							if (len > 0) {
								if (depth >= s_length.length)
									growStack();

								s_keys[depth] = null;
								s_target[depth] = val;
								s_isobject[depth] = 0;
								s_length[depth] = len;
								s_index[depth] = 0;
								depth++;
							}
						} else if (isArrayBufferView(val)) {
							if (!isUint8Array(val))
								val = new Uint8Array(val.buffer, val.byteOffset, val.byteLength);

							const len = val.length;
							ensureCap(off, 5 + len);
							buf[off++] = DataID.binary;
							buf[off++] = len & 0xff;
							buf[off++] = (len >>> 8) & 0xff;
							buf[off++] = (len >>> 16) & 0xff;
							buf[off++] = (len >>> 24) & 0xff;
							buf.set(val, off);
							off += len;
						} else if (isArrayBuffer(val)) {
							const b = new Uint8Array(val);
							const len = b.length;
							ensureCap(off, 5 + len);
							buf[off++] = DataID.binary;
							buf[off++] = len & 0xff;
							buf[off++] = (len >>> 8) & 0xff;
							buf[off++] = (len >>> 16) & 0xff;
							buf[off++] = (len >>> 24) & 0xff;
							buf.set(b, off);
							off += len;
						} else {
							const keys = getProps(val);
							const len = keys.length;
							ensureCap(off, 5);

							buf[off++] = DataID.object;
							buf[off++] = len & 0xff;
							buf[off++] = (len >>> 8) & 0xff;
							buf[off++] = (len >>> 16) & 0xff;
							buf[off++] = (len >>> 24) & 0xff;

							if (len > 0) {
								if (depth >= s_length.length)
									growStack();

								s_keys[depth] = keys;
								s_target[depth] = val;
								s_isobject[depth] = 1;
								s_length[depth] = len;
								s_index[depth] = 0;
								depth++;
							}
						}
						break;
					}
					default:
						throw new Error("Object contains non-serializable values.");
				}
			}

			while (depth > 0) {
				const top = depth - 1;
				const idx = s_index[top];

				if (idx < s_length[top]) {
					s_index[top] = idx + 1;
					if (s_isobject[top] === 1) {
						const key: string = s_keys[top][idx];
						ensureCap(off, 4 + key.length * 3);
						const lenOff = off;
						off += 4;
						const endOff = writeUTF8(buf, off, key);
						const kLen = endOff - off;
						buf[lenOff] = kLen & 0xff;
						buf[lenOff + 1] = (kLen >>> 8) & 0xff;
						buf[lenOff + 2] = (kLen >>> 16) & 0xff;
						buf[lenOff + 3] = (kLen >>> 24) & 0xff;
						off = endOff;
						val = s_target[top][key];
					} else {
						val = s_target[top][idx];
					}

					hasVal = true;
					break;
				} else {
					s_target[top] = null;
					s_keys[top] = null;
					depth--;
				}
			}
		}

		return buf.slice(0, off);
	} finally {
		s_keys.length = 0;
		s_target.length = 0;
		if (pooled) {
			e_buf = buf;
			e_view = view;
			es_isobject = s_isobject;
			es_length = s_length;
			es_index = s_index;
			encodeInUse = false;
		}
	}
}

function decodeNTON(data: NettleWeb.Buffer): any {
	const dataLen = data.length;
	if (dataLen < 6 || data[0] !== 0x80 || data[1] !== 0x63 || data[2] !== 0x62 ||
		data[3] !== 0x6a || data[4] !== 0x66 || data[5] !== 0x02) {
		throw new Error("Parse Error: Invalid magic value");
	}

	const pooled = !decodeInUse;
	let s_target: any[];
	let s_isobject: typeof ds_isobject;
	let s_length: typeof ds_length;
	let s_index: typeof ds_index;

	if (pooled) {
		decodeInUse = true;
		s_target = ds_target;
		s_isobject = ds_isobject;
		s_length = ds_length;
		s_index = ds_index;
	} else {
		s_target = [];
		s_isobject = new Uint8Array(32);
		s_length = new Uint32Array(32);
		s_index = new Uint32Array(32);
	}

	const growStack = () => {
		const n_cap = s_length.length * 2;
		const n_isobject = new Uint8Array(n_cap);
		n_isobject.set(s_isobject);
		s_isobject = n_isobject;
		const n_length = new Uint32Array(n_cap);
		n_length.set(s_length);
		s_length = n_length;
		const n_index = new Uint32Array(n_cap);
		n_index.set(s_index);
		s_index = n_index;
	};

	const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
	const virtualRoot: any[] = [null];

	try {
		s_target[0] = virtualRoot;
		s_isobject[0] = 0;
		s_length[0] = 1;
		s_index[0] = 0;
		let depth = 1;
		let off = 6;

		while (depth > 0) {
			const top = depth - 1;
			let key: string;
			let idx: number;

			if (s_isobject[top] === 1) {
				if (off + 4 > dataLen)
					throw new Error("Parse Error: Unexpected end of input");
				const kLen = (data[off] | (data[off + 1] << 8) | (data[off + 2] << 16) | (data[off + 3] << 24)) >>> 0;
				off += 4;
				if (kLen > dataLen - off)
					throw new Error("Parse Error: Unexpected end of input");
				key = decodeUTF8(data.subarray(off, off + kLen));
				off += kLen;
				s_index[top]++;
			} else {
				idx = s_index[top]++;
			}

			if (off >= dataLen)
				throw new Error("Parse Error: Unexpected end of input");

			const id = data[off++];
			let val: any;

			switch (id) {
				case DataID.Void:
					break;
				case DataID.Null:
					val = null;
					break;
				case DataID.True:
					val = true;
					break;
				case DataID.False:
					val = false;
					break;
				case DataID.uint8:
					if (off >= dataLen)
						throw new Error("Parse Error: Unexpected end of input");
					val = data[off++];
					break;
				case DataID.uint16:
					if (off + 2 > dataLen)
						throw new Error("Parse Error: Unexpected end of input");
					val = view.getUint16(off, true);
					off += 2;
					break;
				case DataID.uint32:
					if (off + 4 > dataLen)
						throw new Error("Parse Error: Unexpected end of input");
					val = view.getUint32(off, true);
					off += 4;
					break;
				case DataID.uint64:
					if (off + 8 > dataLen)
						throw new Error("Parse Error: Unexpected end of input");
					val = view.getBigUint64(off, true);
					off += 8;
					break;
				case DataID.int8:
					if (off >= dataLen)
						throw new Error("Parse Error: Unexpected end of input");
					val = view.getInt8(off++);
					break;
				case DataID.int16:
					if (off + 2 > dataLen)
						throw new Error("Parse Error: Unexpected end of input");
					val = view.getInt16(off, true);
					off += 2;
					break;
				case DataID.int32:
					if (off + 4 > dataLen)
						throw new Error("Parse Error: Unexpected end of input");
					val = view.getInt32(off, true);
					off += 4;
					break;
				case DataID.int64:
					if (off + 8 > dataLen)
						throw new Error("Parse Error: Unexpected end of input");
					val = view.getBigInt64(off, true);
					off += 8;
					break;
				case DataID.float32:
					if (off + 4 > dataLen)
						throw new Error("Parse Error: Unexpected end of input");
					val = view.getFloat32(off, true);
					off += 4;
					break;
				case DataID.float64:
					if (off + 8 > dataLen)
						throw new Error("Parse Error: Unexpected end of input");
					val = view.getFloat64(off, true);
					off += 8;
					break;
				case DataID.string: {
					if (off + 4 > dataLen)
						throw new Error("Parse Error: Unexpected end of input");
					const length = view.getUint32(off, true);
					off += 4;
					if (length > dataLen - off)
						throw new Error("Parse Error: Unexpected end of input");
					val = decodeUTF8(data.subarray(off, off + length));
					off += length;
					break;
				}
				case DataID.binary: {
					if (off + 4 > dataLen)
						throw new Error("Parse Error: Unexpected end of input");
					const length = view.getUint32(off, true);
					off += 4;
					if (length > dataLen - off)
						throw new Error("Parse Error: Unexpected end of input");
					val = data.subarray(off, off + length);
					off += length;
					break;
				}
				case DataID.array: {
					if (off + 4 > dataLen)
						throw new Error("Parse Error: Unexpected end of input");
					const length = view.getUint32(off, true);
					off += 4;
					if (length > dataLen - off)
						throw new Error("Parse Error: Invalid array length");

					const child = new Array(length);
					if (s_isobject[top] === 1)
						s_target[top][key!] = child;
					else
						s_target[top][idx!] = child;

					if (length > 0) {
						if (depth >= s_length.length)
							growStack();

						s_target[depth] = child;
						s_isobject[depth] = 0;
						s_index[depth] = 0;
						s_length[depth] = length;
						depth++;
					}

					while (depth > 0 && s_index[depth - 1] === s_length[depth - 1]) {
						depth--;
						s_target[depth] = null;
					}

					continue;
				}
				case DataID.object: {
					if (off + 4 > dataLen)
						throw new Error("Parse Error: Unexpected end of input");
					const length = view.getUint32(off, true);
					off += 4;
					if (length > (dataLen - off) / 5)
						throw new Error("Parse Error: Invalid object length");

					const child = { __proto__: null };
					if (s_isobject[top] === 1)
						s_target[top][key!] = child;
					else
						s_target[top][idx!] = child;

					if (length > 0) {
						if (depth >= s_length.length)
							growStack();

						s_target[depth] = child;
						s_isobject[depth] = 1;
						s_index[depth] = 0;
						s_length[depth] = length;
						depth++;
					}

					while (depth > 0 && s_index[depth - 1] === s_length[depth - 1]) {
						depth--;
						s_target[depth] = null;
					}

					continue;
				}
				default:
					throw new Error("Parse Error: Invalid data ID: " + id);
			}

			if (s_isobject[top] === 1)
				s_target[top][key!] = val;
			else
				s_target[top][idx!] = val;

			while (depth > 0 && s_index[depth - 1] === s_length[depth - 1]) {
				depth--;
				s_target[depth] = null;
			}
		}

		return virtualRoot[0];
	} finally {
		s_target.length = 0;
		if (pooled) {
			ds_isobject = s_isobject;
			ds_length = s_length;
			ds_index = s_index;
			decodeInUse = false;
		}
	}
}

const NTON: _NullProto<typeof NettleWeb.NTON> = {
	__proto__: null,
	encode: encodeNTON,
	decode: decodeNTON
};
export default freeze(NTON);
