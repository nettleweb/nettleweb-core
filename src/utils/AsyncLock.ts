import Null from "../misc/Null.js";

export default class AsyncLock extends Null implements NettleWeb.AsyncLock {
	#locked: boolean = false;
	#callbacks: Function[] = [];

	get locked(): boolean { return this.#locked; }

	then(cb: any): any {
		if (typeof cb === "function") {
			if (this.#locked)
				this.#callbacks.push(cb);
			else
				cb();
		}
	}

	lock() {
		this.#locked = true;
	}

	unlock() {
		const cbs = this.#callbacks;
		this.#callbacks = [];
		this.#locked = false;

		for (const cb of cbs)
			cb();
	}
}
