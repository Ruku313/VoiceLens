const fs = require('fs');
const path = require('path');

const sampleRate = 16000;
const duration = 15; // seconds
const numSamples = sampleRate * duration;
const buffer = new Float32Array(numSamples);

// Generate synthetic formant voice hum
for (let i = 0; i < numSamples; i++) {
  const t = i / sampleRate;
  
  // Speech envelope: simulate speech cadence with natural words & pauses
  const wordCycle = t % 2.5;
  let envelope = 0;
  if (wordCycle < 0.8) {
    envelope = Math.sin((wordCycle / 0.8) * Math.PI); // word 1
  } else if (wordCycle > 1.0 && wordCycle < 2.2) {
    envelope = Math.sin(((wordCycle - 1.0) / 1.2) * Math.PI); // word 2
  }
  
  // Pitch (fundamental frequency F0) at 120Hz modulated by 6Hz vibrato for humanlike drift
  const f0 = 120 + 4 * Math.sin(2 * Math.PI * 6 * t);
  
  // Source signal: fundamental voice buzz (sawtooth approximation with 3 harmonics)
  let buzz = Math.sin(2 * Math.PI * f0 * t);
  buzz += 0.5 * Math.sin(2 * Math.PI * 2 * f0 * t);
  buzz += 0.25 * Math.sin(2 * Math.PI * 3 * f0 * t);
  
  // Vocal tract filter simulation: Formant frequencies representing a vowel sound (e.g. "ah" -> F1=730Hz, F2=1090Hz, F3=2440Hz)
  const formant1 = Math.sin(2 * Math.PI * 730 * t) * 0.45;
  const formant2 = Math.sin(2 * Math.PI * 1090 * t) * 0.35;
  const formant3 = Math.sin(2 * Math.PI * 2440 * t) * 0.20;
  
  // Apply resonant filter components
  const signal = buzz * (1.0 + formant1 + formant2 + formant3);
  
  // Scale signal and apply speaking envelope
  buffer[i] = signal * envelope * 0.35;
}

// WAV Encoder
const numChannels = 1;
const bitsPerSample = 16;
const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
const blockAlign = numChannels * (bitsPerSample / 8);
const dataSize = buffer.length * (bitsPerSample / 8);
const fileLength = 36 + dataSize;

const arrayBuffer = new ArrayBuffer(44 + dataSize);
const view = new DataView(arrayBuffer);

function writeString(view, offset, string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

writeString(view, 0, 'RIFF');
view.setUint32(4, fileLength, true);
writeString(view, 8, 'WAVE');
writeString(view, 12, 'fmt ');
view.setUint32(16, 16, true);
view.setUint16(20, 1, true);
view.setUint16(22, numChannels, true);
view.setUint32(24, sampleRate, true);
view.setUint32(28, byteRate, true);
view.setUint16(32, blockAlign, true);
view.setUint16(34, bitsPerSample, true);
writeString(view, 36, 'data');
view.setUint32(40, dataSize, true);

let offset = 44;
for (let i = 0; i < buffer.length; i++, offset += 2) {
  const s = Math.max(-1, Math.min(1, buffer[i]));
  view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
}

// Ensure public/audio directory exists
const dir = path.join(__dirname, '..', 'public', 'audio');
if (!fs.existsSync(dir)){
  fs.mkdirSync(dir, { recursive: true });
}

fs.writeFileSync(path.join(dir, 'synthetic.wav'), Buffer.from(arrayBuffer));
console.log("Synthetic WAV file generated at: public/audio/synthetic.wav");
