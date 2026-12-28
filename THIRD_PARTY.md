# Third-party notices

## frequency-tone-generator

The Frequency tuner in SÚE adapts the Web Audio oscillator pattern
(`AudioContext` → `OscillatorNode` → destination, start/stop on a user
gesture) from [frequency-tone-generator](https://github.com/MichalAFerber/frequency-tone-generator)
by Michal Ferber. The original project is MIT-licensed. SÚE reimplements
that pattern in TypeScript with fade, volume, waveforms, an optional
binaural pair, and a SÚE-native UI. It does **not** include the original
project’s anecdotal medical / condition frequency chart.

MIT License

Copyright (c) 2025 Michal Ferber

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Mobile studio

- DM Sans and Fraunces are distributed via Fontsource under the SIL Open Font License. The build copies both licenses to the app's runtime folder.
- The bundled wllama WebAssembly module is provided by @wllama/wllama under the MIT license. The build includes its license. No model weights ship with Sué.
- Icons come from lucide-react. Its license is included with the runtime files.
- The three original Vibes sketches and the mountain cover were generated for this prototype with AI. They contain no recordings attributed to a community or traditional performers.
