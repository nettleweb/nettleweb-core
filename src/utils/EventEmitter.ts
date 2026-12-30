import { apply, ownKeys, Set } from "../misc/intrinsics.js";
import Null from "../misc/Null.js";

export default class EventEmitter extends Null implements NettleWeb.EventEmitter {
	readonly #listeners: Record<NettleWeb.EventKey, {
		cb: NettleWeb.EventListener,
		once: boolean;
	}[] | nul> = { __proto__: null } as any;

	on(e: NettleWeb.EventKey, cb: NettleWeb.EventListener): this {
		const list = (this.#listeners[e] ||= []);
		for (const e of list) {
			if (e.cb === cb) {
				e.once = false;
				return this;
			}
		}

		list.push({
			cb: cb,
			once: false
		});
		return this;
	}

	once(e: NettleWeb.EventKey, cb: NettleWeb.EventListener): this {
		const list = (this.#listeners[e] ||= []);
		for (const e of list) {
			if (e.cb === cb) {
				e.once = true;
				return this;
			}
		}

		list.push({
			cb: cb,
			once: true
		});
		return this;
	}

	off(e: NettleWeb.EventKey | nul, cb: NettleWeb.EventListener | nul): boolean {
		const map = this.#listeners;
		if (e != null) {
			const list = map[e];
			if (list != null) {
				if (cb != null) {
					for (let i = 0; i < list.length; i++) {
						if (list[i].cb === cb) {
							list.splice(i, 1);
							return true;
						}
					}
					return false;
				}
				return delete map[e];
			}
			return false;
		}

		let rt: boolean = false;

		if (cb != null) {
			for (const k of ownKeys(map)) {
				const list = map[k];
				if (list != null) {
					for (let i = 0; i < list.length; i++) {
						if (list[i].cb === cb) {
							list.splice(i, 1);
							rt = true;
							break;
						}
					}
				}
			}
		} else {
			for (const k of ownKeys(map)) {
				if (delete map[k])
					rt = true;
			}
		}

		return rt;
	}

	emit(e: NettleWeb.EventKey, ...v: any[]): boolean {
		const map = this.#listeners;
		const list = map[e];

		if (list != null && list.length > 0) {
			if (list.length === 1) {
				const it = list[0];
				if (it.once)
					delete map[e];
				apply(it.cb, this, v);
				return true;
			}

			const snapshot = list.slice();
			let write = 0;
			for (let i = 0; i < list.length; i++) {
				const it = list[i];
				if (!it.once)
					list[write++] = it;
			}
			if (write === 0)
				delete map[e];
			else
				list.length = write;

			for (let i = 0; i < snapshot.length; i++)
				apply(snapshot[i].cb, this, v);

			return true;
		}
		return false;
	}

	getListeners(e?: NettleWeb.EventKey | nul): NettleWeb.EventListener[] {
		const map = this.#listeners;
		if (e != null)
			return map[e]?.map((e) => e.cb) || [];

		const set = new Set<NettleWeb.EventListener>();

		for (const k of ownKeys(map)) {
			const list = map[k];
			if (list != null) {
				for (const e of list)
					set.add(e.cb);
			}
		}

		return [...set];
	}
}
