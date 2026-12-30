import { Array, symIterator } from "../misc/intrinsics.js";
import Null from "../misc/Null.js";

export default class ArrayMap<K, V> extends Null implements NettleWeb.ArrayMap<K, V> {
	readonly #entries: [K, V][];

	get size(): number {
		return this.#entries.length;
	}

	constructor(init?: NettleWeb.MapInit<K, V> | nul) {
		super();
		const entries: [K, V][] = [];
		if (init != null) {
			for (const [k, v] of (symIterator in init ? init : init.entries()))
				entries.push([k, v]);
		}
		this.#entries = entries;
	}

	has(key: K): boolean {
		for (const [k] of this.#entries) {
			if (key === k)
				return true;
		}
		return false;
	}

	get(key: K): V | null {
		for (const [k, v] of this.#entries) {
			if (key === k)
				return v;
		}
		return null;
	}

	set(key: K, value: V): this {
		const entries = this.#entries;
		for (const e of entries) {
			if (e[0] === key) {
				e[1] = value;
				return this;
			}
		}
		entries.push([key, value]);
		return this;
	}

	clear(): this {
		this.#entries.length = 0;
		return this;
	}

	delete(key: K): boolean {
		const entries = this.#entries;
		const length = entries.length;

		for (let i = 0; i < length; i++) {
			if (entries[i][0] === key) {
				entries.splice(i, 1);
				return true;
			}
		}

		return false;
	}

	keys(): K[] {
		const entries = this.#entries;
		const length = entries.length;
		const result = new Array<K>(length);

		for (let i = 0; i < length; i++)
			result[i] = entries[i][0];

		return result;
	}

	values(): V[] {
		const entries = this.#entries;
		const length = entries.length;
		const result = new Array<V>(length);

		for (let i = 0; i < length; i++)
			result[i] = entries[i][1];

		return result;
	}

	entries(): [K, V][] {
		const entries = this.#entries;
		const length = entries.length;
		const result = new Array<[K, V]>(length);

		// create deep copy
		for (let i = 0; i < length; i++) {
			const e = entries[i];
			result[i] = [e[0], e[1]];
		}

		return result;
	}

	[symIterator](): IterableIterator<[K, V]> {
		return this.#entries.values();
	}
}
