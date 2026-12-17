import "./styles.css";
import { AppController } from "./controllers/app.js";

const root = document.querySelector("#app");
const app = new AppController(root);
await app.start();
window.addEventListener("beforeunload", () => app.stop(), { once: true });
