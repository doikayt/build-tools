import type { LinkStyle } from "../markdown/slug.js";
import type { RunMode } from "../cli/types.js";

export interface FileProcessor<TConfig extends RunConfig> {
  process(filePath: string, config: TConfig): ProcessingStatus;
}

export interface RunConfig {
  runMode: RunMode;
  mode: "single" | "recursive";
  recursivePath?: string;
  exclude?: string[];
  verbose: boolean;
  quiet: boolean;
  debug: boolean;
  validateExternalLinks: boolean;
  linkTimeoutMs: number;
  /** Heading anchor style for fragment links. Default: forgejo. */
  linkStyle?: LinkStyle;
  /** External links to skip when validating: domains or URL prefixes. */
  ignoreLinks?: string[];
}

export type ProcessingStatus =
  | "updated"
  | "unchanged"
  | "needsUpdate"
  | "skipped";
