// The narration: one take (ElevenLabs voice "Jon", model eleven_v4), cut at its pauses. Each piece has the second of the
// film where it starts, its length and its word timings (from the start of the piece), as the generation gave them.
export type Take = { voice: string; at: number; seconds: number; words: [string, number, number][] };
export const TAKES: Take[] = [
  {"voice": "n1.wav", "at": 0.25, "seconds": 3.05, "words": [["Your", 0, 0.24], ["agents", 0.32, 0.64], ["keep", 0.72, 0.88], ["asking", 0.96, 1.36], ["you", 1.44, 1.52], ["things", 1.64, 1.76], ["you", 1.88, 2.0], ["already", 2.2, 2.4], ["answered.", 2.48, 3.05]]},
  {"voice": "n2.wav", "at": 3.75, "seconds": 1.7, "words": [["Agency", 0.09, 0.57], ["answers", 0.65, 1.05], ["first.", 1.13, 1.7]]},
  {"voice": "n3.wav", "at": 5.55, "seconds": 3.88, "words": [["Each", 0.06, 0.3], ["question", 0.38, 0.78], ["climbs", 0.82, 1.1], ["a", 1.127, 1.153], ["ladder:", 1.18, 1.9], ["your", 1.98, 2.06], ["rules,", 2.14, 2.78], ["the", 2.833, 2.887], ["team", 2.94, 3.1], ["that", 3.18, 3.26], ["knows.", 3.42, 3.88]]},
  {"voice": "n4.wav", "at": 12.75, "seconds": 1.73, "words": [["Only", 0.06, 0.3], ["what's", 0.38, 0.54], ["left", 0.7, 0.94], ["reaches", 1.02, 1.34], ["you.", 1.42, 1.73]]},
  {"voice": "n5.wav", "at": 14.95, "seconds": 1.02, "words": [["One", 0.16, 0.32], ["click.", 0.4, 1.02]]},
  {"voice": "n6.wav", "at": 19.45, "seconds": 5.41, "words": [["Five", 0.24, 0.4], ["right", 0.48, 0.64], ["in", 0.72, 0.76], ["a", 0.8, 0.84], ["row,", 0.88, 1.36], ["two", 1.44, 1.52], ["of", 1.6, 1.68], ["them", 1.76, 1.84], ["asked", 1.92, 2.08], ["blind,", 2.16, 2.72], ["and", 2.76, 2.8], ["the", 2.88, 2.96], ["agent", 3.04, 3.28], ["decides", 3.36, 3.76], ["that", 3.84, 4.0], ["kind", 4.08, 4.24], ["of", 4.28, 4.32], ["question", 4.4, 4.72], ["alone.", 4.88, 5.41]]},
  {"voice": "n7.wav", "at": 28.6, "seconds": 2.75, "words": [["Money,", 0.1, 0.58], ["legal", 0.66, 0.98], ["and", 1.02, 1.06], ["releases", 1.14, 1.7], ["never", 1.86, 2.1], ["unlock.", 2.18, 2.75]]},
  {"voice": "n8.wav", "at": 32.6, "seconds": 2.1, "words": [["A", 0.07, 0.11], ["release", 0.19, 0.67], ["waits", 0.75, 0.99], ["for", 1.07, 1.15], ["your", 1.23, 1.47], ["yes.", 1.55, 2.1]]},
  {"voice": "n9.wav", "at": 39.95, "seconds": 2.51, "words": [["Agency.", 0.11, 0.83], ["A", 0.99, 1.07], ["mod", 1.15, 1.47], ["for", 1.55, 1.63], ["Claude", 1.71, 1.95], ["Code.", 2.03, 2.51]]}
];
