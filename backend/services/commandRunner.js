const { spawn } = require("child_process");

function runCommand(command, args = [], options = {}) {
  const { cwd, env, onStdErrLine, onStdOutLine } = options;

  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env: { ...process.env, ...(env || {}) },
      shell: false
    });

    let stdout = "";
    let stderr = "";
    let stderrBuffer = "";
    let stdoutBuffer = "";

    child.stdout.on("data", (chunk) => {
      const text = chunk.toString();
      stdout += text;
      stdoutBuffer += text;

      const lines = stdoutBuffer.split(/\r?\n/);
      stdoutBuffer = lines.pop() || "";
      lines.forEach((line) => {
        if (onStdOutLine) {
          onStdOutLine(line);
        }
      });
    });

    child.stderr.on("data", (chunk) => {
      const text = chunk.toString();
      stderr += text;
      stderrBuffer += text;

      const lines = stderrBuffer.split(/\r?\n/);
      stderrBuffer = lines.pop() || "";
      lines.forEach((line) => {
        if (onStdErrLine) {
          onStdErrLine(line);
        }
      });
    });

    child.on("error", (error) => {
      reject(
        new Error(
          `Failed to start "${command}". Ensure it is installed and available in PATH. (${error.message})`
        )
      );
    });

    child.on("close", (code) => {
      if (stderrBuffer && onStdErrLine) {
        onStdErrLine(stderrBuffer);
      }
      if (stdoutBuffer && onStdOutLine) {
        onStdOutLine(stdoutBuffer);
      }

      if (code === 0) {
        resolve({ stdout, stderr });
      } else {
        reject(new Error(`Command "${command}" failed with exit code ${code}: ${stderr || stdout}`));
      }
    });
  });
}

module.exports = {
  runCommand
};

