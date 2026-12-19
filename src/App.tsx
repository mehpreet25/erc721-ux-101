import { Link, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/HomePage";
import { ChainInfoPage } from "./pages/ChainInfoPage";
import { WrongNetworkPage } from "./pages/WrongNetworkPage";
import { FakeBaycPage } from "./pages/FakeBaycPage";
import { FakeBaycTokenPage } from "./pages/FakeBaycTokenPage";
import { FakeBaycGalleryPage } from "./pages/FakeBaycGalleryPage";
import { FakeNefturiansPage } from "./pages/FakeNefturiansPage";
import { FakeNefturiansOwnerPage } from "./pages/FakeNefturiansOwnerPage";
import { FakeMeebitsPage } from "./pages/FakeMeebitsPage";

function NotFoundPage() {
  return (
    <section className="card">
      <h1>Page Not Found</h1>
      <p className="muted">The requested route does not exist.</p>
      <Link to="/" className="btn">
        Back to Dashboard
      </Link>
    </section>
  );
}

export function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/chain-info" element={<ChainInfoPage />} />
        <Route path="/wrong-network" element={<WrongNetworkPage />} />
        <Route path="/fakeBayc" element={<FakeBaycPage />} />
        <Route path="/fakeBayc/gallery/:address" element={<FakeBaycGalleryPage />} />
        <Route path="/fakeBayc/:tokenId" element={<FakeBaycTokenPage />} />
        <Route path="/fakeNefturians" element={<FakeNefturiansPage />} />
        <Route path="/fakeNefturians/:address" element={<FakeNefturiansOwnerPage />} />
        <Route path="/fakeMeebits" element={<FakeMeebitsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  );
}
