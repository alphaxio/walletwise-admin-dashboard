// import OverviewWrapper from "@/components/organisms/OverviewWrapper/OverviewWrapper";
import DashboardLayout from "@/components/templates/DashboardLayout/DashboardLayout";
import OverviewV2 from "@/features/overview-v2/OverviewV2";

const OverviewPage = () => {
  return (
    <DashboardLayout title="Overview">
      {/* Original overview retained: <OverviewWrapper /> */}
      <OverviewV2 />
    </DashboardLayout>
  );
};

export default OverviewPage;
