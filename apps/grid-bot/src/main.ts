import { runApp } from "@hypr/desktop/main/index.ts";
import pkg from "../package.json";
import { gridApp } from "./app.ts";

runApp(gridApp, { repo: pkg.repository, version: pkg.version, homepage: pkg.homepage });
