import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate, useLocation } from "react-router-dom";

function DArrowRedirect() {
  const location = useLocation();
  const target = location.pathname.replace(/^\/darrow/, "") || "/";
  return <Navigate to={`${target}${location.search}${location.hash}`} replace />;
}
const LoginPage = lazy(() => import("@/features/auth/pages/login-page").then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import("@/features/auth/pages/register-page").then((m) => ({ default: m.RegisterPage })));
const ProfilePage = lazy(() => import("@/features/auth/pages/profile-page").then((m) => ({ default: m.ProfilePage })));
const ForgotPasswordPage = lazy(() => import("@/features/auth/pages/forgot-password-page").then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import("@/features/auth/pages/reset-password-page").then((m) => ({ default: m.ResetPasswordPage })));
const AcceptInvitePage = lazy(() => import("@/features/auth/pages/accept-invite-page").then((m) => ({ default: m.AcceptInvitePage })));
import PlatformCompaniesPage from "@/features/platform/pages/companies-page";
import PlatformSubscriptionsPage from "@/features/platform/pages/subscriptions-page";
import PlatformPlansPage from "@/features/platform/pages/plans-page";
import PlatformModulesPage from "@/features/platform/pages/modules-page";
import PlatformOverridesPage from "@/features/platform/pages/overrides-page";
import PlatformAuditPage from "@/features/platform/pages/audit-page";
import PlatformUsersPage from "@/features/platform/pages/users-page";
import PlatformCompanyModulesPage from "@/features/platform/pages/company-modules-page";
import PlatformCompanyDetailPage from "@/features/platform/pages/company-detail-page";
import PlatformOnboardingPage from "@/features/platform/pages/onboarding-page";
import PlatformInvoicesPage from "@/features/platform/pages/invoices-page";
import PlatformUsagePage from "@/features/platform/pages/usage-page";
import PlatformHealthPage from "@/features/platform/pages/health-page";
import PlatformStaffPage from "@/features/platform/pages/staff-page";
import PlatformSessionsPage from "@/features/platform/pages/sessions-page";
import PlatformImpersonationPage from "@/features/platform/pages/impersonation-page";
import PlatformTrialsPage from "@/features/platform/pages/trials-page";
import PlatformNotificationsPage from "@/features/platform/pages/notifications-page";
import PlatformRolesPage from "@/features/platform/pages/roles-page";
import PlatformJobsPage from "@/features/platform/pages/jobs-page";
import { PlatformLayout } from "@/features/platform/components/PlatformLayout";
import { ProtectedRoute } from "../features/auth/components/protected-route";
import { PlatformRoute } from "@/features/auth/components/platform-route";
const PublicInvoicePdfPage = lazy(() => import("@/features/billing/pages/PublicInvoicePdfPage"));
const PublicClientReportPage = lazy(() => import("@/features/crm/pages/PublicClientReportPage"));
import { AppLayout } from "@/components/layout/app-layout";
import { ActivityRouteGuard } from "@/features/activities/components/activity-route-guard";
import { ACTIVITY_ID_LIST } from "@/features/activities/types/activity.types";
import { TasksLayout } from "@/features/tasks/components/TasksLayout";
const TasksDashboardPage = lazy(() => import("@/features/tasks/pages/tasks-dashboard-page").then((m) => ({ default: m.TasksDashboardPage })));
const TasksWorkspacePage = lazy(() => import("@/features/tasks/pages/tasks-workspace-page").then((m) => ({ default: m.TasksWorkspacePage })));
const TaskCreatePage = lazy(() => import("@/features/tasks/pages/task-create-page").then((m) => ({ default: m.TaskCreatePage })));
const TaskDetailPage = lazy(() => import("@/features/tasks/pages/task-detail-page").then((m) => ({ default: m.TaskDetailPage })));
const SprintsPage = lazy(() => import("@/features/tasks/pages/sprints-page").then((m) => ({ default: m.SprintsPage })));
const MeetingsPage = lazy(() => import("@/features/meetings/pages/MeetingsPage").then((m) => ({ default: m.MeetingsPage })));
import { CrmLayout } from "@/features/crm/components/CrmLayout";
const CrmDashboardPage = lazy(() => import("@/features/crm/pages/CrmDashboardPage").then((m) => ({ default: m.CrmDashboardPage })));
const LeadsListPage = lazy(() => import("@/features/crm/pages/LeadsListPage").then((m) => ({ default: m.LeadsListPage })));
const LeadDetailPage = lazy(() => import("@/features/crm/pages/LeadDetailPage").then((m) => ({ default: m.LeadDetailPage })));
const ContactsListPage = lazy(() => import("@/features/crm/pages/ContactsListPage").then((m) => ({ default: m.ContactsListPage })));
const ContactDetailPage = lazy(() => import("@/features/crm/pages/ContactDetailPage").then((m) => ({ default: m.ContactDetailPage })));
const DealsPipelinePage = lazy(() => import("@/features/crm/pages/DealsPipelinePage").then((m) => ({ default: m.DealsPipelinePage })));
const DealDetailPage = lazy(() => import("@/features/crm/pages/DealDetailPage").then((m) => ({ default: m.DealDetailPage })));
const CrmTasksPage = lazy(() => import("@/features/crm/pages/CrmTasksPage").then((m) => ({ default: m.CrmTasksPage })));
const CrmReportsPage = lazy(() => import("@/features/crm/pages/CrmReportsPage").then((m) => ({ default: m.CrmReportsPage })));
const ClientReportsPage = lazy(() => import("@/features/crm/pages/ClientReportsPage").then((m) => ({ default: m.ClientReportsPage })));
const QuotationPage = lazy(() => import("@/features/crm/pages/QuotationPage").then((m) => ({ default: m.QuotationPage })));
const CustomerOperationsDashboard = lazy(() => import("@/features/crm/pages/CustomerOperationsDashboard").then((m) => ({ default: m.CustomerOperationsDashboard })));
const ContractPage = lazy(() => import("@/features/crm/pages/ContractPage").then((m) => ({ default: m.ContractPage })));
import { PeopleLayout } from "@/features/people/components/PeopleLayout";
const SeedPage = lazy(() => import("@/features/admin/pages/SeedPage").then((m) => ({ default: m.SeedPage })));
const PlatformAdminDashboardPage = lazy(() => import("@/features/admin/pages/PlatformAdminDashboardPage").then((m) => ({ default: m.PlatformAdminDashboardPage })));
const PeopleDashboardPage = lazy(() => import("@/features/people/pages/PeopleDashboardPage"));
const LeaveTrackerPage = lazy(() => import("@/features/people/pages/LeaveTrackerPage"));
const EmployeeProfilePage = lazy(() => import("@/features/people/pages/EmployeeProfilePage"));
const ApprovalsPage = lazy(() => import("@/features/people/pages/ApprovalsPage").then((m) => ({ default: m.ApprovalsPage })));
const PerformancePage = lazy(() => import("@/features/people/pages/PerformancePage"));
const AttendanceSettingsPage = lazy(() => import("@/features/people/pages/AttendanceSettingsPage"));
const HrSettingsHubPage = lazy(() => import("@/features/people/pages/HrSettingsHubPage"));
const WorkSchedulesPage = lazy(() => import("@/features/people/pages/WorkSchedulesPage"));
const LatenessPoliciesPage = lazy(() => import("@/features/people/pages/LatenessPoliciesPage"));
const DeductionCasesPage = lazy(() => import("@/features/people/pages/DeductionCasesPage"));
const LatenessReportPage = lazy(() => import("@/features/people/pages/LatenessReportPage"));
const TimesheetsPage = lazy(() => import("@/features/people/pages/TimesheetsPage"));
const DailyReportsPage = lazy(() => import("@/features/people/pages/DailyReportsPage"));
const TaskDailyReportsPage = lazy(() => import("@/features/tasks/pages/TaskDailyReportsPage"));
const NotificationsPage = lazy(() => import("@/features/notifications/pages/NotificationsPage"));
import { SettingsLayout } from "@/features/companies/components/SettingsLayout";
const CompanySettingsPage = lazy(() => import("@/features/companies/pages/CompanySettingsPage").then((m) => ({ default: m.CompanySettingsPage })));
const PricingPage = lazy(() => import("@/features/companies/pages/PricingPage").then((m) => ({ default: m.PricingPage })));
const RolesPermissionsPage = lazy(() => import("@/features/companies/pages/RolesPermissionsPage").then((m) => ({ default: m.RolesPermissionsPage })));
const TeamMembersPage = lazy(() => import("@/features/companies/pages/TeamMembersPage").then((m) => ({ default: m.TeamMembersPage })));
import { NotFoundPage } from "@/components/shared/not-found-page";
import { ErrorPage } from "@/components/shared/error-page";
const HomePage = lazy(() => import("@/features/marketing/pages/home-page").then((m) => ({ default: m.HomePage })));
const PortalPickerPage = lazy(() => import("@/features/portals/pages/PortalPickerPage").then((m) => ({ default: m.PortalPickerPage })));
// The PROJECTS activity domain pages load lazily at route level (see the
// lazy-pages module) so they never ship to tenants on another activity.
import {
  ProjectsLayout,
  ProjectsListPage,
  ProjectDetailPage,
  ProjectSettingsPage,
} from "@/features/projects/routes/lazy-pages";
// The FACILITIES_MANAGEMENT activity domain pages load lazily the same way.
import {
  FacilitiesLayout,
  FacilitiesDashboardPage,
  FacilitiesListPage,
  FacilityDetailPage,
  AssetsListPage,
  AssetDetailPage,
  WorkOrdersListPage,
  WorkOrderDetailPage,
  SchedulesPage,
  VendorsPage,
  ReportsPage as FacilitiesReportsPage,
} from "@/features/facilities/routes/lazy-pages";
// The MARKETING_AGENCY activity domain pages load lazily the same way.
import {
  AgencyLayout,
  AgencyDashboardPage,
  CampaignsListPage,
  CampaignDetailPage,
  DeliverablesListPage,
  ContentCalendarPage,
  BriefsPage,
  AgencyReportsPage,
} from "@/features/agency/routes/lazy-pages";
// The REAL_ESTATE_MANAGEMENT activity domain pages load lazily the same way.
import {
  RealEstateLayout,
  RemDashboardPage,
  RemReportsPage,
  PropertiesListPage,
  PropertyDetailPage,
  UnitsListPage,
  UnitDetailPage,
  LeasesListPage,
  LeaseDetailPage,
  RentCollectionsPage,
  DepositsListPage,
  ExpensesListPage,
  InspectionsListPage,
} from "@/features/real-estate/routes/lazy-pages";
// The SCHOOL_MANAGEMENT activity domain pages load lazily the same way.
import {
  SchoolLayout,
  SchoolDashboardPage,
  AcademicYearsPage,
  TermsPage,
  GradesPage,
  SectionsPage,
  SubjectsPage,
  GuardiansPage,
  StudentsPage,
  AttendancePage,
} from "@/features/school/routes/lazy-pages";
// The Custom Business Modules Engine is a SHARED surface (present for every
// activity), so it mounts without an ActivityRouteGuard — its own PortalGuard
// enforces the portal, and each module definition carries its activity binding.
import {
  ModulesLayout,
  ModulesWorkspacePage,
  ModuleRecordsListPage,
  ModuleRecordDetailPage,
  ModuleRecordFormPage,
  ModuleConfigListPage,
  ModuleConfigEditorPage,
} from "@/features/custom-modules/routes/lazy-pages";

/** Route-level Suspense fallback — a loader, never protected content. */
function routeSuspense(node: React.ReactNode) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center" role="status">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      }
    >
      {node}
    </Suspense>
  );
}

/**
 * Reserved route namespaces for activities whose domain pages have not
 * shipped yet. They are generated from the activity registry, so a new
 * domain module automatically claims (and gates) its prefix at login time —
 * direct URLs land on the guard, never on the 404 or an unrelated module.
 */
const RESERVED_DOMAIN_ROUTES = ACTIVITY_ID_LIST.filter((m) => !m.moduleLive).map((m) => ({
  path: `${m.routeBase.replace(/^\//, "")}/*`,
  element: <ActivityRouteGuard />,
}));

// Billing Imports
import { BillingLayout } from "@/features/billing/components/BillingLayout";
const AccountingLandingPage = lazy(() => import("@/features/billing/pages/AccountingLandingPage"));
const BillingDashboardPage = lazy(() => import("@/features/billing/pages/BillingDashboardPage"));
const SettingsPage = lazy(() => import("@/features/billing/pages/SettingsPage"));
const ProductsPage = lazy(() => import("@/features/billing/pages/ProductsPage"));
const ChartOfAccountsPage = lazy(() => import("@/features/billing/pages/ChartOfAccountsPage"));
const ManualJournalsPage = lazy(() => import("@/features/billing/pages/ManualJournalsPage"));
const InvoicesPage = lazy(() => import("@/features/billing/pages/InvoicesPage"));
const CreateInvoicePage = lazy(() => import("@/features/billing/pages/CreateInvoicePage"));
const InvoiceDetailPage = lazy(() => import("@/features/billing/pages/InvoiceDetailPage"));
const BillsPage = lazy(() => import("@/features/billing/pages/BillsPage"));
const CreateBillPage = lazy(() => import("@/features/billing/pages/CreateBillPage"));
const BillDetailPage = lazy(() => import("@/features/billing/pages/BillDetailPage"));
const VouchersPage = lazy(() => import("@/features/billing/pages/VouchersPage"));
const CreateVoucherPage = lazy(() => import("@/features/billing/pages/CreateVoucherPage"));
const VoucherDetailPage = lazy(() => import("@/features/billing/pages/VoucherDetailPage"));
const ReportsPage = lazy(() => import("@/features/billing/pages/ReportsPage"));
const ZakatPage = lazy(() => import("@/features/billing/pages/ZakatPage"));
const CostCentersPage = lazy(() => import("@/features/billing/pages/CostCentersPage"));
const VatReturnPage = lazy(() => import("@/features/billing/pages/VatReturnPage"));
const CreditNotesPage = lazy(() => import("@/features/billing/pages/CreditNotesPage"));
const StatementOfAccountPage = lazy(() => import("@/features/billing/pages/StatementOfAccountPage"));
const BankReconciliationPage = lazy(() => import("@/features/billing/pages/BankReconciliationPage"));
const FixedAssetsPage = lazy(() => import("@/features/billing/pages/FixedAssetsPage"));
const FiscalClosingPage = lazy(() => import("@/features/billing/pages/FiscalClosingPage"));
import { ChatLayout } from "@/features/chat/components/ChatLayout";
const ChatPage = lazy(() => import("@/features/chat/pages/ChatPage").then((m) => ({ default: m.ChatPage })));

export const router = createBrowserRouter([
  {
    path: "/",
    errorElement: <ErrorPage />,
    children: [
      {
        path: "login",
        element: <LoginPage />,
      },
      {
        path: "register",
        element: <RegisterPage />,
      },
      {
        path: "forgot-password",
        element: <ForgotPasswordPage />,
      },
      {
        path: "reset-password",
        element: <ResetPasswordPage />,
      },
      {
        path: "invite/:token",
        element: <AcceptInvitePage />,
      },
      {
        path: "i/:token",
        element: <PublicInvoicePdfPage />,
      },
      {
        // Gate A / F-08 & F-22: public reports are accessed by secure public
        // token only. The legacy tokenless /public/report/:companyId/:reportId
        // path was removed together with its backend endpoint.
        path: "public/report/:token",
        element: <PublicClientReportPage />,
      },
      {
        path: "darrow/*",
        element: <DArrowRedirect />,
      },
      {
        index: true,
        element: <HomePage />,
      },
      {
        element: (
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        ),
        children: [
          {
            // All Platform Control Plane pages render through PlatformLayout so
            // the sidebar + breadcrumb + header history controls are ALWAYS
            // present. Do NOT declare these routes a second time as standalone
            // AppLayout children — a duplicate static route wins the match and
            // renders the page WITHOUT the platform sidebar, trapping the user.
            path: "platform",
            element: (
              <PlatformRoute>
                <PlatformLayout />
              </PlatformRoute>
            ),
            children: [
              { index: true, element: <PlatformAdminDashboardPage /> },
              { path: "companies", element: <PlatformCompaniesPage /> },
              { path: "companies/:companyId", element: <PlatformCompanyDetailPage /> },
              { path: "users", element: <PlatformUsersPage /> },
              { path: "plans", element: <PlatformPlansPage /> },
              { path: "subscriptions", element: <PlatformSubscriptionsPage /> },
              { path: "trials", element: <PlatformTrialsPage /> },
              { path: "invoices", element: <PlatformInvoicesPage /> },
              { path: "usage", element: <PlatformUsagePage /> },
              { path: "modules", element: <PlatformModulesPage /> },
              { path: "company-modules", element: <PlatformCompanyModulesPage /> },
              { path: "overrides", element: <PlatformOverridesPage /> },
              { path: "onboarding", element: <PlatformOnboardingPage /> },
              { path: "health", element: <PlatformHealthPage /> },
              { path: "jobs", element: <PlatformJobsPage /> },
              { path: "notifications", element: <PlatformNotificationsPage /> },
              { path: "staff", element: <PlatformStaffPage /> },
              { path: "roles", element: <PlatformRolesPage /> },
              { path: "sessions", element: <PlatformSessionsPage /> },
              { path: "impersonation", element: <PlatformImpersonationPage /> },
              { path: "audit", element: <PlatformAuditPage /> },
            ],
          },
          {
            path: "apps",
            element: <PortalPickerPage forceChoose />,
          },
          {
            path: "tasks",
            element: <TasksLayout />,
            children: [
              { index: true, element: <TasksDashboardPage /> },
              { path: "work", element: <TasksWorkspacePage /> },
              { path: "work/list", element: <TasksWorkspacePage /> },
              { path: "work/board", element: <Navigate to="/tasks/work" replace /> },
              { path: "list", element: <Navigate to="/tasks/work/list" replace /> },
              { path: "board", element: <Navigate to="/tasks/work" replace /> },
              { path: "sprints", element: <SprintsPage /> },
              { path: "daily-reports", element: <TaskDailyReportsPage /> },
              { path: "meetings", element: <Navigate to="/meetings" replace /> },
              { path: "new", element: <TaskCreatePage /> },
              { path: ":taskId", element: <TaskDetailPage /> },
            ],
          },
          {
            path: "tasks/dashboard",
            element: <Navigate to="/tasks" replace />,
          },
          {
            path: "crm",
            element: <CrmLayout />,
            children: [
              { index: true, element: <CrmDashboardPage /> },
              { path: "leads", element: <LeadsListPage /> },
              { path: "leads/:leadId", element: <LeadDetailPage /> },
              { path: "contacts", element: <ContactsListPage /> },
              { path: "contacts/:contactId", element: <ContactDetailPage /> },
              { path: "deals", element: <DealsPipelinePage /> },
              { path: "deals/:dealId", element: <DealDetailPage /> },
              { path: "tasks", element: <CrmTasksPage /> },
              { path: "quotations", element: <QuotationPage /> },
              { path: "contracts", element: <ContractPage /> },
              { path: "reports", element: <CrmReportsPage /> },
              { path: "client-reports", element: <ClientReportsPage /> },
              { path: "operations", element: <CustomerOperationsDashboard /> },

            ],
          },
          {
            path: "people",
            element: <PeopleLayout />,
            children: [
              { index: true, element: <PeopleDashboardPage /> },
              { path: "leave", element: <LeaveTrackerPage /> },
              { path: "approvals", element: <ApprovalsPage /> },
              { path: "performance", element: <PerformancePage /> },
              { path: "timesheets", element: <TimesheetsPage /> },
              { path: "daily-reports", element: <DailyReportsPage /> },
              { path: "attendance-settings", element: <AttendanceSettingsPage /> },
              { path: "schedules", element: <WorkSchedulesPage /> },
              { path: "lateness-policies", element: <LatenessPoliciesPage /> },
              { path: "deduction-cases", element: <DeductionCasesPage /> },
              { path: "lateness-report", element: <LatenessReportPage /> },
              { path: "team", element: <TeamMembersPage /> },
              { path: "roles", element: <RolesPermissionsPage /> },
              { path: "company-settings", element: <CompanySettingsPage /> },
              { path: "settings", element: <HrSettingsHubPage /> },
              { path: ":id", element: <EmployeeProfilePage /> },
            ],
          },
          {
            path: "settings",
            element: <SettingsLayout />,
            children: [
              { index: true, element: <Navigate to="/settings/company" replace /> },
              { path: "company", element: <CompanySettingsPage /> },
              { path: "pricing", element: <PricingPage /> },
              { path: "team", element: <TeamMembersPage /> },
              { path: "roles", element: <RolesPermissionsPage /> },
            ],
          },
          {
            path: "billing",
            element: <BillingLayout />,
            children: [
              { index: true, element: <AccountingLandingPage /> },
              { path: "overview", element: <BillingDashboardPage /> },
              { path: "reports", element: <ReportsPage /> },
              { path: "invoices", element: <InvoicesPage /> },
              { path: "invoices/new", element: <CreateInvoicePage /> },
              { path: "invoices/:id/edit", element: <CreateInvoicePage /> },
              { path: "invoices/:id", element: <InvoiceDetailPage /> },
              { path: "receipt-vouchers", element: <VouchersPage type="receipt" /> },
              { path: "receipt-vouchers/new", element: <CreateVoucherPage type="receipt" /> },
              { path: "receipt-vouchers/:id", element: <VoucherDetailPage type="receipt" /> },
              { path: "bills", element: <BillsPage /> },
              { path: "bills/new", element: <CreateBillPage /> },
              { path: "bills/:id/edit", element: <CreateBillPage /> },
              { path: "bills/:id", element: <BillDetailPage /> },
              { path: "payment-vouchers", element: <VouchersPage type="disbursement" /> },
              { path: "payment-vouchers/new", element: <CreateVoucherPage type="disbursement" /> },
              { path: "payment-vouchers/:id", element: <VoucherDetailPage type="disbursement" /> },
              { path: "accounts", element: <ChartOfAccountsPage /> },
              { path: "journals", element: <ManualJournalsPage /> },
              { path: "zakat", element: <ZakatPage /> },
              { path: "vat-return", element: <VatReturnPage /> },
              { path: "cost-centers", element: <CostCentersPage /> },
              { path: "credit-notes", element: <CreditNotesPage /> },
              { path: "statement-of-account", element: <StatementOfAccountPage /> },
              { path: "bank-reconciliation", element: <BankReconciliationPage /> },
              { path: "fixed-assets", element: <FixedAssetsPage /> },
              { path: "fiscal-closing", element: <FiscalClosingPage /> },
              { path: "products", element: <ProductsPage /> },
              { path: "settings", element: <SettingsPage /> },
            ],
          },
          {
            path: "chat",
            element: <ChatLayout />,
            children: [
              { index: true, element: <ChatPage /> },
              { path: ":conversationId", element: <ChatPage /> },
            ],
          },
          {
            path: "projects",
            // Activity-aware mount: the guard renders a loader until the
            // tenant's activity configuration resolves, denies the module
            // outright when PROJECTS is not the active activity, and only
            // then renders the (lazy) projects pages.
            element: (
              <ActivityRouteGuard>
                {routeSuspense(<ProjectsLayout />)}
              </ActivityRouteGuard>
            ),
            children: [
              { index: true, element: routeSuspense(<ProjectsListPage scope="all" />) },
              { path: "mine", element: routeSuspense(<ProjectsListPage scope="mine" />) },
              { path: "completed", element: routeSuspense(<ProjectsListPage scope="completed" />) },
              // Stable route ids — the configured display name never changes them.
              { path: "settings", element: routeSuspense(<ProjectSettingsPage />) },
              { path: ":projectId", element: routeSuspense(<ProjectDetailPage />) },
            ],
          },
          {
            path: "facilities",
            // Activity-aware mount (same contract as projects): the guard
            // denies the namespace when FACILITIES_MANAGEMENT is not the
            // tenant's active activity, then renders the lazy facilities pages.
            element: (
              <ActivityRouteGuard>
                {routeSuspense(<FacilitiesLayout />)}
              </ActivityRouteGuard>
            ),
            children: [
              { index: true, element: routeSuspense(<FacilitiesDashboardPage />) },
              { path: "reports", element: routeSuspense(<FacilitiesReportsPage />) },
              { path: "work-orders", element: routeSuspense(<WorkOrdersListPage />) },
              { path: "work-orders/:id", element: routeSuspense(<WorkOrderDetailPage />) },
              { path: "schedules", element: routeSuspense(<SchedulesPage />) },
              { path: "facilities", element: routeSuspense(<FacilitiesListPage />) },
              { path: "facilities/:id", element: routeSuspense(<FacilityDetailPage />) },
              { path: "assets", element: routeSuspense(<AssetsListPage />) },
              { path: "assets/:id", element: routeSuspense(<AssetDetailPage />) },
              { path: "vendors", element: routeSuspense(<VendorsPage />) },
            ],
          },
          {
            path: "agency",
            // Activity-aware mount (same contract as facilities): the guard
            // denies the namespace when MARKETING_AGENCY is not the tenant's
            // active activity, then renders the lazy marketing pages.
            element: (
              <ActivityRouteGuard>
                {routeSuspense(<AgencyLayout />)}
              </ActivityRouteGuard>
            ),
            children: [
              { index: true, element: routeSuspense(<AgencyDashboardPage />) },
              { path: "reports", element: routeSuspense(<AgencyReportsPage />) },
              { path: "campaigns", element: routeSuspense(<CampaignsListPage />) },
              { path: "campaigns/:id", element: routeSuspense(<CampaignDetailPage />) },
              { path: "deliverables", element: routeSuspense(<DeliverablesListPage />) },
              { path: "content", element: routeSuspense(<ContentCalendarPage />) },
              { path: "briefs", element: routeSuspense(<BriefsPage />) },
            ],
          },
          {
            path: "real-estate",
            // Activity-aware mount (same contract as facilities): the guard
            // denies the namespace when REAL_ESTATE_MANAGEMENT is not the
            // tenant's active activity, then renders the lazy REM pages.
            element: (
              <ActivityRouteGuard>
                {routeSuspense(<RealEstateLayout />)}
              </ActivityRouteGuard>
            ),
            children: [
              { index: true, element: routeSuspense(<RemDashboardPage />) },
              { path: "properties", element: routeSuspense(<PropertiesListPage />) },
              { path: "properties/:id", element: routeSuspense(<PropertyDetailPage />) },
              { path: "units", element: routeSuspense(<UnitsListPage />) },
              { path: "units/:id", element: routeSuspense(<UnitDetailPage />) },
              { path: "leases", element: routeSuspense(<LeasesListPage />) },
              { path: "leases/:id", element: routeSuspense(<LeaseDetailPage />) },
              { path: "collections", element: routeSuspense(<RentCollectionsPage />) },
              { path: "deposits", element: routeSuspense(<DepositsListPage />) },
              { path: "expenses", element: routeSuspense(<ExpensesListPage />) },
              { path: "inspections", element: routeSuspense(<InspectionsListPage />) },
              { path: "reports", element: routeSuspense(<RemReportsPage />) },
            ],
          },
          {
            path: "school",
            // Activity-aware mount (same contract as facilities/REM): the guard
            // denies the namespace when SCHOOL_MANAGEMENT is not the tenant's
            // active activity, then renders the lazy School pages.
            element: (
              <ActivityRouteGuard>
                {routeSuspense(<SchoolLayout />)}
              </ActivityRouteGuard>
            ),
            children: [
              { index: true, element: routeSuspense(<SchoolDashboardPage />) },
              { path: "academic-years", element: routeSuspense(<AcademicYearsPage />) },
              { path: "terms", element: routeSuspense(<TermsPage />) },
              { path: "grades", element: routeSuspense(<GradesPage />) },
              { path: "sections", element: routeSuspense(<SectionsPage />) },
              { path: "subjects", element: routeSuspense(<SubjectsPage />) },
              { path: "guardians", element: routeSuspense(<GuardiansPage />) },
              { path: "students", element: routeSuspense(<StudentsPage />) },
              { path: "attendance", element: routeSuspense(<AttendancePage />) },
            ],
          },
          {
            path: "modules",
            // Custom Business Modules Engine — shared across activities (no
            // ActivityRouteGuard). ModulesLayout owns the PortalGuard; each
            // module is scoped to an activity through its own definition.
            element: routeSuspense(<ModulesLayout />),
            children: [
              { index: true, element: routeSuspense(<ModulesWorkspacePage />) },
              { path: "manage", element: routeSuspense(<ModuleConfigListPage />) },
              { path: "manage/new", element: routeSuspense(<ModuleConfigEditorPage />) },
              { path: "manage/:moduleKey", element: routeSuspense(<ModuleConfigEditorPage />) },
              { path: ":moduleKey", element: routeSuspense(<ModuleRecordsListPage />) },
              { path: ":moduleKey/new", element: routeSuspense(<ModuleRecordFormPage />) },
              { path: ":moduleKey/:recordId", element: routeSuspense(<ModuleRecordDetailPage />) },
              { path: ":moduleKey/:recordId/edit", element: routeSuspense(<ModuleRecordFormPage />) },
            ],
          },
          // Inactive-activity namespaces (registry-generated).
          ...RESERVED_DOMAIN_ROUTES,
          {
            // Meetings are open to every signed-in user, so they sit outside
            // the portal guards.
            path: "meetings",
            element: <MeetingsPage />,
          },
          {
            path: "seed",
            element: <SeedPage />,
          },
          {
            path: "profile",
            element: <ProfilePage />,
          },
          {
            path: "notifications",
            element: <NotificationsPage />,
          },
          {
            path: "*",
            element: <NotFoundPage />,
          },
        ],
      },
    ],
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);
