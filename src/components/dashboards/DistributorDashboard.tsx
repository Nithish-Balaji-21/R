import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Package, Users, Calendar, AlertTriangle, TrendingUp, Clock } from "lucide-react";

export const DistributorDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalInventory: 0,
    lowStockItems: 0,
    todaysDistributions: 0,
    pendingSlots: 0,
    totalBeneficiaries: 0
  });
  const [lowStockItems, setLowStockItems] = useState<any[]>([]);
  const [todaysSlots, setTodaysSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      // Get distributor's center
      const { data: center } = await supabase
        .from("distribution_centers")
        .select("id")
        .eq("manager_id", user?.id)
        .maybeSingle();

      if (!center) {
        setLoading(false);
        return;
      }

      // Fetch inventory stats
      const { data: inventory } = await supabase
        .from("inventory")
        .select(`
          current_stock,
          minimum_threshold,
          ration_items (name, category)
        `)
        .eq("center_id", center.id);

      const totalItems = inventory?.length || 0;
      const lowStock = inventory?.filter(item => 
        item.current_stock <= item.minimum_threshold
      ) || [];

      // Fetch today's slots
      const today = new Date().toISOString().split('T')[0];
      const { data: slots } = await supabase
        .from("slot_allocations")
        .select(`
          *,
          beneficiaries (
            ration_card_number,
            profiles (full_name)
          )
        `)
        .eq("center_id", center.id)
        .eq("allocation_date", today);

      // Fetch distribution stats
      const { data: distributions } = await supabase
        .from("distributions")
        .select("id, distribution_status")
        .gte("created_at", new Date().toISOString().split('T')[0]);

      // Fetch total beneficiaries
      const { count: beneficiariesCount } = await supabase
        .from("beneficiaries")
        .select("*", { count: "exact", head: true })
        .eq("preferred_center_id", center.id);

      setStats({
        totalInventory: totalItems,
        lowStockItems: lowStock.length,
        todaysDistributions: distributions?.length || 0,
        pendingSlots: slots?.filter(s => s.status === "allocated").length || 0,
        totalBeneficiaries: beneficiariesCount || 0
      });

      setLowStockItems(lowStock.slice(0, 5));
      setTodaysSlots(slots?.slice(0, 10) || []);

    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading distributor dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Distribution Center Dashboard</h1>
        <p className="text-muted-foreground">
          Manage inventory, distributions, and beneficiaries efficiently.
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Inventory</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalInventory}</div>
            <p className="text-xs text-muted-foreground">Active items</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{stats.lowStockItems}</div>
            <p className="text-xs text-muted-foreground">Items need restocking</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Distributions</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.todaysDistributions}</div>
            <p className="text-xs text-muted-foreground">Completed today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Slots</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingSlots}</div>
            <p className="text-xs text-muted-foreground">Awaiting confirmation</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Beneficiaries</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalBeneficiaries}</div>
            <p className="text-xs text-muted-foreground">Registered users</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Low Stock Alerts
            </CardTitle>
            <CardDescription>
              Items that need immediate restocking
            </CardDescription>
          </CardHeader>
          <CardContent>
            {lowStockItems.length > 0 ? (
              <div className="space-y-3">
                {lowStockItems.map((item, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <div className="font-medium">{item.ration_items?.name}</div>
                      <div className="text-sm text-muted-foreground">
                        Category: {item.ration_items?.category}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-destructive">
                        {item.current_stock} / {item.minimum_threshold}
                      </div>
                      <Badge variant="destructive" className="text-xs">
                        Low Stock
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-4">
                All items are well-stocked!
              </p>
            )}
          </CardContent>
        </Card>

        {/* Today's Slots */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Today's Distribution Slots
            </CardTitle>
            <CardDescription>
              Scheduled distributions for today
            </CardDescription>
          </CardHeader>
          <CardContent>
            {todaysSlots.length > 0 ? (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {todaysSlots.map((slot) => (
                  <div key={slot.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <div className="font-medium">
                        {slot.beneficiaries?.profiles?.full_name || "Unknown"}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Card: {slot.beneficiaries?.ration_card_number}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Time: {slot.time_slot}
                      </div>
                    </div>
                    <Badge variant={
                      slot.status === "confirmed" ? "default" :
                      slot.status === "collected" ? "secondary" :
                      "outline"
                    }>
                      {slot.status}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-4">
                No slots scheduled for today.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};