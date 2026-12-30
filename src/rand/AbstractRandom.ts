import { HEX } from "../coder/Hex.js";
import { floor, Uint8Array } from "../misc/intrinsics.js";
import Null from "../misc/Null.js";

export default abstract class AbstractRandom extends Null implements NettleWeb.Random {
	abstract rand(): number;
	abstract setSeed(seed: NettleWeb.SeedInit): void;

	randBuf<E extends NettleWeb.BufferLike>(buf: E): E {
		const len = buf.length;
		const rlen = len & 3;
		const llen = len - rlen;

		for (let i = 0; i < llen;) {
			const rand = (this.rand() * 4294967296) >>> 0;
			buf[i++] = rand & 0xff;
			buf[i++] = (rand >>> 8) & 0xff;
			buf[i++] = (rand >>> 16) & 0xff;
			buf[i++] = (rand >>> 24) & 0xff;
		}

		if (rlen > 0) {
			let rand = (this.rand() * 4294967296) >>> 0;
			for (let i = llen; i < len; i++) {
				buf[i] = rand & 0xff;
				rand >>>= 8;
			}
		}

		return buf;
	}

	randInt(max?: number | nul, min?: number | nul): number {
		min ??= 0;
		max ??= 4294967296;
		return min + floor(this.rand() * (max - min));
	}

	randUUID(): string {
		const buf = this.randBuf(new Uint8Array(16));

		// Set the version (4) and variant (8, 9, A, or B) bits
		buf[6] = (buf[6] & 0x0f) | 0x40;
		buf[8] = (buf[8] & 0x3f) | 0x80;

		return HEX[buf[0]] + HEX[buf[1]] + HEX[buf[2]] + HEX[buf[3]] + "-" +
			HEX[buf[4]] + HEX[buf[5]] + "-" +
			HEX[buf[6]] + HEX[buf[7]] + "-" +
			HEX[buf[8]] + HEX[buf[9]] + "-" +
			HEX[buf[10]] + HEX[buf[11]] + HEX[buf[12]] + HEX[buf[13]] + HEX[buf[14]] + HEX[buf[15]];
	}
}
