import { ROUTES } from "./config.js";
import { initLayout } from "./components/layout.js";
import { registerRoute, startRouter } from "./router.js";
import { dashboardPage } from "./pages/dashboardPage.js";
import { dosenPage } from "./pages/dosenPage.js";

initLayout();

registerRoute(ROUTES.dashboard, dashboardPage);
registerRoute(ROUTES.dosen, dosenPage);

startRouter();
