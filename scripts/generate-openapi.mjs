import fs from "node:fs";
import path from "node:path";
import { buildOpenApi, repositoryRoot } from "./docs-contract.mjs";
import YAML from "yaml";

const output = path.join(repositoryRoot, "docs", "api", "openapi.yaml");
fs.writeFileSync(output, YAML.stringify(buildOpenApi(), { lineWidth: 0, aliasDuplicateObjects: false }), "utf8");
console.log(`Wrote ${path.relative(repositoryRoot, output)}`);
