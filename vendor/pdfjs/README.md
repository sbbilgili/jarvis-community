Mozilla PDF.js · pdfjs-dist 5.6.205 · Apache-2.0
https://github.com/mozilla/pdf.js
https://www.npmjs.com/package/pdfjs-dist/v/5.6.205

Unmodified legacy/build/pdf.min.mjs and legacy/build/pdf.worker.min.mjs from the locally installed distribution. LICENSE and source headers retained. SHA256.txt pins their bytes. Only the separate offline PDF reader embeds these files. No installer, remote loader, viewer, scripting sandbox, extra fonts, CMaps or WASM are included.

For file:// compatibility the HTML builder adapts the embedded worker to a classic Worker. It replaces import.meta.url with self.location.href and drops the final named export. The vendor files themselves are unchanged.
