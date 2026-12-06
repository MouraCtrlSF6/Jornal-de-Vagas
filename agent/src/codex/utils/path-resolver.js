import { fileURLToPath } from "node:url";

export class PathResolver {
  static projectRoot() {
    return fileURLToPath(new URL("../../../../", import.meta.url));
  }

  static codexPath() {
    return "/usr/local/bin/codex";
  }
}
