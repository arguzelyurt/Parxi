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


def save_wav(filename, samples):
    # Normalize to -3 dBFS
    peak = np.max(np.abs(samples))
    if peak > 1e-6:
        samples = samples * (PEAK_TARGET / peak)
    int16_samples = np.clip(samples * 32767.0, -32768, 32767).astype(np.int16)

    os.makedirs(os.path.dirname(filename), exist_ok=True)
    with wave.open(filename, 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(int16_samples.tobytes())
    print(f"  ✓ {os.path.basename(filename)} ({len(int16_samples)/SAMPLE_RATE:.3f} s, {len(int16_samples)*2} bayt)")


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

    # 2. slide.wav
    t_slide = make_tone(110, 0.38, 'triangle', 0.18, f2=240)
    n_slide = make_noise(0.35, 0.05, 600)
    slide_sig = mix([(0, t_slide), (0, n_slide)], 0.40)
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

    print("Bütün sesler başarıyla üretildi!")


if __name__ == '__main__':
    main()
