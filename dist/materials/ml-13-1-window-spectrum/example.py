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

print(len(x) / rate)
t, f, power, energy = analyze(8, 4)
print((t * 1000).round().astype(int), f)
print(power.round(3))
print(energy)
