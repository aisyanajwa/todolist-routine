# Sounds

Looping background sounds used by Focus and the routine player.

| File | Source (Pixabay) |
|---|---|
| rain.mp3 | boons_freak, rain sound 188158 |
| waves.mp3 | dragon-studio, soothing ocean waves 372489 |
| river.mp3 | dragon-studio, soothing river flow 372456 |
| forest.mp3 | freesound_community, forest with small river, birds 6735 |
| night.mp3 | freesound_community, night ambience 17064 |
| cave.mp3 | tanweraman, water in cave HQ 343057 |
| chime.mp3 | freesound_community, wind chime small 64660 |

Each file was trimmed, crossfaded at the loop point so it repeats with no gap, and levelled to about -26 LUFS (true peak under -2 dB).
The waves got gentle compression so quiet and loud swells are closer together.

To add a sound: put the file here, add it to `SOUND_FILES` and `SNDL` in `js/app.js`, and level it to about -26 LUFS
(for example with `ffmpeg -i in.mp3 -af loudnorm=I=-26:TP=-2 out.mp3`).
