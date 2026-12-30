import { Array, Error, floor, Uint8Array } from "../misc/intrinsics.js";

export default class Counter extends Uint8Array implements NettleWeb.Counter {
	get length(): number {
		return 16;
	}

	constructor(init?: NettleWeb.CounterInit | nul) {
		super(16);
		this.#init(init);
	}

	#init(init?: NettleWeb.CounterInit | nul) {
		if (init == null) {
			this.fill(0, 0, 15);
			this[15] = 1;
		} else if (typeof init === "number") {
			let value: number = init;

			for (let i = 15; i >= 0; i--) {
				this[i] = value % 256;
				value = floor(value / 256);
			}
		} else {
			let length = (init as NettleWeb.BufferView).length;
			if (typeof length !== "number") {
				init = Array.from(init);
				length = (init as NettleWeb.BufferView).length;
			}

			if (length !== 16)
				throw new Error("Counter array length must be 16.");

			this.set(init as NettleWeb.BufferView, 0);
		}
	}

	setState(init?: NettleWeb.CounterInit | nul): this {
		this.#init(init);
		return this;
	}

	increment(): this {
		for (let i = 15; i >= 0; i--) {
			const v = (this[i] + 1) & 0xff;
			this[i] = v;

			if (v !== 0)
				break;
		}

		return this;
	}
}
