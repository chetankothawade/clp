import dotenv from "dotenv";
import { configureHttpServer } from "@loyalty/shared";

dotenv.config({ path: process.env.DOTENV_CONFIG_PATH || ".env.local" });

const { default: app } = await import("./app.js");
const port = Number.parseInt(process.env.PORT, 10) || 8000;
const server = app.listen(port, () => console.info(`API gateway listening on ${port}`));

configureHttpServer(server, { serviceName: "api-gateway" });
