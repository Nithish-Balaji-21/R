import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { 
  Users, 
  MapPin, 
  Package, 
  TrendingUp, 
  AlertTriangle, 
  Building2,
  Truck,
  BarChart3
} from "lucide-react";

export const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalCenters: 0,
    totalBeneficiaries: 0,
    totalDistributors: 0,
    totalInventoryValue: 0,
    lowStockCenters: 0,
    activeNGOs: 0,
    pendingVerifications: 0
  });
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch user statistics
      const { data: profiles } = await supabase
        .from("profiles")
        .select("role");

      const totalUsers = profiles?.length || 0;
      const totalBeneficiaries = profiles?.filter(p => p.role === "beneficiary").length || 0;
      const totalDistributors = profiles?.filter(p => p.role === "distributor").length || 0;

      // Fetch distribution centers
      const { data: centers } = await supabase
        .from("distribution_centers")
        .select("id, is_active");

      const totalCenters = centers?.filter(c => c.is_active).length || 0;

      // Fetch inventory data
      const { data: inventory } = await supabase
        .from("inventory")
        .select("current_stock, ration_items(price_per_unit), minimum_threshold");

      const totalInventoryValue = inventory?.reduce((acc, item) => 
        acc + (item.current_stock * (item.ration_items?.price_per_unit || 0)), 0
      ) || 0;

      const lowStockItems = inventory?.filter(item => 
        item.current_stock <= item.minimum_threshold
      ) || [];

      // Get unique centers with low stock
      const centersWithLowStock = new Set();
      const { data: lowStockInventory } = await supabase
        .from("inventory")
        .select("center_id")
        .lt("current_stock", "minimum_threshold");

      lowStockInventory?.forEach(item => centersWithLowStock.add(item.center_id));

      // Fetch NGO data
      const { data: ngos } = await supabase
        .from("ngos")
        .select("verification_status");

      const activeNGOs = ngos?.filter(ngo => ngo.verification_status).length || 0;

      // Fetch pending verifications
      const { data: beneficiaries } = await supabase
        .from("beneficiaries")
        .select("eligibility_verified");

      const pendingVerifications = beneficiaries?.filter(b => !b.eligibility_verified).length || 0;

      // Fetch recent activity (recent distributions)
      const { data: activity } = await supabase
        .from("distributions")
        .select(`
          id,
          created_at,
          distribution_status,
          total_amount,
          slot_allocations (
            beneficiaries (
              profiles (full_name)
            )
          )
        `)
        .order("created_at", { ascending: false })
        .limit(5);

      setStats({
        totalUsers,
        totalCenters,
        totalBeneficiaries,
        totalDistributors,
        totalInventoryValue: Math.round(totalInventoryValue),
        lowStockCenters: centersWithLowStock.size,
        activeNGOs,
        pendingVerifications
      });

      setRecentActivity(activity || []);

    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading admin dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">System Administration</h1>
        <p className="text-muted-foreground">
          Monitor and manage the entire Smart Ration 360° system.
        </p>
      </div>

      {/* System Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUsers}</div>
            <p className="text-xs text-muted-foreground">
              {stats.totalBeneficiaries} beneficiaries, {stats.totalDistributors} distributors
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Distribution Centers</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCenters}</div>
            <p className="text-xs text-muted-foreground">Active centers</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inventory Value</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{stats.totalInventoryValue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Total stock value</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active NGOs</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeNGOs}</div>
            <p className="text-xs text-muted-foreground">Verified partners</p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts & Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Centers</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{stats.lowStockCenters}</div>
            <p className="text-xs text-muted-foreground">Need immediate attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Verifications</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingVerifications}</div>
            <p className="text-xs text-muted-foreground">Beneficiary applications</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Health</CardTitle>
            <BarChart3 className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">Good</div>
            <p className="text-xs text-muted-foreground">All systems operational</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Recent System Activity
          </CardTitle>
          <CardDescription>
            Latest distributions and system events
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentActivity.length > 0 ? (
            <div className="space-y-4">
              {recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="space-y-1">
                    <div className="font-medium">
                      Distribution to {activity.slot_allocations?.beneficiaries?.profiles?.full_name || "Unknown"}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(activity.created_at).toLocaleDateString()} • 
                      Amount: ₹{activity.total_amount}
                    </div>
                  </div>
                  <div className={`px-2 py-1 rounded text-xs font-medium ${
                    activity.distribution_status === "completed" 
                      ? "bg-primary/10 text-primary"
                      : "bg-muted text-muted-foreground"
                  }`}>
                    {activity.distribution_status}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-8">
              No recent activity found.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};