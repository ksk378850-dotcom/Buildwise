import { Navigate, Route, Routes, useSearchParams } from 'react-router-dom';
import { Build } from './pages/Build';
import { Home } from './pages/Home';

function HomeOrQueryBuild() {
  const [searchParams] = useSearchParams();
  if (searchParams.has('budget')) {
    return <Navigate to={`/builds?${searchParams.toString()}`} replace />;
  }
  return <Home />;
}

export function App() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">
      <Routes>
        <Route path="/" element={<HomeOrQueryBuild />} />
        <Route path="/builds" element={<Build />} />
        <Route path="/builds/:slug" element={<Build />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default App;
