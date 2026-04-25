import { Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { SessionDetail } from "./pages/SessionDetail";
import { Sessions } from "./pages/Sessions";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Sessions />} />
        <Route path="/sessions/:id" element={<SessionDetail />} />
      </Route>
    </Routes>
  );
}
