import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { AppLayout } from "@/layouts/AppLayout";

const DashboardPage = lazy(() => import("@/pages/DashboardPage").then((module) => ({ default: module.DashboardPage })));
const ExpensesPage = lazy(() => import("@/pages/ExpensesPage").then((module) => ({ default: module.ExpensesPage })));
const BudgetPage = lazy(() => import("@/pages/BudgetPage").then((module) => ({ default: module.BudgetPage })));
const InsightsPage = lazy(() => import("@/pages/InsightsPage").then((module) => ({ default: module.InsightsPage })));
const AssistantPage = lazy(() => import("@/pages/AssistantPage").then((module) => ({ default: module.AssistantPage })));
const SettingsPage = lazy(() => import("@/pages/SettingsPage").then((module) => ({ default: module.SettingsPage })));

function PageShell({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<div className="p-4 text-sm font-semibold text-slate-500 dark:text-slate-400">Loading...</div>}>{children}</Suspense>;
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: "dashboard", element: <PageShell><DashboardPage /></PageShell> },
      { path: "expenses", element: <PageShell><ExpensesPage /></PageShell> },
      { path: "budget", element: <PageShell><BudgetPage /></PageShell> },
      { path: "insights", element: <PageShell><InsightsPage /></PageShell> },
      { path: "assistant", element: <PageShell><AssistantPage /></PageShell> },
      { path: "settings", element: <PageShell><SettingsPage /></PageShell> },
    ],
  },
], {
  basename: import.meta.env.BASE_URL,
});
