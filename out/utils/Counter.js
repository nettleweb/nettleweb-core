import { floor, Uint8Array } from "../misc/intrinsics.js";
export default class Counter extends Uint8Array {
    get length() {
        return 16;
    }
    constructor(init) {
        super(16);
        this.#init(init);
    }
    #init(init) {
        if (init == null) {
            this.fill(0, 0, 15);
            this[15] = 1;
        }
        else if (typeof init === "number") {
            let value = init;
            for (let i = 15; i >= 0; i--) {
                this[i] = value % 256;
                value = floor(value / 256);
            }
        }
        else {
            const arr = Array.from(init);
            if (arr.length !== 16)
                throw new Error("Counter array length must be 16.");
            this.set(arr, 0);
        }
    }
    setState(init) {
        this.#init(init);
        return this;
    }
    increment() {
        for (let i = 15; i >= 0; i--) {
            const v = (this[i] + 1) & 0xff;
            this[i] = v;
            if (v !== 0)
                break;
        }
        return this;
    }
}
