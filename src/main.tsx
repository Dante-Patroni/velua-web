import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";

import { router } from "./app/routes";

// Las fuentes se sirven desde el propio sitio, empaquetadas en el build: el panel
// tiene una CSP sin terceros (claude/diseno-panel-origen-propio.md, D2), y la
// tienda deja de avisarle a Google de cada visita. Solo el subconjunto latino, que
// cubre el español (ñ, tildes, ¿ ¡).
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/karla/latin-400.css";
import "@fontsource/karla/latin-500.css";
import "@fontsource/karla/latin-700.css";
import "./index.css";

// Sin AuthProvider global: la sesión solo se consulta dentro de la rama admin.
ReactDOM.createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
