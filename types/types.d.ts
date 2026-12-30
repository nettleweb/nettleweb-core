/*! NettleWeb Core API Declarations | MITNC-1.0 License !*/
/// <reference lib="es2015" />

declare global {
	export type nul = null | undefined | void;
	export type Awaitable<T> = T | PromiseLike<T>;
	export type Comparator<T> = (a: T, b: T) => number;
	export type NettleWeb = typeof NettleWeb & { readonly NettleWeb: NettleWeb; };
	export type globalThis = typeof globalThis & { readonly NettleWeb: NettleWeb };

	export namespace NettleWeb {
		export const NettleWeb: NettleWeb;

		export function loadModule(name: string, module: object): void;
		export function removeModule(name: string): boolean;
		export function activeModules(): string[];

		//////////////////////////////////////////////////////
		// Null
		//////////////////////////////////////////////////////
		export interface Null {
		}
		export const Null: {
			new(): Null;
			readonly prototype: Null;
		};

		//////////////////////////////////////////////////////
		// Map
		//////////////////////////////////////////////////////
		export type MapInit<K, V> = MapLike<K, V> | Iterable<[K, V]> | { entries: () => Iterable<[K, V]>; };
		export type StringMapInit = MapInit<string, string> | Record<string, string>;

		export interface MapLike<K, V> {
			readonly size: number;

			has(key: K): boolean;
			get(key: K): V | null;
			set(key: K, value: V): void;
			clear(): void;
			delete(key: K): boolean;

			keys(): K[];
			values(): V[];
			entries(): [K, V][];
		}

		export interface TreeMap<K, V> extends MapLike<K, V>, Iterable<[K, V]> {
			[Symbol.iterator](): IterableIterator<[K, V]>;
		}
		export const TreeMap: {
			new <K, V>(init?: MapInit<K, V> | nul, cmpFn?: Comparator<K> | nul): TreeMap<K, V>;
			readonly prototype: TreeMap<any, any>;
		};

		export interface ArrayMap<K, V> extends MapLike<K, V>, Iterable<[K, V]> {
			[Symbol.iterator](): IterableIterator<[K, V]>;
		}
		export const ArrayMap: {
			new <K, V>(init?: ArrayMap<K, V> | nul): ArrayMap<K, V>;
			readonly prototype: ArrayMap<any, any>;
		};

		export interface StringMap extends MapLike<string, string>, Iterable<[string, string]> {
			[Symbol.iterator](): IterableIterator<[string, string]>;
		}
		export const StringMap: {
			new(init?: StringMapInit | nul): StringMap;
			readonly prototype: StringMap;
		};

		//////////////////////////////////////////////////////
		// Buffer
		//////////////////////////////////////////////////////
		export type BufferView = Buffer | number[] | ArrayLike<number>; // readonly
		export type BufferLike = Buffer | number[] | { // read+write
			readonly length: number;
			[i: number]: number;
		};

		export interface Buffer extends Uint8Array, Iterable<number>, ArrayLike<number> {
			readonly length: number;
			[Symbol.iterator](): ArrayIterator<number>;
		}
		export const Buffer: {
			new(): Buffer;
			readonly prototype: Buffer;
			readonly emptyBuffer: Buffer;

			merge(b1: BufferView, b2: BufferView): Buffer;
			concat(data: Iterable<BufferView>, length?: number | nul): Buffer;
			isBuffer(obj: any): obj is Buffer;
			isArrayBuffer(obj: any): obj is ArrayBufferLike;
		};

		//////////////////////////////////////////////////////
		// Random
		//////////////////////////////////////////////////////
		export type SeedInit = number | string | BufferView;

		export interface Random {
			setSeed(seed: SeedInit): void;
			rand(): number;
			randBuf<T extends BufferLike>(buf: T): T;
			randInt(max?: number | nul, min?: number | nul): number;
			randUUID(): string;
		}
		export const Random: {
			new(seed?: SeedInit | nul): Random;
			readonly prototype: Random;
		};

		export interface SecureRandom extends Random {
			readonly aes: AES;
			readonly counter: Counter;
		}
		export const SecureRandom: {
			new(seed?: SeedInit | nul, counter?: CounterInit | nul): SecureRandom;
			readonly prototype: SecureRandom;
		};

		//////////////////////////////////////////////////////
		// Charset
		//////////////////////////////////////////////////////
		export interface Charset {
			readonly name: string;
			encode(data: string): Buffer;
			decode(data: BufferView): string;
		}
		export const Charset: {
			new(name: string): Charset;
			readonly prototype: Charset;

			forName(name: string): Charset;
			isSupported(name: string): boolean;
			defaultCharset(): Charset;
		};

		//////////////////////////////////////////////////////
		// Async Lock
		//////////////////////////////////////////////////////
		export interface AsyncLock extends PromiseLike<void> {
			readonly locked: boolean;
			lock(): void;
			unlock(): void;
		}
		export const AsyncLock: {
			new(): AsyncLock;
			readonly prototype: AsyncLock;
		};

		//////////////////////////////////////////////////////
		// URL Parser
		//////////////////////////////////////////////////////
		export interface URLData {
			scheme: string;
			host: string;
			port: string;
			path: string;
			query: string;
			fragment: string;
		}

		export interface URL extends URLData {
			queries(): URLQueries;
			toString(): string;
		}
		export const URL: {
			new(data: string | URLData): URL;
			readonly prototype: URL;
		};

		export interface URLQueries extends StringMap {
			toString(): string;
		}
		export const URLQueries: {
			new(data?: string | StringMapInit | nul): URLQueries;
			readonly prototype: URLQueries;
		};

		//////////////////////////////////////////////////////
		// Event Emitter
		//////////////////////////////////////////////////////
		export type EventKey = number | string | symbol;
		export type EventListener = (...args: any[]) => void;

		export interface EventEmitter<M extends object = any> {
			on<E extends keyof M>(event: E, listener: M[E]): void;
			off<E extends keyof M>(event: E, listener: M[E]): boolean;
			once<E extends keyof M>(event: E, listener: M[E]): void;
			on(event: EventKey, listener: EventListener): void;
			off(event: EventKey, listener: EventListener): boolean;
			once(event: EventKey, listener: EventListener): void;
			off(event?: EventKey | nul): boolean;
			emit(event: EventKey, ...data: any[]): boolean;
			getListeners(event?: EventKey | nul): EventListener[];
		}
		export const EventEmitter: {
			new <E extends object = any>(): EventEmitter<E>;
			readonly prototype: EventEmitter;
		};

		//////////////////////////////////////////////////////
		// String Coders
		//////////////////////////////////////////////////////
		export const ASCII: Charset;
		export const UTF_8: Charset;
		export const UTF16BE: Charset;
		export const UTF16LE: Charset;
		export const UTF32BE: Charset;
		export const UTF32LE: Charset;

		//////////////////////////////////////////////////////
		// Binary Coders
		//////////////////////////////////////////////////////
		export namespace Hex {
			export function encode(data: BufferView): string;
			export function decode(data: string): Buffer;
		}
		export namespace Base32 {
			export function encode(data: BufferView): string;
			export function decode(data: string): Buffer;
		}
		export namespace Base58 {
			export function encode(data: BufferView): string;
			export function decode(data: string): Buffer;
		}
		export namespace Base64 {
			export function encode(data: BufferView): string;
			export function decode(data: string): Buffer;
		}

		//////////////////////////////////////////////////////
		// Object Serializers
		//////////////////////////////////////////////////////
		export namespace NTON {
			export function encode(data: any): Buffer;
			export function decode(data: Buffer): any;
		}

		//////////////////////////////////////////////////////
		// Encryption Algorithms
		//////////////////////////////////////////////////////
		export type CounterInit = number | BufferView | Iterable<number>;

		export interface Counter extends ArrayLike<number> {
			[i: number]: number;
			setState(init?: CounterInit | nul): this;
			increment(): this;
		}
		export const Counter: {
			new(init?: CounterInit | nul): Counter;
			readonly prototype: Counter;
		};

		export interface AES {
			setKey(key: BufferView): this;
			encrypt<T extends BufferLike>(buf: T): T;
			decrypt<T extends BufferLike>(buf: T): T;
			encryptCTR<T extends BufferLike>(buf: T, counter: Counter): T;
			decryptCTR<T extends BufferLike>(buf: T, counter: Counter): T;
		}
		export const AES: {
			new(key: BufferView): AES;
			readonly prototype: AES;
		};

		//////////////////////////////////////////////////////
		// Hash Functions
		//////////////////////////////////////////////////////
		export interface HashStream {
			readonly algorithm: string;
			readonly hashLength: number;

			hash(): number[];
			reset(): this;
			update(data: BufferView): this;
		}
		export const HashStream: {
			new(): HashStream;
			readonly prototype: HashStream;
		};

		export interface Sha1Stream extends HashStream {
		}
		export const Sha1Stream: {
			new(): Sha1Stream;
			readonly prototype: Sha1Stream;
		};

		export interface Sha256Stream extends HashStream {
		}
		export const Sha256Stream: {
			new(): Sha256Stream;
			readonly prototype: Sha256Stream;
		};

		export interface HmacSha1Stream extends HashStream {
		}
		export const HmacSha1Stream: {
			new(key: BufferView): HmacSha1Stream;
			readonly prototype: HmacSha1Stream;
		};

		export interface HmacSha256Stream extends HashStream {
		}
		export const HmacSha256Stream: {
			new(key: BufferView): HmacSha256Stream;
			readonly prototype: HmacSha256Stream;
		};

		export function md5(data: string | BufferView): string;
		export function sha1(data: string | BufferView): string;
		export function sha256(data: string | BufferView): string;
		export function cyrb128(data: string | BufferView): string;
		export function hmac_sha1(key: BufferView, data: BufferView): number[];
		export function hmac_sha256(key: BufferView, data: BufferView): number[];

		//////////////////////////////////////////////////////
		// Other Util Functions
		//////////////////////////////////////////////////////
		export namespace Path {
			export function name(path: string): string;
			export function join(...parts: string[]): string;
			export function parent(path: string): string;
			export function extname(path: string): string;
			export function normalize(path: string): string;
		}
	}
}

export { NettleWeb };
export default NettleWeb;
