import { getProps, objEntries, objValues, symIterator } from "../misc/intrinsics.js";
import Null from "../misc/Null.js";

export let getEntries: (obj: StringMap) => Record<string, string>;

export default class StringMap extends Null implements NettleWeb.StringMap {
	readonly #entries: Record<string, string>;

	get size(): number {
		return getProps(this.#entries).length;
	}

	static {
		getEntries = (obj) => obj.#entries;
	}

	constructor(init?: NettleWeb.StringMapInit | nul) {
		super();
		const entries = { __proto__: null } as any;
		if (init != null) {
			if (symIterator in init) {
				for (const [k, v] of init)
					entries[k] = v;
			} else if (typeof init.entries === "function") {
				for (const [k, v] of init.entries())
					entries[k] = v;
			} else {
				for (const k of getProps(init))
					entries[k] = (init as any)[k];
			}
		}
		this.#entries = entries;
	}

	has(key: string): boolean {
		return key in this.#entries;
	}

	get(key: string): string | null {
		return this.#entries[key] ?? null;
	}

	set(key: string, value: string): this {
		this.#entries[key] = value;
		return this;
	}

	clear(): this {
		const entries = this.#entries;
		for (const k of getProps(entries))
			delete entries[k];

		return this;
	}

	delete(key: string): boolean {
		const entries = this.#entries;
		if (key in entries) {
			delete entries[key];
			return true;
		}
		return false;
	}

	keys(): string[] {
		return getProps(this.#entries);
	}

	values(): string[] {
		return objValues(this.#entries);
	}

	entries(): [string, string][] {
		return objEntries(this.#entries);
	}

	[symIterator](): IterableIterator<[string, string]> {
		return objEntries(this.#entries).values();
	}
}
