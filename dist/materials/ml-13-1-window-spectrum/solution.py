import numpy as np

data = np.loadtxt("samples.csv", delimiter=",", skiprows=1)
x = data[:, 1]
rate = 1000

def analyze(width, hop):
    frames = np.lib.stride_tricks.sliding_window_view(x, width)[::hop]
    transform = np.fft.rfft(frames, axis=1)
    power = np.abs(transform.T) ** 2
    freq = np.fft.rfftfreq(width, d=1 / rate)
    time = np.arange(len(frames)) * hop / rate
    return time, freq, power, (frames ** 2).sum(axis=1)

t, f, power, energy = analyze(16, 4)
print(1000 * len(x) / rate, power.shape)
print(energy)
print(f[[0,-1]], power[[0,-1], 0])
