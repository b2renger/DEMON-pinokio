module.exports = {
  run: [{
    // Remove the installed app folder (source code + .venv + node_modules) to revert to the pre-install state.
    method: "fs.rm",
    params: {
      path: "app"
    }
  }]
}
