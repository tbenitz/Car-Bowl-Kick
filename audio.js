// All sources run locally. Create the audio graph only from a user gesture.
export function makeAudio() {
  let ctx, master, ambience, effects, noise, exhaust, intake, wind, tires, skid, crowd;
  let enabled = false, muted = false, unavailable = false;
  let speed = 0, accel = false, braking = false, gear = 0, shiftTime = -1;
  let lastPin = -1, lastShift = -1;
  const clamp = x => Math.max(0, Math.min(1, x));
  const between = (a, b) => a + Math.random() * (b - a);
  const ramp = (param, value, seconds) => param.setTargetAtTime(value, ctx.currentTime, seconds);

  function gain(to, amount = 1) {
    const g = ctx.createGain();
    g.gain.value = amount;
    g.connect(to);
    return g;
  }
  function filter(to, type, hz, q = .8) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = hz;
    f.Q.value = q;
    f.connect(to);
    return f;
  }
  function loop(to) {
    const s = ctx.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    s.connect(to);
    s.start(0, between(0, noise.duration));
    return s;
  }
  function air(type, hz, q, level = 0) {
    const g = gain(ambience, level);
    const f = filter(g, type, hz, q);
    loop(f);
    return {gain: g.gain, frequency: f.frequency};
  }
  function motor(partials, cutoff) {
    const g = gain(ambience, 0);
    const f = filter(g, 'lowpass', cutoff);
    const osc = ctx.createOscillator();
    const real = new Float32Array(partials.length), imag = Float32Array.from(partials);
    osc.setPeriodicWave(ctx.createPeriodicWave(real, imag));
    osc.frequency.value = 17;
    osc.connect(f);
    osc.start();
    return {gain: g.gain, pitch: osc.frequency, cutoff: f.frequency};
  }

  function build() {
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -13;
    limiter.knee.value = 9;
    limiter.ratio.value = 5;
    limiter.attack.value = .004;
    limiter.release.value = .17;
    limiter.connect(ctx.destination);
    master = gain(limiter, muted ? 0 : .78);
    ambience = gain(master, 0);
    effects = gain(master, 1);

    // A short stadium reflection gives the impacts space without a long wash.
    const reflection = ctx.createDelay(.3);
    reflection.delayTime.value = .113;
    effects.connect(reflection);
    reflection.connect(filter(gain(master, .16), 'lowpass', 2600));

    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = between(-1, 1);

    // Crank harmonics. A strong firing order in the exhaust, brighter
    // overtones in the intake, and a small amount of idle flutter.
    exhaust = motor([0,.19,.7,.11,1,.2,.31,.08,.5,.08,.1,.12,.26,.12,.04,.06,.15], 380);
    intake = motor([0,.05,.07,.08,.81,.04,.17,.14,.76,.1,.12,.08,.45,.05,.11,.09,.32,.06,.08,.05,.17], 1000);
    const flutter = ctx.createOscillator();
    flutter.frequency.value = 5.3;
    const wobble = gain(exhaust.pitch, .31);
    flutter.connect(wobble);
    flutter.start();
    wind = air('lowpass', 1000, .6);
    tires = air('bandpass', 1600, .85);
    skid = air('bandpass', 1100, 25);
    crowd = air('bandpass', 530, 1.45, .095);
    air('bandpass', 1240, 1.3, .038);
    const surge = ctx.createOscillator();
    surge.frequency.value = .24;
    surge.connect(gain(crowd.gain, .023));
    surge.start();
    active(enabled);
  }

  function unlock() {
    if (unavailable) return;
    try {
      if (!ctx) {
        const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Context) { unavailable = true; return; }
        ctx = new Context({latencyHint: 'interactive'});
        build();
      }
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
    } catch {
      // Browsers may disable Web Audio entirely. The game remains playable.
      unavailable = true;
      ctx?.close?.().catch(() => {});
      ctx = null;
    }
  }
  function active(value) {
    enabled = !!value;
    if (!ctx) return;
    ramp(ambience.gain, enabled ? 1 : 0, enabled ? .065 : .037);
    if (enabled) drive(speed, accel, braking);
  }
  function mute(value) {
    muted = !!value;
    if (ctx) ramp(master.gain, muted ? 0 : .78, .016);
  }

  function drive(mps, gas, brake) {
    speed = Math.abs(mps) || 0;
    accel = !!gas;
    braking = !!brake;
    if (!ctx || !enabled || muted) return;
    const t = ctx.currentTime, v = clamp(speed / 32);
    // Separate up/down thresholds prevent gear chatter around a boundary.
    let next = gear;
    if (speed < 2) next = 0;
    else if (speed > [11.5, 20.5, 29.5, Infinity][gear]) next++;
    else if (speed < [0, 9.3, 17.9, 26.4][gear]) next--;
    if (next !== gear) {
      if (next > gear && t > lastShift + .18 && accel) {
        shiftTime = lastShift = t;
        tone(t, 102, 54, .13, .085);
      }
      gear = next;
    }
    const load = accel && !braking && t - shiftTime > .09 ? 1 : 0;
    const rpm = 17 + Math.min(73, speed * [5, 3.1, 2.25, 1.78][gear]) + 5 * load;
    ramp(exhaust.pitch, rpm, .061);
    ramp(intake.pitch, rpm * 1.004, .074);
    ramp(exhaust.cutoff, 315 + 650 * v + 240 * load, .086);
    ramp(intake.cutoff, 690 + 1200 * v + 390 * load, .075);
    ramp(exhaust.gain, .081 + .045 * v + .083 * load, .066);
    ramp(intake.gain, .014 + load * (.068 + .065 * v), .042);
    ramp(wind.gain, .105 * v, .14);
    ramp(tires.gain, (.043 + (braking ? .24 : .015)) * v, .069);
    ramp(tires.frequency, 780 + v * 1260, .12);
    ramp(skid.gain, braking ? .49 * v : 0, .04);
    ramp(skid.frequency, 820 + 620 * v, .09);
  }

  function envelope(t, length, level, attack) {
    const g = gain(effects, 0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    g.gain.exponentialRampToValueAtTime(.00001, t + length);
    g.gain.setValueAtTime(0, t + length + .002);
    return g;
  }
  function tone(t, start, end, length, level, type = 'sine', attack = .003) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(start, t);
    o.frequency.exponentialRampToValueAtTime(end, t + length * .73);
    o.connect(envelope(t, length, level, attack));
    o.start(t);
    o.stop(t + length + .005);
  }
  function burst(t, hz, q, length, level, attack = .003) {
    const b = ctx.createBufferSource();
    b.buffer = noise;
    b.loop = true;
    b.connect(filter(envelope(t, length, level, attack), 'bandpass', hz, q));
    b.start(t, between(0, noise.duration));
    b.stop(t + length + .005);
  }
  function cheer(t, scale) {
    for (let i = 0; i < 3; i++) {
      const a = t + i * .16;
      burst(a, 570 + 260 * i, 1.5, 3.7, .52 * scale, .21);
      burst(a, 1740 + 400 * i, .92, 3.3, .155 * scale, .26);
    }
    tone(t + .39, 1520, 1860, 1.18, .026 * scale, 'sine', .16);
    tone(t + .54, 1680, 1490, .97, .021 * scale, 'sine', .12);
  }
  function play(name, strength = 1) {
    if (!ctx || muted || !(strength > 0)) return;
    const t = ctx.currentTime, k = clamp(strength);
    switch (name) {
      case 'click':
        tone(t, 910, 535, .105, .105 * k, 'triangle');
        burst(t, 3000, 1, .055, .27 * k);
        break;
      case 'lock':
        for (const [i, hz] of [440, 660].entries()) {
          tone(t + i * .074, hz, hz, .21, .18 * k, 'triangle');
          burst(t + i * .074, 1300, .9, .079, .33 * k);
        }
        break;
      case 'pin': {
        if (t - lastPin < .019) return;
        lastPin = t;
        const f = between(380, 650);
        burst(t, 2080, .9, .19, .92 * k);
        tone(t, 186, 77, .24, .29 * k);
        tone(t, f, f * .8, .19, .27 * k, 'triangle');
        tone(t, f * 2.67, f * 2.52, .135, .12 * k);
        burst(t + between(.017, .045), 920, .93, .17, .45 * k);
        break;
      }
      case 'kick':
      case 'clang':
      case 'land': {
        const ring = name === 'clang';
        const hit = name === 'kick';
        const f = (ring ? 342 : 131) * between(.96, 1.04);
        tone(t, hit ? 185 : 124, 42, .53, (hit ? .73 : .49) * k);
        burst(t, ring ? 3460 : 1350, .78, .25, 1.2 * k);
        for (const ratio of [1, 1.61, 2.82, 4.85, 7.3]) {
          const hz = f * ratio;
          tone(t, hz, hz * .97, (ring ? 2.6 : 1.24) / Math.sqrt(ratio), .27 * k / Math.sqrt(ratio));
        }
        if (hit) burst(t + .035, 655, .55, .92, .59 * k, .085);
        break;
      }
      case 'goal':
      case 'strike':
      case 'score': {
        const win = name !== 'score';
        const notes = win ? [392, 493.88, 587.33, 783.99] : [523.25, 659.26];
        for (const [i, hz] of notes.entries()) {
          const start = t + i * .094;
          tone(start, hz, hz, .69, .185 * k, 'triangle', .012);
          tone(start, hz * 2, hz * 2, .48, .049 * k);
        }
        if (win) cheer(t, k);
        break;
      }
      case 'miss':
        tone(t, 293, 251, .42, .16 * k, 'triangle');
        tone(t + .13, 224, 160, .63, .17 * k, 'triangle');
        break;
    }
  }

  return {unlock, mute, active, drive, play};
}
