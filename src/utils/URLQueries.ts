import { Array, decodeURIComponent, encodeURIComponent, getProps } from "../misc/intrinsics.js";
import StringMap, { getEntries } from "./StringMap.js";

export default class URLQueries extends StringMap implements NettleWeb.URLQueries {
	constructor(init?: string | NettleWeb.StringMapInit | nul) {
		if (typeof (init ||= "") === "string") {
			super();
			if (init[0] === "?")
				init = init.slice(1);

			const entries = getEntries(this);
			if (init.length > 0) {
				for (const e of init.split("&")) {
					if (e.length === 0)
						continue;
					const sep = e.indexOf("=");
					if (sep >= 0)
						entries[decodeURIComponent(e.slice(0, sep))] = decodeURIComponent(e.slice(sep + 1));
					else
						entries[decodeURIComponent(e)] = "";
				}
			}
		} else super(init);
	}

	toString(): string {
		const entries = getEntries(this);
		const keys = getProps(entries);
		const len = keys.length;
		const out = new Array(len);

		for (let i = 0; i < len; i++) {
			const k = keys[i];
			out[i] = encodeURIComponent(k) + "=" + encodeURIComponent(entries[k]);
		}

		return out.join("&");
	}
}
