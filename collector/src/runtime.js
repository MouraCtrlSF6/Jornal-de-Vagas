import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

export function launchOptions(channel) {
  const proxy =
    process.env.HTTPS_PROXY ||
    process.env.https_proxy ||
    process.env.HTTP_PROXY;

  return {
    headless: false,
    ...(channel
      ? { channel }
      : existsSync("/usr/bin/chromium")
        ? { executablePath: "/usr/bin/chromium" }
        : {}),
    ...(proxy
      ? { proxy: { server: proxy, bypass: "127.0.0.1,localhost" } }
      : {})
  };
}

const getExecutable = () => {
  return (
    process.env.JORNAL_XVFB ||
    (existsSync("/workspace/.local/jornal-xvfb/usr/bin/Xvfb")
      ? "/workspace/.local/jornal-xvfb/usr/bin/Xvfb"
      : "Xvfb")
  );
};

const spawnServerProcess = (executable) => {
  return spawn(
    executable,
    ["-displayfd", "3", "-screen", "0", "1440x1000x24", "-nolisten", "tcp"],
    { stdio: ["ignore", "ignore", "pipe", "pipe"] }
  );
};

const addServerListeners = (server, getErrorText) => {
  return new Promise((resolve, reject) => {
    let output = "";

    server.on("error", reject);

    server.on("exit", (code) =>
      reject(new Error(`Xvfb encerrou (${code}): ${getErrorText()}`))
    );

    server.stdio[3].on("data", (chunk) => {
      output += chunk;

      if (output.includes("\n")) {
        resolve(":" + output.trim());
      }
    });
  });
};

export async function withDisplay(action) {
  if (process.env.DISPLAY) {
    return action();
  }

  const executable = getExecutable();

  const server = spawnServerProcess(executable);

  let errorText = "";

  server.stderr.on("data", (chunk) => {
    errorText += chunk;
  });

  const closed = new Promise((resolve) => server.on("close", resolve));

  try {
    const display = await addServerListeners(server, () => errorText);

    process.env.DISPLAY = display;

    return await action();
  } finally {
    delete process.env.DISPLAY;

    server.kill();

    await closed;
  }
}
