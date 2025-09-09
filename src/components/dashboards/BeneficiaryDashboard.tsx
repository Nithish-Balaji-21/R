import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Calendar, Package, Clock, MapPin, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export const BeneficiaryDashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [beneficiaryData, setBeneficiaryData] = useState<any>(null);
  const [upcomingSlots, setUpcomingSlots] = useState<any[]>([]);
  const [recentDistributions, setRecentDistributions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchBeneficiaryData();
      fetchUpcomingSlots();
      fetchRecentDistributions();
    }
  }, [user]);

  const fetchBeneficiaryData = async () => {
    try {
      const { data, error } = await supabase
        .from("beneficiaries")
        .select(`
          *,
          distribution_centers (name, address)
        `)
        .eq("user_id", user?.id)
        .maybeSingle();

      if (error) throw error;
      setBeneficiaryData(data);
    } catch (error: any) {
      console.error("Error fetching beneficiary data:", error);
      toast({
        title: "Error",
        description: "Failed to load your profile. Please complete your registration.",
        variant: "destructive"
      });
    }
  };

  const fetchUpcomingSlots = async () => {
    if (!beneficiaryData?.id) return;

    try {
      const { data, error } = await supabase
        .from("slot_allocations")
        .select(`
          *,
          distribution_centers (name, address)
        `)
        .eq("beneficiary_id", beneficiaryData.id)
        .gte("allocation_date", new Date().toISOString().split('T')[0])
        .order("allocation_date", { ascending: true })
        .limit(5);

      if (error) throw error;
      setUpcomingSlots(data || []);
    } catch (error: any) {
      console.error("Error fetching slots:", error);
    }
  };

  const fetchRecentDistributions = async () => {
    if (!beneficiaryData?.id) return;

    try {
      const { data, error } = await supabase
        .from("distributions")
        .select(`
          *,
          slot_allocations!inner (
            beneficiary_id,
            distribution_centers (name)
          )
        `)
        .eq("slot_allocations.beneficiary_id", beneficiaryData.id)
        .order("created_at", { ascending: false })
        .limit(5);

      if (error) throw error;
      setRecentDistributions(data || []);
    } catch (error: any) {
      console.error("Error fetching distributions:", error);
    } finally {
      setLoading(false);
    }
  };

  const confirmSlot = async (slotId: string) => {
    try {
      const { error } = await supabase
        .from("slot_allocations")
        .update({ 
          status: "confirmed",
          confirmed_at: new Date().toISOString()
        })
        .eq("id", slotId);

      if (error) throw error;

      toast({
        title: "Slot Confirmed",
        description: "Your slot has been confirmed successfully."
      });

      fetchUpcomingSlots();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to confirm slot.",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return <div>Loading your dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Welcome Back!</h1>
        <p className="text-muted-foreground">
          Manage your ration allocations and track your distributions.
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ration Card</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {beneficiaryData?.ration_card_number || "Not Registered"}
            </div>
            <p className="text-xs text-muted-foreground">
              Family Size: {beneficiaryData?.family_size || "N/A"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming Slots</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{upcomingSlots.length}</div>
            <p className="text-xs text-muted-foreground">
              Allocated this month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Verification Status</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              <Badge variant={beneficiaryData?.eligibility_verified ? "default" : "secondary"}>
                {beneficiaryData?.eligibility_verified ? "Verified" : "Pending"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Slots */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Upcoming Slots
          </CardTitle>
          <CardDescription>
            Your allocated distribution slots
          </CardDescription>
        </CardHeader>
        <CardContent>
          {upcomingSlots.length > 0 ? (
            <div className="space-y-4">
              {upcomingSlots.map((slot) => (
                <div key={slot.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">
                        {new Date(slot.allocation_date).toLocaleDateString()} at {slot.time_slot}
                      </span>
                      <Badge variant={slot.status === "confirmed" ? "default" : "secondary"}>
                        {slot.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      {slot.distribution_centers?.name}
                    </div>
                  </div>
                  {slot.status === "allocated" && (
                    <Button onClick={() => confirmSlot(slot.id)} size="sm">
                      Confirm Slot
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-8">
              No upcoming slots allocated. Slots are automatically allocated based on availability.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Recent Distributions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Recent Distributions
          </CardTitle>
          <CardDescription>
            Your recent ration collections
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentDistributions.length > 0 ? (
            <div className="space-y-4">
              {recentDistributions.map((distribution) => (
                <div key={distribution.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="space-y-1">
                    <div className="font-medium">
                      Distribution #{distribution.id.slice(0, 8)}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(distribution.created_at).toLocaleDateString()}
                    </div>
                    <div className="text-sm">
                      Amount: ₹{distribution.total_amount}
                    </div>
                  </div>
                  <Badge variant={distribution.distribution_status === "completed" ? "default" : "secondary"}>
                    {distribution.distribution_status}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-8">
              No recent distributions found.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};