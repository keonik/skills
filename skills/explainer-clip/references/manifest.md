# Manifest

File paths are relative to the manifest.

| field | value |
|---|---|
| `id` | lowercase letters, digits and `_`; names the output |
| `name`, `tagline`, `install`, `url` | title and end cards |
| `theme` | `night` (default), `paper`, `terminal`, or a theme `.json` file |
| `backdrop` | optional image or schema, drawn faintly behind the title and end cards |
| `scenes` | in order, each with `type` and `seconds` |

## Scenes

| type | fields |
|---|---|
| `title` | `kicker`, `chips` |
| `diagram` | `image` (a schema file or folder eel reads, PNG, JPEG or SVG), `kicker`, `command`, `stat`, `focus` `[x,y,w,h]` as fractions of the image |
| `snippet` | `title`, `items: [{label, file}]`; eel draws the result from `file` |
| `bars` | `title`, `subtitle`, `groups: [{label?, rows: [{label, value, text, highlight, source}]}]`, `footnote`, `label_width` |
| `end` | `also` |

Every bar in one scene shares one scale, so a scene holds one unit: throughput, latency and memory are three scenes.

Any scene takes `sources: [source]` for numbers in its words.

## Source

```json
{ "file": "../../bench/results.md", "line": "| tinyq | 41.4 | 9.4 MB |", "values": ["41.4"] }
```

`file` is in a git repo, `line` is a line of it at `HEAD` (runs of spaces don't matter), and `values` are numbers written
as they are on that line. A bar's `value` is one of them; `text` is what the viewer reads, such as `41.4 us`.

## Schema input

Schema files and folders are drawn by [eel](https://github.com/keonik/eel): `eel` on `PATH`, else `bunx @keonik/eel`;
`EEL` names another binary.

## Examples

Both quote public repos, so they build from inside a checkout of one. Copy the file to `<checkout>/media/clip/`:

- `bench-please.json`: [keonik/bench-please](https://github.com/keonik/bench-please) at `3bab1cc`.
- `eel.json` with `eel-inputs/`: [keonik/eel](https://github.com/keonik/eel), with
  [documenso/documenso](https://github.com/documenso/documenso) at `1af8027` cloned beside the eel checkout.
