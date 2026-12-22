import PageTitle from "@/components/atoms/PageTitle/PageTitle";
import DepositChargeCard from "@/components/DepositChargeCard";
import { ProtectedPage } from "@/components/ProtectedPage";
import DashboardLayout from "@/components/templates/DashboardLayout/DashboardLayout";
import DepositCharges from "@/features/finance/components/Charges/DepositCharges";
import { ADMIN_ROLE } from "@/lib/helpers/isAdminRole";

// Open to the Admin role only. No role holds the "charges.admin_only" permission, so
// nobody gets in through permissions. The server checks the role as well.
export default function ChargesPage() {
  return (
    <ProtectedPage requiredPermissions={["charges.admin_only"]} allowedRoles={[ADMIN_ROLE]}>
      <DashboardLayout title="Charges">
        <div className="space-y-6">
          <PageTitle
            title="Charges"
            description="Choose what users pay on deposits, and see how much WalletWise covers for them."
          />
          <DepositChargeCard />
          <DepositCharges />
        </div>
      </DashboardLayout>
    </ProtectedPage>
  );
}
