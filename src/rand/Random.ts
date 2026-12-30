import { encodeUTF8 } from "../coder/Charset.js";
import HashStream from "../hash/HashStream.js";
import { imul, Uint32Array } from "../misc/intrinsics.js";
import { seedgen } from "../misc/misc.js";
import AbstractRandom from "./AbstractRandom.js";

const INV_2_53 = 1.1102230246251565e-16;

function fmix32(h: number): number {
	h ^= h >>> 16;
	h = imul(h, 0x85ebca6b);
	h ^= h >>> 13;
	h = imul(h, 0xc2b2ae35);
	return (h ^ (h >>> 16)) | 0;
}

export default class Random extends AbstractRandom implements NettleWeb.Random {
	#state: Uint32Array = new Uint32Array(4);

	constructor(seed?: NettleWeb.SeedInit | nul) {
		super();
		this.setSeed(seed ?? seedgen(16));
	}

	rand(): number {
		const state = this.#state;
		let tHi = state[0], tLo = state[1];
		const yHi = state[2], yLo = state[3];
		state[0] = yHi;
		state[1] = yLo;

		tHi ^= (tHi << 23) | (tLo >>> 9);
		tLo ^= tLo << 23;
		tLo ^= (tLo >>> 18) | (tHi << 14);
		tHi ^= tHi >>> 18;
		tHi ^= yHi ^ (yHi >>> 5);
		tLo ^= yLo ^ ((yLo >>> 5) | (yHi << 27));

		state[2] = tHi;
		state[3] = tLo;

		const resLo = (tLo + yLo) >>> 0;
		const resHi = (tHi + yHi + (resLo < (yLo >>> 0) ? 1 : 0)) >>> 0;
		return (resHi * 2097152 + (resLo >>> 11)) * INV_2_53;
	}

	setSeed(seed: NettleWeb.SeedInit): this {
		const state = this.#state;

		if (typeof seed === "number") {
			const lo = seed | 0;
			const hi = (seed / 0x1_0000_0000) | 0;
			let h = lo ^ fmix32((hi + 0x9e3779b9) | 0);

			// SplitMix-style expansion so every seed bit affects all 128 bits of state
			state[0] = fmix32((h = (h + 0x9e3779b9) | 0));
			state[1] = fmix32((h = (h + 0x9e3779b9) | 0));
			state[2] = fmix32((h = (h + 0x9e3779b9) | 0));
			state[3] = fmix32((h = (h + 0x9e3779b9) | 0));
		} else {
			if (typeof seed === "string")
				seed = HashStream.instance.update(encodeUTF8(seed)).hash();
			else if (seed.length !== 16)
				seed = HashStream.instance.update(seed).hash();

			for (let i = 0, p = 0; i < 4; i++)
				state[i] = (seed[p++] & 0xff) | ((seed[p++] & 0xff) << 8) | ((seed[p++] & 0xff) << 16) | ((seed[p++] & 0xff) << 24);
		}

		// xorshift128+ cannot escape an all-zero state
		if ((state[0] | state[1] | state[2] | state[3]) === 0)
			state[3] = 1;

		return this;
	}
}
