#!/usr/bin/env python3
"""
Parxi - Ses Üretim Aracı (make_sounds.py)
Faz 6 ASMR seslerini docs/antigravity/ref/sesler.html tarifine göre sentezler.
Çıktı: assets/sounds/sky/<olay>.wav, 44.1 kHz, mono, 16-bit PCM.
"""

import os
import wave
import struct
import numpy as np

SAMPLE_RATE = 44100
PEAK_TARGET = 10 ** (-3.0 / 20.0)  # -3 dBFS ≈ 0.7079


def envelope(n_samples, attack_samples=int(SAMPLE_RATE * 0.010)):
    """10 ms attack, üstel sönüm (exponential ramp)."""
    env = np.zeros(n_samples, dtype=np.float64)
    if n_samples <= attack_samples:
        return np.linspace(1e-4, 1.0, n_samples)
    env[:attack_samples] = np.logspace(np.log10(1e-4), 0.0, attack_samples)
    decay_samples = n_samples - attack_samples
    env[attack_samples:] = np.logspace(0.0, np.log10(1e-4), decay_samples)
    return env


def make_tone(f1, duration, wave_type='sine', gain=0.25, f2=None):
    n = int(SAMPLE_RATE * duration)
    if n <= 0:
        return np.zeros(0)

    t = np.linspace(0, duration, n, endpoint=False)
    if f2 is not None and f2 != f1:
        # Üstel frekans rampası
        freqs = np.logspace(np.log10(f1), np.log10(f2), n)
        phase = 2 * np.pi * np.cumsum(freqs) / SAMPLE_RATE
    else:
        phase = 2 * np.pi * f1 * t

    if wave_type == 'sine':
        sig = np.sin(phase)
    elif wave_type == 'triangle':
        # -1 ile 1 arasında üçgen dalga
        sig = 2.0 * np.abs(2.0 * (phase / (2 * np.pi) - np.floor(phase / (2 * np.pi) + 0.5))) - 1.0
    elif wave_type == 'square':
        sig = np.sign(np.sin(phase))
    else:
        sig = np.sin(phase)

    env = envelope(n)
    return sig * env * gain


def bandpass_filter(data, center_f, q=2.0):
    """2-kutuplu biquad bandpass filtre (0 dB tepe kazancı)."""
    w0 = 2 * np.pi * center_f / SAMPLE_RATE
    alpha = np.sin(w0) / (2.0 * q)
    b0 = alpha
    b1 = 0.0
    b2 = -alpha
    a0 = 1.0 + alpha
    a1 = -2.0 * np.cos(w0)
    a2 = 1.0 - alpha

    b0 /= a0
    b1 /= a0
    b2 /= a0
    a1 /= a0
    a2 /= a0

    y = np.zeros_like(data)
    x1, x2, y1, y2 = 0.0, 0.0, 0.0, 0.0
    for i in range(len(data)):
        x0 = data[i]
        y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        y[i] = y0
        x2, x1 = x1, x0
        y2, y1 = y1, y0
    return y


def make_noise(duration, gain=0.2, center_f=1200):
    n = int(SAMPLE_RATE * duration)
    if n <= 0:
        return np.zeros(0)
    # Doğrusal sönümleyen rastgele gürültü (WebAudio ref ile aynı)
    decay = np.linspace(1.0, 0.0, n)
    raw = (np.random.uniform(-1.0, 1.0, n)) * decay
    filtered = bandpass_filter(raw, center_f)
    return filtered * gain


def save_wav(filename, samples, target_dbfs=-3.0):
    peak = np.max(np.abs(samples))
    if peak > 1e-6:
        target_amp = 10 ** (target_dbfs / 20.0)
        samples = samples * (target_amp / peak)
    int16_samples = np.clip(samples * 32767.0, -32768, 32767).astype(np.int16)

    os.makedirs(os.path.dirname(filename), exist_ok=True)
    with wave.open(filename, 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(int16_samples.tobytes())
    print(f"  ✓ {os.path.basename(filename)} ({len(int16_samples)/SAMPLE_RATE:.3f} s, {len(int16_samples)*2} bayt, {target_dbfs} dBFS)")


def mix(events, total_duration):
    """(start_time, signal_array) listesini miksler."""
    n = int(SAMPLE_RATE * total_duration)
    out = np.zeros(n, dtype=np.float64)
    for start_t, sig in events:
        idx = int(SAMPLE_RATE * start_t)
        end_idx = idx + len(sig)
        if end_idx > n:
            sig = sig[:n - idx]
            end_idx = n
        out[idx:end_idx] += sig
    return out


def main():
    np.random.seed(42)
    base_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds', 'sky')
    print(f"Parxi sesleri üretiliyor: {base_dir}")

    # 1. tap.wav
    t_tap = make_tone(1100, 0.05, 'sine', 0.2)
    n_tap = make_noise(0.03, 0.08, 3000)
    tap_sig = mix([(0, t_tap), (0, n_tap)], 0.055)
    save_wav(os.path.join(base_dir, 'tap.wav'), tap_sig)

    # 2. slide.wav (gazlama + yumuşak lastik kayması)
    t_rev1 = make_tone(95, 0.14, 'triangle', 0.22, f2=210)
    t_rev2 = make_tone(185, 0.28, 'triangle', 0.20, f2=320)
    t_harm = make_tone(280, 0.24, 'sine', 0.10, f2=460)
    n_slide = make_noise(0.32, 0.09, 900)
    slide_sig = mix([(0, t_rev1), (0.08, t_rev2), (0.08, t_harm), (0.04, n_slide)], 0.38)
    save_wav(os.path.join(base_dir, 'slide.wav'), slide_sig)

    # 3. board_0..5.wav
    scale = [523, 587, 659, 784, 880, 1047]
    for k, f in enumerate(scale):
        t1 = make_tone(f, 0.22, 'sine', 0.22)
        t2 = make_tone(f * 2, 0.12, 'sine', 0.05)
        board_sig = mix([(0, t1), (0, t2)], 0.23)
        save_wav(os.path.join(base_dir, f'board_{k}.wav'), board_sig)

    # 4. full.wav
    t1_full = make_tone(1319, 0.30, 'sine', 0.20)
    t2_full = make_tone(1760, 0.40, 'sine', 0.18)
    n_full = make_noise(0.08, 0.12, 500)
    full_sig = mix([(0, t1_full), (0.09, t2_full), (0.02, n_full)], 0.52)
    save_wav(os.path.join(base_dir, 'full.wav'), full_sig)

    # 5. combo.wav
    combo_events = []
    for i, f in enumerate([523, 659, 784, 1047]):
        t = make_tone(f, 0.25, 'triangle', 0.16)
        combo_events.append((i * 0.07, t))
    combo_sig = mix(combo_events, 0.50)
    save_wav(os.path.join(base_dir, 'combo.wav'), combo_sig)

    # 6. stuck.wav
    t_stuck = make_tone(180, 0.35, 'sine', 0.25, f2=120)
    save_wav(os.path.join(base_dir, 'stuck.wav'), t_stuck)

    # 7. win.wav
    win_events = []
    for i, f in enumerate([784, 988, 1175, 1568]):
        t = make_tone(f, 0.45, 'triangle', 0.16)
        win_events.append((i * 0.12, t))
    n_win = make_noise(0.90, 0.09, 2500)
    win_events.append((0.50, n_win))
    win_sig = mix(win_events, 1.45)
    save_wav(os.path.join(base_dir, 'win.wav'), win_sig)

    # 8. coin.wav
    coin_events = []
    for i in range(5):
        t = make_tone(2000 + i * 180, 0.08, 'square', 0.04)
        coin_events.append((i * 0.06, t))
    coin_sig = mix(coin_events, 0.36)
    save_wav(os.path.join(base_dir, 'coin.wav'), coin_sig)

    # -------------------------------------------------------------
    # Tema Ortam Sesleri (Ambience) - 4 s döngülenebilir, -24 dBFS
    # -------------------------------------------------------------
    sounds_root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds')
    DUR = 4.0
    N = int(SAMPLE_RATE * DUR)
    t_axis = np.linspace(0, DUR, N, endpoint=False)

    def loop_env(samples):
        """Döngünün başında ve sonunda 50 ms yumuşak geçiş."""
        fade = int(SAMPLE_RATE * 0.05)
        w = np.ones(len(samples))
        w[:fade] = np.linspace(0, 1, fade)
        w[-fade:] = np.linspace(1, 0, fade)
        return samples * w

    # A. sky/ambience.wav (kuş çok kısık + hafif esinti)
    wind_raw = np.random.uniform(-0.5, 0.5, N)
    wind_f = bandpass_filter(wind_raw, 500, q=1.0) * 0.15
    bird1 = make_tone(2800, 0.08, 'sine', 0.12, f2=3400)
    bird2 = make_tone(3400, 0.06, 'sine', 0.10, f2=3100)
    sky_events = [(0, wind_f), (1.1, bird1), (1.22, bird2), (2.8, bird1)]
    sky_amb = loop_env(mix(sky_events, DUR))
    save_wav(os.path.join(sounds_root, 'sky', 'ambience.wav'), sky_amb, target_dbfs=-24.0)

    # B. spring/ambience.wav (kuş + rüzgâr)
    breeze = bandpass_filter(np.random.uniform(-0.5, 0.5, N), 700, q=1.2) * 0.2
    sp_bird1 = make_tone(2400, 0.12, 'sine', 0.15, f2=3200)
    sp_bird2 = make_tone(3200, 0.10, 'sine', 0.12, f2=2600)
    spring_events = [(0, breeze), (0.7, sp_bird1), (0.86, sp_bird2), (2.2, sp_bird1), (3.1, sp_bird2)]
    spring_amb = loop_env(mix(spring_events, DUR))
    save_wav(os.path.join(sounds_root, 'spring', 'ambience.wav'), spring_amb, target_dbfs=-24.0)

    # C. beach/ambience.wav (dalga)
    wave_mod = (np.sin(2 * np.pi * 0.25 * t_axis) + 1.0) * 0.5  # 4 s'de 1 tam dalga yükseliş-inişi
    wave_noise = bandpass_filter(np.random.uniform(-0.8, 0.8, N), 350, q=0.8) * wave_mod * 0.4
    gull = make_tone(1800, 0.22, 'sine', 0.08, f2=1400)
    beach_events = [(0, wave_noise), (1.5, gull)]
    beach_amb = loop_env(mix(beach_events, DUR))
    save_wav(os.path.join(sounds_root, 'beach', 'ambience.wav'), beach_amb, target_dbfs=-24.0)

    # D. snow/ambience.wav (rüzgâr + çan)
    cold_wind = bandpass_filter(np.random.uniform(-0.6, 0.6, N), 450, q=1.5) * 0.2
    chime1 = make_tone(1760, 0.45, 'sine', 0.12)
    chime2 = make_tone(2349, 0.50, 'sine', 0.10)
    chime3 = make_tone(2793, 0.40, 'sine', 0.08)
    snow_events = [(0, cold_wind), (0.5, chime1), (1.8, chime2), (3.0, chime3)]
    snow_amb = loop_env(mix(snow_events, DUR))
    save_wav(os.path.join(sounds_root, 'snow', 'ambience.wav'), snow_amb, target_dbfs=-24.0)

    # E. neon/ambience.wav (lo-fi ritim)
    kick = make_tone(85, 0.18, 'sine', 0.35, f2=45)
    chord = make_tone(440, 0.6, 'sine', 0.08) + make_tone(554, 0.6, 'sine', 0.06) + make_tone(659, 0.6, 'sine', 0.06)
    neon_events = [
        (0.0, kick), (1.0, kick), (2.0, kick), (3.0, kick),
        (0.2, chord), (2.2, chord)
    ]
    neon_amb = loop_env(mix(neon_events, DUR))
    save_wav(os.path.join(sounds_root, 'neon', 'ambience.wav'), neon_amb, target_dbfs=-24.0)

    # F. forest/ambience.wav (kuş + dere)
    stream_noise = bandpass_filter(np.random.uniform(-0.6, 0.6, N), 900, q=0.9) * 0.25
    forest_bird = make_tone(2200, 0.10, 'sine', 0.12, f2=2900)
    forest_events = [(0, stream_noise), (1.0, forest_bird), (2.6, forest_bird)]
    forest_amb = loop_env(mix(forest_events, DUR))
    save_wav(os.path.join(sounds_root, 'forest', 'ambience.wav'), forest_amb, target_dbfs=-24.0)

    # G. funfair/ambience.wav (müzik kutusu)
    mb_notes = [523, 659, 784, 1047, 784, 659]  # C E G C G E
    mb_events = []
    for i, f in enumerate(mb_notes):
        t = make_tone(f, 0.45, 'sine', 0.15)
        mb_events.append((i * 0.6, t))
    mb_amb = loop_env(mix(mb_events, DUR))
    save_wav(os.path.join(sounds_root, 'funfair', 'ambience.wav'), mb_amb, target_dbfs=-24.0)

    print("Bütün sesler başarıyla üretildi!")


if __name__ == '__main__':
    main()
