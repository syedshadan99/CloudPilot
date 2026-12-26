import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "./design-system/global.css";
import App from "./App";
import { store } from "./store";
import "./theme/app_theme.css";
import './styles/app_theme.css'
import './styles/app_fonts.css'

const root = document.getElementById("root");

if (!root) {
  throw new Error("Missing React root element");
}

createRoot(root).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
);
