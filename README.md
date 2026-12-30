# NettleWeb Core
The core JavaScript support framework used by NettleWeb projects, offering more coders and utils beyond the JavaScript standard library. Implemented in pure JavaScript without dependencies or platform specific APIs, designed to be fast and lightweight.

This library also offers intrinsics for built-in objects, declared in `types/intrinsics.d.ts`, by caching and freezing certain critical objects and functions. They are provided to reduce bundle size and prevent user code from suffering stability issues after the global scope being overriden by poorly written scripts.

## Install
```
npm install @nettleweb/core@latest
```

## Modules
 - String coders: `ASCII`/`ISO-8859-1`, `UTF-8`, `UTF-16`, `UTF-32`
 - Binary coders: `Hex`, `Base32`, `Base58`, `Base64`
 - Object serializers: `NTON` (binary JSON)
 - Hash algorithms: `sha1`, `sha256`, `hmac-sha1`, `hmac-sha256`, `md5`
 - Encryption algorithms: `AES`, `AES-CTR` (variable key size)
 - Random number generators: `xorshift128+`, `AES-CTR` (seedable)
 - Other utils: `AsyncLock`, `EventEmitter`, `TreeMap`

## Examples
```js
import NettleWeb from "@nettleweb/core";

// extract modules for easier access later
const { UTF_8, Base32 } = NettleWeb;

// encode a string into a Uint8Array using utf-8 encoding
const buf = UTF_8.encode("google");

// encode the Uint8Array into a base32 string
const str = Base32.encode(buf);
```
Note: For more detailed usage information, please refer to the type declarations in `types/types.d.ts`. This library does not perform strict type checking for providing better performance, so it is important to pass the correct values to each API in order to avoid unexpected results.

## License
This repository is licensed under the [MITNC-1.1 License](https://git.unbioctium.com/mirror/mitnc). You are free to modify or redistribute this project under the terms stated in `LICENSE.md`.
