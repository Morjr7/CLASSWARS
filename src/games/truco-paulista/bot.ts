import { createTrucoBot } from "../truco/bot";
import { engine } from "./engine";

export const bot = createTrucoBot(engine);
