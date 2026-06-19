module.exports = {
  run: [
    // Update the launcher scripts
    {
      method: "shell.run",
      params: {
        message: "git pull"
      }
    },
    // Update the DEMON app source code
    {
      method: "shell.run",
      params: {
        path: "app",
        message: "git pull"
      }
    },
    // Re-sync Python dependencies in case the update changed them
    {
      method: "shell.run",
      params: {
        path: "app",
        message: "uv sync"
      }
    },
    // Re-sync the web UI dependencies in case the update changed them
    {
      method: "shell.run",
      params: {
        path: "app/demos/realtime_motion_graph_web/web",
        message: "npm install"
      }
    }
  ]
}
