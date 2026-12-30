# inlang plugins

Unmodified `dist/index.js` files from npm, loaded by
`project.inlang/settings.json`. They are kept here so that a build does not
download them: when the CDN did not answer, every page failed to render.

- `plugin-message-format-4.4.0.js`: `@inlang/plugin-message-format@4.4.0`
- `plugin-m-function-matcher-2.2.6.js`: `@inlang/plugin-m-function-matcher@2.2.6`

To update one, download the new version, put the version in the file name and
change the path in `settings.json`:

```sh
curl -f https://cdn.jsdelivr.net/npm/@inlang/plugin-message-format@4.4.0/dist/index.js \
  -o plugin-message-format-4.4.0.js
```
