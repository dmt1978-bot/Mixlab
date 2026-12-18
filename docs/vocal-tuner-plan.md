# Pirahna Vocal Tuner — Product and Engineering Plan

## Product goal

Build an original, easy-to-use vocal tuning tool that combines the strongest workflow ideas found in modern automatic tuners and detailed note editors. This is a feature reference, not a copy of any third-party product's source code, interface, branding, or protected implementation.

The first target is a reliable offline studio workflow for Windows and Cubase 13 Pro. Real-time low-latency tracking and a VST3 plugin follow after the offline engine is dependable.

## Core workflow

1. Analyze an isolated monophonic vocal.
2. Detect vocal range, pitch contour, note boundaries, vibrato, and likely key/scale.
3. Let the user confirm the song key and scale, with per-note enable/disable controls.
4. Apply adjustable correction non-destructively.
5. Audition original and processed audio, compare, undo, and render a new take.

## Modes

- **Natural:** transparent correction with expressive slides and vibrato retained.
- **Polished:** tighter tuning with adjustable note stabilization and humanization.
- **Hard Tune:** fast, deliberate note snapping as a creative effect.
- **Note Edit:** visual note-level pitch and timing edits with per-note bypass.

## Essential controls

- Key, scale, custom scale notes, and reference tuning.
- Vocal range (low / medium / high / automatic).
- Correction amount.
- Retune speed.
- Humanize / sustained-note protection.
- Flex / expression preservation.
- Vibrato preservation and optional vibrato adjustment.
- Note transition smoothing / stabilization.
- Formant preservation and optional formant shift.
- Dry/wet mix, output gain, bypass, undo, and A/B comparison.

## Visual editor

Show a piano-roll-like note view with detected note segments and a pitch trace. Allow users to move note centers, adjust note boundaries, split/merge segments, bypass individual notes, and edit pitch transitions. Provide a clear original-versus-corrected pitch display.

## Timing repair

Timing edits must preserve pitch and duration where appropriate. Provide adjustable note start/end alignment, transition handling, and a human-feel control. Do not implement timing correction by changing playback rate. For multitrack alignment, use the shared Song Sync tempo/grid and preserve the original track.

## Audio-engine requirements

- Use a phase-coherent pitch/time processing approach suitable for monophonic singing; evaluate PSOLA/epoch-based and high-quality phase-vocoder approaches rather than relying on naive overlapping resampling.
- Preserve formants, vibrato, consonants, breaths, slides, and note transitions.
- Avoid clicks, phasing, metallic artifacts, pumping, and abrupt note jumps.
- Keep processing non-destructive and retain the original source.
- Support mono and stereo safely; avoid channel-dependent pitch differences.
- Separate real-time low-latency processing from higher-quality offline rendering.

## Test and release gates

Do not label a feature complete until automated DSP tests and listening tests pass.

Automated tests should cover:
- Pitch detection accuracy across the intended vocal range.
- Correct pitch-shift direction and magnitude.
- Near-in-tune pass-through.
- Zero-strength identity.
- Duration preservation and stable output level.
- Vibrato and glide preservation.
- Formant stability.
- Stereo channel coherence.
- Silence, unvoiced consonants, breaths, and transient handling.
- Note transitions and timing edits without clicks.

Listening tests must use real dry vocal recordings, including imperfect performances, and compare original and processed versions at matched loudness. A sine-wave unit test is necessary but not sufficient to establish vocal quality.

## Development order

1. Fix and validate the offline pitch-correction engine.
2. Build reliable note segmentation and pitch-curve visualization.
3. Add natural, polished, and hard-tune behaviors.
4. Add manual note editing and non-destructive timing repair.
5. Integrate with Song Sync key/scale and tempo/grid.
6. Package a stable Windows standalone build for user testing.
7. Develop the VST3/Cubase workflow and real-time low-latency mode.
8. Consider AI-assisted performance reconstruction only after the conventional tuning workflow is proven.

## Current status

The existing prototype contains an experimental pitch detector and correction control, but its correction algorithm has not passed the isolated-tone accuracy test. It is not production-ready. The next implementation task is to replace or substantially redesign the pitch-shifting method and retain meaningful tests; do not weaken tests to obtain a passing build.
