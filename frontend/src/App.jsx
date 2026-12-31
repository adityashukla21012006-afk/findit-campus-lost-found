import React, { useCallback, useEffect, useState } from "react";

import { StatusMessage } from "./components/StatusMessage";
import { useAuth } from "./context/AuthContext";
import { AppLayout } from "./layouts/AppLayout";
import { AdminPage } from "./pages/AdminPage";
import { AuthPage } from "./pages/AuthPage";
import { BrowsePage } from "./pages/BrowsePage";
import { ClaimsPage } from "./pages/ClaimsPage";
import { ItemDetailPage } from "./pages/ItemDetailPage";
import { ReportFormPage } from "./pages/ReportFormPage";
import {
  createClaim,
  createItem,
  deleteItem,
  fetchAdminClaims,
  fetchAdminDashboard,
  fetchAdminItems,
  fetchAdminUsers,
  fetchItemMatches,
  fetchItems,
  fetchMyClaims,
  reviewClaim,
  updateItem,
} from "./services/api";
import { extractErrorMessage } from "./utils/constants";

const INITIAL_FILTERS = { q: "", kind: "", category: "", location: "" };

export function App() {
  const { user, token, signIn, register, signOut } = useAuth();
  const [view, setView] = useState("browse");
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [items, setItems] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [matches, setMatches] = useState([]);
  const [claims, setClaims] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminItems, setAdminItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [notice, setNotice] = useState({ text: "", tone: "info" });
  const [busy, setBusy] = useState(false);

  const showNotice = useCallback((text, tone = "info") => {
    setNotice({ text, tone });
  }, []);

  const clearNotice = useCallback(() => {
    setNotice({ text: "", tone: "info" });
  }, []);

  const loadItems = useCallback(
    async (activeFilters = filters) => {
      try {
        const data = await fetchItems(activeFilters);
        setItems(data);
      } catch (error) {
        showNotice(extractErrorMessage(error), "error");
      }
    },
    [filters, showNotice],
  );

  useEffect(() => {
    loadItems(filters);
  }, [filters, loadItems]);

  async function runAction(action) {
    setBusy(true);
    clearNotice();
    try {
      await action();
    } catch (error) {
      showNotice(extractErrorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  async function loadClaims(asAdmin) {
    setView(asAdmin ? "admin-claims" : "claims");
    await runAction(async () => {
      const data = asAdmin ? await fetchAdminClaims(token) : await fetchMyClaims(token);
      setClaims(data);
    });
  }

  async function loadAdminDashboard() {
    setView("admin");
    await runAction(async () => {
      const [dashboardData, usersData, itemsData] = await Promise.all([
        fetchAdminDashboard(token),
        fetchAdminUsers(token),
        fetchAdminItems(token),
      ]);
      setStats(dashboardData);
      setAdminUsers(usersData);
      setAdminItems(itemsData);
    });
  }

  function handleNavigate(target) {
    clearNotice();
    if (target === "report") {
      setSelectedItem(null);
      setMatches([]);
      setView("report");
      return;
    }
    if (target === "claims") {
      loadClaims(false);
      return;
    }
    if (target === "admin") {
      loadAdminDashboard();
      return;
    }
    if (target === "browse" || target === "reports") {
      setMatches([]);
    }
    setView(target);
  }

  function handleSignOut() {
    signOut();
    setClaims([]);
    setStats(null);
    setAdminUsers([]);
    setAdminItems([]);
    setMatches([]);
    setView("browse");
    showNotice("Signed out.");
  }

  function handleAuthSubmit(formData, isRegister) {
    runAction(async () => {
      if (isRegister) {
        await register(formData.display_name, formData.email, formData.password);
      } else {
        await signIn(formData.email, formData.password);
      }
      setView("browse");
      showNotice("Signed in. Your session stays in memory; sign in again after refreshing.");
    });
  }

  function handleOpenItem(item) {
    clearNotice();
    setSelectedItem(item);
    setMatches([]);
    setView("details");
    if (item.kind === "lost") {
      runAction(async () => {
        const result = await fetchItemMatches(item.id);
        setMatches(result);
      });
    }
  }

  function handleSaveReport(payload, itemId) {
    runAction(async () => {
      if (itemId) {
        await updateItem(itemId, payload, token);
      } else {
        await createItem(payload, token);
      }
      await loadItems(filters);
      setSelectedItem(null);
      setView("browse");
      showNotice("Report saved.");
    });
  }

  function handleDeleteItem(itemId) {
    if (!window.confirm("Delete this report and any associated claims?")) {
      return;
    }
    runAction(async () => {
      await deleteItem(itemId, token);
      await loadItems(filters);
      if (view === "admin") {
        const [dashboardData, itemsData] = await Promise.all([
          fetchAdminDashboard(token),
          fetchAdminItems(token),
        ]);
        setStats(dashboardData);
        setAdminItems(itemsData);
      } else {
        setSelectedItem(null);
        setView("browse");
      }
      showNotice("Report deleted.");
    });
  }

  function handleSubmitClaim(itemId, identifyingDetails) {
    runAction(async () => {
      await createClaim({ item_id: itemId, identifying_details: identifyingDetails }, token);
      const updated = await fetchMyClaims(token);
      setClaims(updated);
      setView("claims");
      showNotice("Private claim submitted.");
    });
  }

  function handleReviewClaim(claimId, status, reviewNote) {
    runAction(async () => {
      await reviewClaim(claimId, { status, review_note: reviewNote }, token);
      const [updatedClaims] = await Promise.all([
        fetchAdminClaims(token),
        loadItems(filters),
      ]);
      setClaims(updatedClaims);
      showNotice(`Claim marked ${status}.`);
    });
  }

  return (
    <AppLayout
      view={view}
      user={user}
      onNavigate={handleNavigate}
      onSignOut={handleSignOut}
    >
      <StatusMessage message={notice.text} tone={notice.tone} />

      {(view === "browse" || view === "reports") && (
        <BrowsePage
          mode={view}
          items={items}
          user={user}
          filters={filters}
          onFilterChange={setFilters}
          onSelectItem={handleOpenItem}
          onReportClick={() => handleNavigate(user ? "report" : "login")}
        />
      )}

      {(view === "login" || view === "register") && (
        <AuthPage
          isRegister={view === "register"}
          busy={busy}
          onSubmit={handleAuthSubmit}
          onSwitchMode={() => setView(view === "login" ? "register" : "login")}
        />
      )}

      {(view === "report" || view === "edit") && (
        <ReportFormPage
          item={view === "edit" ? selectedItem : null}
          busy={busy}
          onSubmit={handleSaveReport}
          onCancel={() => handleNavigate(view === "edit" && selectedItem ? "details" : "browse")}
        />
      )}

      {view === "details" && selectedItem && (
        <ItemDetailPage
          item={selectedItem}
          user={user}
          matches={matches}
          busy={busy}
          onEdit={() => setView("edit")}
          onDelete={() => handleDeleteItem(selectedItem.id)}
          onSubmitClaim={handleSubmitClaim}
          onSelectMatch={handleOpenItem}
          onRequireLogin={() => handleNavigate("login")}
          onBack={() => handleNavigate("browse")}
        />
      )}

      {(view === "claims" || view === "admin-claims") && (
        <ClaimsPage
          claims={claims}
          isAdmin={view === "admin-claims"}
          busy={busy}
          onReview={handleReviewClaim}
          onBackToAdmin={() => handleNavigate("admin")}
        />
      )}

      {view === "admin" && (
        <AdminPage
          stats={stats}
          users={adminUsers}
          items={adminItems}
          busy={busy}
          onReviewClaims={() => loadClaims(true)}
          onSelectItem={handleOpenItem}
          onDeleteItem={handleDeleteItem}
        />
      )}
    </AppLayout>
  );
}
