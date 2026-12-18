---
"@doikayt/tooling-core": patch
"@doikayt/update-markdown-toc": patch
"@doikayt/update-markdown-uml": patch
"@doikayt/nx-graph-to-mermaid": patch
"@doikayt/autogen-markdown-doc": patch
---

fix: a footnote definition whose body is a link (`[^1]: [text](url)`) was read
as a link reference definition, so the whole body was checked as a relative
file path and reported as a false "file not found". Footnote bodies are now
scanned as ordinary inline Markdown, so links inside them are still validated.
