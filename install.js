module.exports = {
  requires: {
    // The "ai" bundle installs machine-level prerequisites such as CUDA on NVIDIA systems.
    bundle: "ai"
  },
  run: [
    // 1. Clone the DEMON source code into the "app" folder
    {
      method: "shell.run",
      params: {
        message: [
          "git clone https://github.com/daydreamlive/DEMON app"
        ]
      }
    },
    // 2. Install all Python dependencies with uv.
    //    DEMON pins torch 2.9.1+cu128 (and platform-specific flash-attn / triton wheels)
    //    directly in its pyproject.toml [tool.uv] indexes, so "uv sync" installs the
    //    correct CUDA build and manages the required Python 3.11 itself.
    {
      method: "shell.run",
      params: {
        path: "app",
        message: [
          "uv sync"
        ]
      }
    },
    // 3. Download the ACE-Step model checkpoints (vae, text encoder, DiT, LM) into
    //    ~/.daydream-scope/models/demon/checkpoints. Idempotent (skips if present).
    //    Needed both for the decoder ONNX export below and for the first generation;
    //    doing it here keeps the first Start fast and predictable.
    {
      method: "shell.run",
      params: {
        path: "app",
        message: [
          "uv run python -m acestep.model_downloader"
        ]
      }
    },
    // 4. Build the TensorRT engines for the 60s profile. The backend runs with
    //    accel=tensorrt by default and fails at generation time with
    //    "trt_engine_not_built" if no engine profile exists. Both steps are
    //    idempotent (already-built engines are skipped) and cache into
    //    ~/.daydream-scope/models/demon/trt_engines. Longer profiles (120/240s)
    //    can be built manually (see README).
    //    VAE engines build from the prebuilt ONNX on Hugging Face (model-version
    //    independent). The decoder ONNX is always exported locally from the
    //    checkpoint (--force-onnx): the prebuilt decoder ONNX on HF can lag behind
    //    the app code (e.g. a missing 'steering' input) and then fail to build.
    {
      method: "shell.run",
      params: {
        path: "app",
        message: [
          "uv run python -m acestep.engine.trt.build --all --vae-only --duration 60",
          "uv run python -m acestep.engine.trt.build --all --decoder-only --duration 60 --force-onnx"
        ]
      }
    },
    // 5. Install the Next.js web UI dependencies (start.js launches `next dev` directly,
    //    so node_modules must exist before the first start).
    {
      method: "shell.run",
      params: {
        path: "app/demos/realtime_motion_graph_web/web",
        message: [
          "npm install"
        ]
      }
    }
  ]
}
