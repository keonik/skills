# Terminal recordings

Use [vhs](https://github.com/charmbracelet/vhs) (`brew install vhs` on macOS; a release binary or `go install github.com/charmbracelet/vhs@latest` on Linux). Run `vhs validate demo.tape` before
`vhs -q demo.tape`.

```
Output demo.mp4
Set Shell bash
Set Width 1400
Set Height 820
Set FontSize 16
Set TypingSpeed 35ms

Hide
Type 'source ./env.sh && cd "$PROJ" && export PS1="$ " && clear'
Enter
Show

Type "# Ask the local model to add a test"
Enter
Type "the-tool run 'add a test for stats.mean'"
Enter
Wait+Screen@240s /tok\/s/
Wait@180s /\$ $/
```

- Use `Wait` on a screen pattern for anything slow (a model, a build); use `Sleep` only for instant steps.
- Narrate with `# comment` lines typed at the prompt.
- Keep the environment and paths in a sourced `env.sh`, not in the tape.
- Start each take from a fresh clone at a fixed commit (`git reset --hard <sha>`), and wipe the tool's saved sessions.
  Old sessions show up in takes that look clean.
- Use a demo git identity (`Demo User`) and a demo path (`~/demo`) so no real names reach the screen.
- To prove where traffic goes, run the demo behind a logging proxy or a polling `lsof`, and end the video on that log.

Slow `Wait` stretches can be sped up and captioned like a browser take: note their start and end times and cut with
`scripts/cut.mjs` (SKILL.md step 6). Check the frames with the commands in [browser.md](browser.md#check-the-frames).
