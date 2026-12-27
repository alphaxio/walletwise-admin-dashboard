import PageTitle from "@/components/atoms/PageTitle/PageTitle";
import { ProtectedPage } from "@/components/ProtectedPage";
import DashboardLayout from "@/components/templates/DashboardLayout/DashboardLayout";
import Ledger from "@/features/finance/components/Ledger/Ledger";
import { ADMIN_ROLE } from "@/lib/helpers/isAdminRole";

// Open to the Admin role only. No role holds the "ledger.admin_only" permission, so
// nobody gets in through permissions. The server checks the role as well.
export default function LedgerPage() {
  return (
    <ProtectedPage requiredPermissions={["ledger.admin_only"]} allowedRoles={[ADMIN_ROLE]}>
      <DashboardLayout title="Ledger">
        <div className="space-y-6">
          <PageTitle title="Ledger" description="Follow the money of every transaction, step by step." />
          <Ledger />
        </div>
      </DashboardLayout>
    </ProtectedPage>
  );
}
