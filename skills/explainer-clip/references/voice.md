# A recorded voice

The user records it. The film still makes sense without it.

1. **Script.** Write the whole script before anything is recorded, each sentence leading to the next, every number in it
   from the claims file. Keep it short, in the words they would say. Give it to the user and ask for **one take** of the
   whole film, so it sounds like one recording; a single line can be recorded again.
2. **Transcribe** locally with word times, with any Whisper build that gives them. Compare the words with the script and
   the claims; a wrong or unsupported number goes back to the user before anything is fitted to it.
3. **Fit the film to the voice.** Scene lengths and cues come from the word times, and captions from the words actually
   said. The audio keeps its speed.
4. **Clean lightly.** Start the first word at once, and cut hesitations, inside a sentence too. Shorten long gaps and
   fill them with the recording's own room tone, cut from a quiet stretch of the take, never digital silence. Light noise
   reduction only; the person sounds as they did: no pitch, speed, timbre or voice conversion.
5. **Mix.** The effects sit well under the voice. Master to -14 LUFS and run `check.ts film --voice`.

A recording stays out of git unless the user asks for it to be committed.
