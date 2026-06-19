# DEMON — Pinokio Launcher

A 1-click [Pinokio](https://pinokio.computer) launcher for **DEMON** (*Diffusion Engine for Musical Orchestrated Noise*), a streaming diffusion engine for **real-time music generation** built on ACE-Step v1.5 (2B turbo and 5B XL turbo).

- Project site: https://daydreamlive.github.io/DEMON/
- Source: https://github.com/daydreamlive/DEMON
- Live demo: https://music.daydream.live

## What the app does

DEMON uses a ring-buffer architecture with staggered denoising stages to continuously produce finished song latents. Highlights:

- Real-time music generation with per-frame control at 25 Hz
- Native 60 / 120 / 240-second song lengths via TensorRT engines
- Live parameter control: timbre, denoise, structure, and A↔B prompt blending
- Dynamic LoRA swapping without engine rebuilds
- LLM agent integration through an MCP server interface

This launcher runs the flagship **realtime motion-graph web demo**, which combines a Python backend with a Next.js frontend web UI.

## Requirements

> **This app requires an NVIDIA GPU (CUDA 12.8).** It has been tested on RTX 3090 / 4090 / 5090. macOS and non-NVIDIA systems are not supported by the upstream project.

The launcher installs everything else for you:

- **Python 3.11** — managed automatically by `uv`
- **PyTorch 2.9.1 + CUDA 12.8**, TensorRT, flash-attn (platform-specific wheels, installed via `uv sync`)
- **Node.js 20+** — used by the bundled web demo; `npm install` for the frontend runs during Install
- ACE-Step v1.5 checkpoints and audio test fixtures auto-download from Hugging Face on first run

## How to use

1. Install [Pinokio](https://pinokio.computer).
2. Open this launcher and click **Install**. This clones the DEMON source into `app/`, runs `uv sync` to install all Python dependencies (a large download — torch + CUDA + TensorRT), downloads the ACE-Step model checkpoints, builds the TensorRT engines for the 60-second profile, and installs the web UI dependencies. Expect a long first install (tens of GB of downloads plus engine compilation).
3. Click **Start**. The backend launches first, then the Next.js web UI; the model weights download on the first run.
4. When the **Open Web UI** button appears, click it to open the interface in your browser.
5. To pull the latest code and re-sync dependencies, use **Update**. To wipe the install and start over, use **Reset**.

Inside the Web UI you can blend Prompt A ↔ B, manage a LoRA library with strength faders, set timbre/structure references, draw schedule curves, use MIDI learn, render audio-reactive WebGL2 video, and record output (Opus/WebM or AAC/M4A).

### TensorRT engines

The backend runs with TensorRT acceleration by default and needs prebuilt engines; without them, generation fails with a `trt_engine_not_built` error. Install builds the 60-second profile automatically (engines are cached in `~/.daydream-scope/models/demon/trt_engines` and skipped if already built). The VAE engines build from the prebuilt ONNX published on Hugging Face; the decoder ONNX is exported locally from the checkpoint (`--force-onnx`) because the published decoder ONNX can lag behind the app code.

For longer native song lengths, build the extra profiles once from a terminal inside the `app` folder:

```bash
uv run python -m acestep.engine.trt.build --all --vae-only --duration 120 240
uv run python -m acestep.engine.trt.build --all --decoder-only --duration 120 240 --force-onnx
```

## Launcher structure

| File | Purpose |
| --- | --- |
| `install.js` | Clones the repo into `app/`, runs `uv sync`, downloads the model checkpoints, builds the 60s TensorRT engines, and runs `npm install` for the web UI (declares the `ai` bundle for CUDA prerequisites). |
| `start.js` | Starts the Python backend (`127.0.0.1:1318`), then the Next.js web UI on a free port bound to `127.0.0.1`, and captures the Web UI URL. |
| `update.js` | `git pull` for the launcher and the app, then `uv sync` and `npm install`. |
| `reset.js` | Removes the `app/` folder to revert to the pre-install state. |
| `pinokio.js` | Generates the Pinokio sidebar menu (Install / Start / Open Web UI / Update / Reset). |
| `pinokio.json` | Project metadata and links. |

## API documentation

The web demo's Python backend runs at `http://127.0.0.1:1318` (its control bus on `127.0.0.1:1319`); the launcher assigns a free port only to the Next.js frontend, which proxies `/api/*`, `/fixtures/*`, `/loras/*`, and `/videos/*` to the backend. DEMON also exposes an **MCP server** for LLM-agent control of the engine.

> The upstream DEMON project documents the realtime engine, the session/cover examples, and the MCP interface rather than a single fixed REST contract; the exact backend routes are defined in the running app and may evolve. The snippets below show how to reach the backend the launcher starts.

### JavaScript

```javascript
// Probe the running DEMON backend
const base = "http://127.0.0.1:1318";
const res = await fetch(`${base}/api/health`);
console.log(await res.text());
```

### Python

```python
import requests

base = "http://127.0.0.1:1318"
res = requests.get(f"{base}/api/health")
print(res.text)
```

For programmatic, non-web generation, use the upstream examples directly:

```bash
# one-shot generation
uv run python examples/session_demo.py

# real-time cover with dual prompts and LoRAs
uv run python examples/realtime_cover.py
```

### cURL

```bash
curl http://127.0.0.1:1318/api/health
```

## Credits

DEMON is created by [daydreamlive](https://github.com/daydreamlive) and released under the MIT license. It builds on the ACE-Step base model, StreamDiffusion's ring-buffer pattern, and DCW correction techniques. This launcher simply automates installing and running the upstream project inside Pinokio.

These launcher scripts are released under the MIT license as well (see [`LICENSE`](LICENSE)). The DEMON application code itself lives in the upstream repository and is downloaded into `app/` at install time.
