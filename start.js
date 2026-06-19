module.exports = {
  // daemon: true keeps the backend + Next.js frontend shells alive after the run array finishes.
  daemon: true,
  run: [
    {
      // Step 1: the Python backend (WebSocket + HTTP API).
      // The server defaults to 0.0.0.0, so --host 127.0.0.1 keeps it local-only.
      // The port stays at the app default (1318) because the app hardcodes its
      // control bus on 1319 and is designed around those two ports.
      method: "shell.run",
      params: {
        env: { },
        path: "app",
        message: [
          "uv run python -u -m demos.realtime_motion_graph_web --host 127.0.0.1"
        ],
        on: [{
          // The backend logs "server_ready ..." once it is actually listening.
          // done: true moves to the next step while keeping this shell alive.
          "event": "/server_ready/",
          "done": true
        }]
      }
    },
    {
      // Step 2: the Next.js web UI, started directly (not via the app's run.py wrapper).
      // run.py offers no way to pass a bind host to `next dev`, and without -H Next binds
      // the IPv6 wildcard (::), which collides with ports Pinokio's proxy already holds on
      // IPv6 (EADDRINUSE) even though Pinokio's {{port}} check saw the IPv4 side as free.
      // Binding -H 127.0.0.1 keeps the bind consistent with the {{port}} check and local-only.
      method: "shell.run",
      params: {
        env: {
          // Same value run.py exports: tells the UI (and the next.config.ts rewrites)
          // where the backend lives.
          NEXT_PUBLIC_POD_BASE_URL: "http://127.0.0.1:1318"
        },
        path: "app/demos/realtime_motion_graph_web/web",
        message: [
          "npm run dev -- -p {{port}} -H 127.0.0.1"
        ],
        on: [{
          // Next.js prints "- Local: http://127.0.0.1:<port>" only once it is actually
          // listening, so the captured URL is never a dead link. The match object is
          // passed to the next step as input.event.
          "event": "/Local:\\s+(http:\\/\\/\\S+)/",
          "done": true
        }]
      }
    },
    {
      // Set the local variable 'url' from the captured regex group (index 1 = the URL inside the parentheses).
      // pinokio.js uses this to display the "Open Web UI" tab once the server is ready.
      method: "local.set",
      params: {
        url: "{{input.event[1]}}"
      }
    }
  ]
}
