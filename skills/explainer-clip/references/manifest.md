# Manifest

File paths are relative to the manifest.

| field | value |
|---|---|
| `id` | lowercase letters, digits and `_`; names the output |
| `name`, `install`, `url` | title and end cards |
| `theme` | `night` (default), `paper`, `terminal`, or a theme `.json` file |
| `voice` | a Kokoro voice (default `af_heart`) or `say:<Name>` |
| `target_seconds` | the length to stay under (default 45); `make.ts` warns when the film runs past it |
| `scenes` | in order, each with `type` and `beats` |

## Beats

A scene is one subject; a beat is one sentence about it.

| field | value |
|---|---|
| `say` | the narration for this beat, one or two short sentences |
| `words` | at most six words shown while it is said; may be left out |
| `show` | `bars`: the row labels that appear at this beat (rows never named appear at the last) |
| `focus` | `diagram`: `[x,y,w,h]` as fractions of the image; the camera moves there. Left out, the whole image |

A beat lasts as long as its narration, or as long as its words take to read plus a beat, whichever is longer.

## Scenes

| type | fields |
|---|---|
| `title` | `hero`, `kicker` |
| `statement` | `chips`: a few one-word items that drop in |
| `diagram` | `image`: a schema file or folder eel reads, PNG, JPEG or SVG |
| `snippet` | `label`, `file` (10 lines at most); eel draws the result beside the code |
| `bars` | `title`, `rows` (4 at most): `[{label, value, text, highlight, source}]` |
| `end` | `hero` |

`hero` is the 3D object beside the card: `stack` (default), `rings`, `nodes` or `eel` (a moray that slides out of a rock).

One input, one comparison or one claim is one scene, so five inputs are five `snippet` scenes. All bars in a scene share
a scale, so a scene holds one unit. Two `bars` scenes in a row with the same row labels morph from one to the next;
other scenes push in.

Any scene takes `sources: [source]` for the numbers in its words and narration.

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
