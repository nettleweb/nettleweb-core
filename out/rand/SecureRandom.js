import { Uint8Array } from "../misc/intrinsics.js";
import { seedgen256 } from "../misc/misc.js";
import AES from "../utils/AES.js";
import Counter from "../utils/Counter.js";
import AbstractRandom from "./AbstractRandom.js";
export default class SecureRandom extends AbstractRandom {
    #aes;
    #buffer;
    #counter;
    #seed;
    #index = 16;
    get aes() {
        return this.#aes;
    }
    get seed() {
        return this.#seed;
    }
    get counter() {
        return this.#counter;
    }
    constructor(seed, counter) {
        super();
        const _seed = Array.from(seed ||= seedgen256());
        this.#aes = new AES(_seed);
        this.#seed = _seed;
        this.#buffer = new Uint8Array(16);
        this.#counter = new Counter(counter);
    }
    rand() {
        const view = this.randBuf(new Array(4));
        return (((view[0] & 0xff) |
            ((view[1] & 0xff) << 8) |
            ((view[2] & 0xff) << 16) |
            ((view[3] & 0xff) << 24)) >>> 0) / 4294967296;
    }
    randBuf(buf) {
        const counter = this.#counter;
        const buffer = this.#buffer;
        const length = buf.length;
        const aes = this.#aes;
        let index = this.#index;
        let off = 0;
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
    setSeed(seed) {
        const _seed = Array.from(seed);
        this.#aes.setKey(_seed);
        this.#seed = _seed;
    }
}
