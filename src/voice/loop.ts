/**
 * A recording that repeats without an audible seam.
 *
 * MP3 decoders add a little silence at both ends, each browser a different amount, so a file can never be
 * looped as it is. The silence is cut off, then the end of the recording is blended into its beginning. The
 * result repeats exactly on the sample.
 */
export function seamless(channels: readonly Float32Array[], rate: number, fade = 1.5): Float32Array[] {
  const length = channels[0]?.length ?? 0;
  if (!length) return channels.map(() => new Float32Array(0));
  const [from, to] = heardPart(channels, rate);
  const whole = to - from;
  const blend = Math.min(Math.round(fade * rate), Math.floor(whole / 3));
  const size = whole - blend;
  return channels.map((samples) => {
    const out = new Float32Array(size);
    out.set(samples.subarray(from, from + size));
    for (let i = 0; i < blend; i++) {
      // Two different moments of the same noise add up like strangers: equal power keeps the loudness level.
      const turn = ((i + 0.5) / blend) * (Math.PI / 2);
      out[i] = samples[from + i]! * Math.sin(turn) + samples[from + size + i]! * Math.cos(turn);
    }
    return out;
  });
}

/** Where the recording really begins and ends, looking no further than a tenth of a second from each edge. */
function heardPart(channels: readonly Float32Array[], rate: number): [number, number] {
  const length = channels[0]!.length;
  const reach = Math.min(Math.round(0.1 * rate), Math.floor(length / 4));
  const loud = (i: number) => channels.some((samples) => Math.abs(samples[i]!) > 2e-4);
  let from = 0;
  while (from < reach && !loud(from)) from++;
  let to = length;
  while (length - to < reach && !loud(to - 1)) to--;
  return [from, to];
}
