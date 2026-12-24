import React from "react";
import ReactDOM from "react-dom/client";
import "./assets/css/bootstrap.min.css";
import "./assets/css/icons.min.css";
import "./assets/css/app.min.css";
import "./styles/nack-theme.css";
import "./index.css";
import App from "./App";

import { BrowserRouter as Router } from "react-router-dom";
import { Provider } from "react-redux";
import store from "./redux/store";
import { initAuth } from "./redux/authSlice";
import { setupAxiosInterceptors } from "./utils/setupAxiosInterceptors";
import "./i18n";

store.dispatch(initAuth());
setupAxiosInterceptors(store);

const root = ReactDOM.createRoot(document.getElementById("root"));

const appTree = (
  <Provider store={store}>
    <Router>
      <App />
    </Router>
  </Provider>
);

root.render(
  import.meta.env.DEV ? <React.StrictMode>{appTree}</React.StrictMode> : appTree
);
