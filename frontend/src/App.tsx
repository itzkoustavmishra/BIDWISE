import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import Dashboard from "./pages/Dashboard";
import AnalysePage from "./pages/AnalysePage";
import ResultsPage from "./pages/ResultsPage";
import CompanyProfilePage from "./pages/CompanyProfilePage";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/analyse" element={<AnalysePage />} />
        <Route path="/profile" element={<CompanyProfilePage />} />
        <Route path="/results/:id" element={<ResultsPage />} />
      </Routes>
    </Router>
  );
}

export default App;
