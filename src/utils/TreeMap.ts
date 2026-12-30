import { Array, symIterator } from "../misc/intrinsics.js";
import { DEFAULT_CMP } from "../misc/misc.js";
import Null from "../misc/Null.js";

interface Node<K, V> {
	key: K;
	value: V;
	height: number;
	left: Node<K, V> | null;
	right: Node<K, V> | null;
}

function nodeHeight<K, V>(n: Node<K, V> | null): number {
	return n === null ? 0 : n.height;
}

function updateHeight<K, V>(n: Node<K, V>): void {
	const lh = nodeHeight(n.left);
	const rh = nodeHeight(n.right);
	n.height = (lh > rh ? lh : rh) + 1;
}

function rotateRight<K, V>(y: Node<K, V>): Node<K, V> {
	const x = y.left!;
	y.left = x.right;
	x.right = y;
	updateHeight(y);
	updateHeight(x);
	return x;
}

function rotateLeft<K, V>(x: Node<K, V>): Node<K, V> {
	const y = x.right!;
	x.right = y.left;
	y.left = x;
	updateHeight(x);
	updateHeight(y);
	return y;
}

function rebalance<K, V>(n: Node<K, V>): Node<K, V> {
	const lh = nodeHeight(n.left);
	const rh = nodeHeight(n.right);
	const bf = lh - rh;
	if (bf > 1) {
		const left = n.left!;
		if (nodeHeight(left.left) < nodeHeight(left.right))
			n.left = rotateLeft(left);
		return rotateRight(n);
	}
	if (bf < -1) {
		const right = n.right!;
		if (nodeHeight(right.right) < nodeHeight(right.left))
			n.right = rotateRight(right);
		return rotateLeft(n);
	}
	n.height = (lh > rh ? lh : rh) + 1;
	return n;
}

function buildBalanced<K, V>(entries: [K, V][], start: number, end: number): Node<K, V> | null {
	if (start > end)
		return null;
	const mid = (start + end) >>> 1;
	const left = buildBalanced(entries, start, mid - 1);
	const right = buildBalanced(entries, mid + 1, end);
	const lh = nodeHeight(left);
	const rh = nodeHeight(right);
	return {
		key: entries[mid][0],
		value: entries[mid][1],
		height: (lh > rh ? lh : rh) + 1,
		left,
		right
	};
}

export default class TreeMap<K, V> extends Null implements NettleWeb.TreeMap<K, V> {
	#root: Node<K, V> | null = null;
	#size: number = 0;
	#cmpFn: Comparator<K>;

	get size(): number {
		return this.#size;
	}

	constructor(init?: NettleWeb.MapInit<K, V> | nul, cmpFn?: Comparator<K> | nul) {
		super();
		const cmp = (cmpFn ||= DEFAULT_CMP);
		this.#cmpFn = cmp;

		if (init != null) {
			const entries: [K, V][] = Array.from(symIterator in init ? init : init.entries()).sort(([a], [b]) => cmp(a, b));
			const len = entries.length;
			if (len > 0) {
				// Deduplicate adjacent equal keys, keeping the last entry
				let write = 0;
				for (let i = 1; i < len; i++) {
					if (cmp(entries[write][0], entries[i][0]) === 0)
						entries[write] = entries[i];
					else
						entries[++write] = entries[i];
				}
				const count = write + 1;
				this.#root = buildBalanced(entries, 0, count - 1);
				this.#size = count;
			}
		}
	}

	set(key: K, value: V): this {
		const root = this.#root;
		if (root === null) {
			this.#root = { key, value, height: 1, left: null, right: null };
			this.#size = 1;
			return this;
		}

		const cmpFn = this.#cmpFn;
		const path: Node<K, V>[] = [];
		let cur: Node<K, V> | null = root;

		while (cur !== null) {
			const cmp = cmpFn(key, cur.key);
			if (cmp === 0) {
				cur.value = value;
				return this;
			}
			path.push(cur);
			if (cmp < 0) {
				if (cur.left === null) {
					cur.left = { key, value, height: 1, left: null, right: null };
					break;
				}
				cur = cur.left;
			} else {
				if (cur.right === null) {
					cur.right = { key, value, height: 1, left: null, right: null };
					break;
				}
				cur = cur.right;
			}
		}

		this.#size++;
		this.#rebalancePath(path);

		return this;
	}

	#rebalancePath(path: Node<K, V>[]) {
		for (let i = path.length - 1; i >= 0; i--) {
			const node = path[i];
			const oldHeight = node.height;
			const updated = rebalance(node);
			if (i === 0) {
				this.#root = updated;
			} else {
				const parent = path[i - 1];
				if (parent.left === node)
					parent.left = updated;
				else
					parent.right = updated;
			}
			if (updated.height === oldHeight && updated === node)
				break;
		}
	}

	get(key: K): V | null {
		const cmpFn = this.#cmpFn;
		let cur = this.#root;

		while (cur !== null) {
			const cmp = cmpFn(key, cur.key);
			if (cmp === 0)
				return cur.value;
			cur = cmp < 0 ? cur.left : cur.right;
		}

		return null;
	}

	has(key: K): boolean {
		const cmpFn = this.#cmpFn;
		let cur = this.#root;

		while (cur !== null) {
			const cmp = cmpFn(key, cur.key);
			if (cmp === 0)
				return true;
			cur = cmp < 0 ? cur.left : cur.right;
		}

		return false;
	}

	delete(key: K): boolean {
		const cmpFn = this.#cmpFn;
		const path: Node<K, V>[] = [];
		let cur = this.#root;

		while (cur !== null) {
			const cmp = cmpFn(key, cur.key);
			if (cmp === 0)
				break;
			path.push(cur);
			cur = cmp < 0 ? cur.left : cur.right;
		}

		if (cur === null)
			return false;

		this.#size--;

		if (cur.left !== null && cur.right !== null) {
			// Replace with inorder successor (leftmost node in right subtree)
			path.push(cur);
			let succ = cur.right;
			while (succ.left !== null) {
				path.push(succ);
				succ = succ.left;
			}
			cur.key = succ.key;
			cur.value = succ.value;

			const succParent = path[path.length - 1];
			if (succParent.left === succ)
				succParent.left = succ.right;
			else
				succParent.right = succ.right;
		} else {
			const replacement = cur.left !== null ? cur.left : cur.right;
			if (path.length === 0) {
				this.#root = replacement;
			} else {
				const parent = path[path.length - 1];
				if (parent.left === cur)
					parent.left = replacement;
				else
					parent.right = replacement;
			}
		}

		this.#rebalancePath(path);
		return true;
	}

	clear(): this {
		this.#root = null;
		this.#size = 0;
		return this;
	}

	keys(): K[] {
		const stack: Node<K, V>[] = [];
		const keys: K[] = [];
		let cur = this.#root;

		while (cur !== null || stack.length > 0) {
			while (cur !== null) {
				stack.push(cur);
				cur = cur.left;
			}
			cur = stack.pop()!;
			keys.push(cur.key);
			cur = cur.right;
		}

		return keys;
	}

	values(): V[] {
		const stack: Node<K, V>[] = [];
		const values: V[] = [];
		let cur = this.#root;

		while (cur !== null || stack.length > 0) {
			while (cur !== null) {
				stack.push(cur);
				cur = cur.left;
			}
			cur = stack.pop()!;
			values.push(cur.value);
			cur = cur.right;
		}

		return values;
	}

	entries(): [K, V][] {
		const stack: Node<K, V>[] = [];
		const entries: [K, V][] = [];
		let cur = this.#root;

		while (cur !== null || stack.length > 0) {
			while (cur !== null) {
				stack.push(cur);
				cur = cur.left;
			}
			cur = stack.pop()!;
			entries.push([cur.key, cur.value]);
			cur = cur.right;
		}

		return entries;
	}

	*[symIterator](): IterableIterator<[K, V]> {
		const stack: Node<K, V>[] = [];
		let cur = this.#root;

		while (cur !== null || stack.length > 0) {
			while (cur !== null) {
				stack.push(cur);
				cur = cur.left;
			}
			cur = stack.pop()!;
			yield [cur.key, cur.value];
			cur = cur.right;
		}
	}
}
