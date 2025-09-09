import { useAuth } from "@/hooks/useAuth";
import { BeneficiaryDashboard } from "@/components/dashboards/BeneficiaryDashboard";
import { DistributorDashboard } from "@/components/dashboards/DistributorDashboard";
import { AdminDashboard } from "@/components/dashboards/AdminDashboard";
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
        return <BeneficiaryDashboard />;
      case "distributor":
        return <DistributorDashboard />;
      case "admin":
        return <AdminDashboard />;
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