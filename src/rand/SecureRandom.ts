import { encodeUTF8 } from "../coder/Charset.ts";
import Sha256Stream from "../hash/Sha256Stream.ts";
import { Uint8Array } from "../misc/intrinsics.js";
import { seedgen } from "../misc/misc.js";
import AES from "../utils/AES.ts";
import Counter from "../utils/Counter.js";
import AbstractRandom from "./AbstractRandom.js";

function normSeed(seed: NettleWeb.SeedInit): NettleWeb.BufferView {
	switch (typeof seed) {
		case "number":
			seed = Sha256Stream.instance.update([
				seed & 0xff,
				(seed >> 8) & 0xff,
				(seed >> 16) & 0xff,
				(seed >> 24) & 0xff
			]).hash();
			break;
		case "string":
			seed = Sha256Stream.instance.update(encodeUTF8(seed)).hash();
			break;
		default:
			if (seed.length !== 32)
				seed = Sha256Stream.instance.update(seed).hash();

			break;
	}
	return seed;
}

export default class SecureRandom extends AbstractRandom implements NettleWeb.SecureRandom {
	readonly #aes: NettleWeb.AES;
	readonly #buffer: Uint8Array;
	readonly #counter: Counter;

	#index: number = 16;

	get aes(): NettleWeb.AES {
		return this.#aes;
	}
	get counter(): Counter {
		return this.#counter;
	}

	constructor(seed?: NettleWeb.SeedInit | nul, counter?: NettleWeb.CounterInit | nul) {
		super();
		seed = normSeed(seed || seedgen(32));
		this.#aes = new AES(seed);
		this.#buffer = new Uint8Array(16);
		this.#counter = new Counter(counter);
	}

	rand(): number {
		const view = this.randBuf(new Array(4));
		return (((view[0] & 0xff) |
			((view[1] & 0xff) << 8) |
			((view[2] & 0xff) << 16) |
			((view[3] & 0xff) << 24)) >>> 0) / 4294967296;
	}

	randBuf<E extends NettleWeb.BufferLike>(buf: E): E {
		const counter = this.#counter;
		const buffer = this.#buffer;
		const length = buf.length;
		const aes = this.#aes;

		let index = this.#index;
		let off: number = 0;

		while (off < length) {
			const avail = 16 - index;
			if (avail < 1) {
				aes.encryptCTR(buffer, counter);
				counter.increment();
				index = 0;
				continue;
			}

			const bytes = Math.min(length - off, avail);
			for (let i = 0; i < bytes; i++)
				buf[off++] = buffer[index++];
		}

		this.#index = index;
		return buf;
	}

	setSeed(seed: NettleWeb.SeedInit) {
		this.#aes.setKey(normSeed(seed));
	}
}
