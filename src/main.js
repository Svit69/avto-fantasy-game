import { AppController } from "./controllers/AppController.js";
import { TelegramRuntimeReadiness } from "./services/TelegramRuntimeReadiness.js";

const rootElement = document.querySelector("#app");
new TelegramRuntimeReadiness().prepareRuntime();
const appController = new AppController(rootElement);

appController.initializeApplication();
