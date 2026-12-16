"""Local Kokoro narration. Input is UTF-8 text over stdin, output is one WAV."""
from pathlib import Path
import io
import sys

home = Path(__file__).resolve().parents[1] / ".private"
sys.path.insert(0, str(home / "speech"))
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

def main():
    text = sys.stdin.buffer.read(1024).decode("utf-8").strip()
    if not text or len(text) > 160:
        raise ValueError("Invalid scene length")
    model = Kokoro(str(home / "kokoro-v1.0.int8.onnx"), str(home / "voices-v1.0.bin"))
    # Stock voices only. There is no audio or identity input to this model.
    voice = (model.voices["af_heart"] * .38 + model.voices["af_nicole"] * .54
             + model.voices["af_bella"] * .08)
    samples, rate = model.create(text, voice=voice, speed=.88, lang="en-us")
    result = io.BytesIO()
    sf.write(result, np.pad(samples, (int(rate*.38), int(rate*.48))), rate,
             format="WAV", subtype="PCM_16")
    sys.stdout.buffer.write(result.getvalue())

if __name__ == "__main__":
    main()
