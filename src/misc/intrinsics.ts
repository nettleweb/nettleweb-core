
declare global {
	export var self: globalThis;
	export var window: globalThis;
	export type _NullProto<T> = T & { __proto__: null; };
	export type _WithProto<T, P> = T & { __proto__: P; };
}

export const {
	PI,
	sin, cos, tan, sinh, cosh, tanh, atan2,
	acos, asin, atan, asinh, acosh, atanh,
	abs, ceil, floor, round, max, min,
	exp, expm1, log, log1p, log2, log10,
	pow, sqrt, cbrt, sign, imul, random
} = Math;

export const {
	parse: jsonParse,
	stringify: jsonStringify,
} = JSON;

export const TWO_PI = 2 * PI;

export const global: globalThis = typeof globalThis === "object" ? globalThis : typeof window === "object" ? window : typeof self === "object" ? self : Function("return this;")()
export const {
	Map,
	Set,
	Date,
	Array,
	Error,
	String,
	Number,
	Object,
	Symbol,
	Boolean,
	DataView,
	Int32Array,
	Uint8Array,
	Uint16Array,
	Uint32Array,
	ArrayBuffer,
	Float32Array,
	Float64Array,

	parseInt,
	parseFloat,
	encodeURIComponent,
	decodeURIComponent
} = global;

export const {
	keys: getProps, // rename to prevent conflict as 'keys' is a common identifier
	values: objValues,
	entries: objEntries,

	seal,
	freeze,
	setPrototypeOf,
	getPrototypeOf,
	defineProperty,
	defineProperties,
	preventExtensions
} = Object;

export const {
	fromCharCode,
	fromCodePoint
} = String;

export const {
	isNaN,
	isFinite,
	isSafeInteger
} = Number;

export const symIterator: typeof Symbol.iterator = Symbol.iterator;
export const symToString: typeof Symbol.toStringTag = Symbol.toStringTag;

export const {
	now
} = Date;

export const {
	isArray
} = Array;

export const {
	apply,
	ownKeys,
	construct,
	getOwnPropertyDescriptor
} = Reflect;

export const {
	isView: isArrayBufferView
} = ArrayBuffer;

export let getRandomBytes: ((buf: Uint8Array) => Uint8Array) | null = null;

{
	const crypto = (global as any).crypto;
	if (crypto != null && typeof crypto === "object") {
		const rand = crypto.getRandomValues;
		if (typeof rand === "function")
			getRandomBytes = rand;
	}
}

export function isArrayBuffer(obj: any): obj is ArrayBuffer {
	if (obj == null || typeof obj !== "object" || typeof obj.byteLength !== "number")
		return false;

	try {
		new DataView(obj, 0, 0);
		return true;
	} catch (err) {
		return false;
	}
}

export function isUint8Array(obj: any): obj is Uint8Array {
	if (isArrayBufferView(obj)) {
		const tag = (obj as any)[symToString];
		return tag === "Uint8Array" || tag === "Buffer";
	}
	return false;
}

for (const { prototype } of [Map, Set, Date, Array, Error, String, Number, Object, Symbol, Boolean, DataView,
	Int32Array, Uint8Array, Uint16Array, Uint32Array, ArrayBuffer, Float32Array, Float64Array]) {
	freeze(prototype);
}

const _Function = global.Function;
export { _Function as Function };
