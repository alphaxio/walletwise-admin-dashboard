import DashboardLayout from "@/components/templates/DashboardLayout/DashboardLayout";
import DepositChargeCard from "@/components/DepositChargeCard";
import EmergencyLockCard from "@/components/EmergencyLockCard";
import ChangePasswordWrapper from "@/features/auth/components/ChangePasswordWrapper/ChangePasswordWrapper";

const ChangePasswordPage = () => {
  return (
    <DashboardLayout title="Security">
      <EmergencyLockCard />
      <DepositChargeCard />
      <ChangePasswordWrapper />
    </DashboardLayout>
  );
};

export default ChangePasswordPage;
