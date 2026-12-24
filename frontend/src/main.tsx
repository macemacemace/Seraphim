import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { BrowserRouter, Routes, Route } from "react-router";
import LoginPage from "./pages/LoginPage.tsx";
import RegisterPage from "./pages/RegisterPage.tsx";
import FeedPage from "./pages/FeedPage.tsx";
import SellPage from "./pages/SellPage.tsx";
import ListingPage from "./pages/ListingPage.tsx";
import ProfilePage from "./pages/ProfilePage.tsx";
import ChatPage from "./pages/ChatPage.tsx";
import InboxPage from "./pages/InboxPage.tsx";
import Layout from "./components/Layout.tsx";
import AboutPage from "./pages/AboutPage.tsx";
import TermsPage from "./pages/TermsPage.tsx";
import PrivacyPage from "./pages/PrivacyPage.tsx";
import SavedPage from "./pages/SavedPage.tsx";
import AccessDenied from "./components/AccessDenied.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<Layout />}>
          <Route path="/saved" element={<SavedPage />} />
          <Route path="/" element={<FeedPage />} />
          <Route path="/sell" element={<SellPage />} />
          <Route path="/listings/:id" element={<ListingPage />} />
          <Route path="/me" element={<ProfilePage />} />
          <Route path="/messages" element={<InboxPage />}>
            <Route path=":id" element={<ChatPage />} />
          </Route>

          <Route path="/admin" element={<AccessDenied />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
