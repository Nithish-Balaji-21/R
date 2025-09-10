import { useAuth } from "@/hooks/useAuth";
import { BeneficiaryDashboard_Complete } from "@/components/dashboards/BeneficiaryDashboard_Complete";
import { DistributorDashboard_Complete } from "@/components/dashboards/DistributorDashboard_Complete";
import { AdminDashboard_Complete } from "@/components/dashboards/AdminDashboard_Complete";
import { Navigation } from "@/components/Navigation";

export default function Dashboard() {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-lg">Loading dashboard...</div>
      </div>
    );
  }

  const renderDashboard = () => {
    switch (profile?.role) {
      case "beneficiary":
        return <BeneficiaryDashboard_Complete />;
      case "distributor":
        return <DistributorDashboard_Complete />;
      case "admin":
        return <AdminDashboard_Complete />;
      default:
        return (
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-4">Welcome to Smart Ration 360°</h2>
            <p className="text-muted-foreground">Your account is being set up. Please contact support if this persists.</p>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {renderDashboard()}
      </main>
    </div>
  );
}