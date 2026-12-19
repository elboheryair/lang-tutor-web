const TARGET_SAMPLE_RATE = 16_000;

export type MonoAudioSamples = {
  samples: Float32Array;
  sampleRate: number;
};

export async function decodeRecordingBlob(
  blob: Blob,
): Promise<MonoAudioSamples> {
  const audioContext = new AudioContext();
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const decoded = await audioContext.decodeAudioData(arrayBuffer.slice(0));
    const mono = mixToMono(decoded);

    if (decoded.sampleRate === TARGET_SAMPLE_RATE) {
      return { samples: mono, sampleRate: TARGET_SAMPLE_RATE };
    }

    const durationSeconds = decoded.duration;
    const offline = new OfflineAudioContext(
      1,
      Math.max(1, Math.ceil(durationSeconds * TARGET_SAMPLE_RATE)),
      TARGET_SAMPLE_RATE,
    );
    const buffer = offline.createBuffer(
      1,
      mono.length,
      decoded.sampleRate,
    );
    buffer.copyToChannel(new Float32Array(mono), 0);
    const source = offline.createBufferSource();
    source.buffer = buffer;
    source.connect(offline.destination);
    source.start(0);
    const rendered = await offline.startRendering();
    return {
      samples: rendered.getChannelData(0).slice(),
      sampleRate: TARGET_SAMPLE_RATE,
    };
  } finally {
    await audioContext.close();
  }
}

function mixToMono(buffer: AudioBuffer): Float32Array {
  const { length, numberOfChannels } = buffer;
  if (numberOfChannels <= 1) {
    return buffer.getChannelData(0).slice();
  }

  const mono = new Float32Array(length);
  for (let channel = 0; channel < numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      mono[i] += data[i] / numberOfChannels;
    }
  }
  return mono;
}