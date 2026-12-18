---
"@doikayt/tooling-core": minor
"@doikayt/update-markdown-toc": minor
"@doikayt/update-markdown-uml": minor
"@doikayt/nx-graph-to-mermaid": minor
"@doikayt/autogen-markdown-doc": minor
---

Support Forgejo/Codeberg heading anchors. New `--link-style forgejo|github`
option (default `forgejo`; also settable under `markdownTools` in
`package.json`). TOC generation and fragment-link checking now share one slug
function, which removes the old disagreement for headings with inline
formatting. Headings that contain links work on Forgejo. In `forgejo` style a
fragment that would not resolve on GitHub is reported as a warning. Explicit
`<a id>` and `<a name>` anchors are valid fragment targets. New repeatable
`--ignore-link <domain|url>` skips external-link checks for private or retired
sites. Behaviour change: default anchors are now Forgejo-style; pass
`--link-style github` for the old output.
