import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Slider } from "@/components/ui/slider";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/use-toast";
// TODO: Update to use new MongoDB API instead of Supabase
// import { supabase } from "@/integrations/supabase/client";
import { apiClient } from "@/services/api";
import { 
  Globe, Brain, Recycle, CheckCircle, Award, Settings, Map, BarChart3, TrendingUp, Activity, Zap, Shield, Users, Package, AlertTriangle, Cloud, Thermometer, Droplets, Wheat, Calendar, Target, Coins, Eye, FileText, Lock, Database, Wifi, MapPin, Truck, Clock, PieChart, LineChart
} from "lucide-react";

interface DistributionCenter {
  id: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
  manager_name?: string;
  shop_status: 'open' | 'closed';
  total_beneficiaries?: number;
  daily_capacity: number | null;
  current_stock_level?: number;
  fraud_risk_score?: number;
  green_rating: string | null;
  last_updated?: string;
}

interface DemandPrediction {
  id: string;
  center_id: string;
  item_name?: string;
  predicted_demand: number;
  confidence_level: number;
  weather_factor: number | null;
  crop_season_factor: number | null;
  historical_trend: number | null;
  prediction_date: string;
}

interface GreenCredit {
  id: string;
  center_id: string;
  center_name?: string;
  credit_type: string;
  credits_earned: number;
  co2_saved_kg: number;
  activity_description: string;
  created_at: string;
}

interface PolicyRule {
  id: string;
  policy_name: string;
  rule_type: string;
  rule_description?: string;
  is_active: boolean;
  priority?: number;
  last_updated?: string;
}

interface DashboardStats {
  totalCenters: number;
  activeCenters: number;
  totalBeneficiaries: number;
  todayDistributions: number;
  avgGreenRating: number;
  totalGreenCredits: number;
  systemEfficiency: number;
  fraudAlertsToday: number;
}

export const AdminDashboard_Complete = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [centers, setCenters] = useState<DistributionCenter[]>([]);
  const [demandPredictions, setDemandPredictions] = useState<DemandPrediction[]>([]);
  const [greenCredits, setGreenCredits] = useState<GreenCredit[]>([]);
  const [policyRules, setPolicyRules] = useState<PolicyRule[]>([]);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
    totalCenters: 0,
    activeCenters: 0,
    totalBeneficiaries: 0,
    todayDistributions: 0,
    avgGreenRating: 0,
    totalGreenCredits: 0,
    systemEfficiency: 85,
    fraudAlertsToday: 0
  });
  
  const [loading, setLoading] = useState(true);
  const [showPolicyManager, setShowPolicyManager] = useState(false);
  const [weatherData, setWeatherData] = useState<any>(null);
  
  const [newPolicy, setNewPolicy] = useState({
    policy_name: '',
    rule_type: 'allocation',
    rule_description: '',
    priority: 1,
    is_active: true
  });

  useEffect(() => {
    fetchDashboardData();
    
    // Set up real-time updates
    const interval = setInterval(() => {
      fetchDashboardStats();
    }, 30000); // Update every 30 seconds
    
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchDistributionCenters(),
        fetchDemandPredictions(),
        fetchGreenCredits(),
        fetchPolicyRules(),
        fetchDashboardStats()
      ]);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast({
        title: "Error",
        description: "Failed to load dashboard data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchDistributionCenters = async () => {
    try {
      const { data, error } = await supabase
        .from('distribution_centers')
        .select(`
          *,
          profiles:manager_id(full_name)
        `);
      
      if (error) throw error;
      
      const centersWithManagerNames = data?.map(center => ({
        ...center,
        manager_name: center.profiles?.full_name || 'N/A'
      })) || [];
      
      setCenters(centersWithManagerNames);
    } catch (error) {
      console.error('Error fetching centers:', error);
    }
  };

  const fetchDemandPredictions = async () => {
    try {
      const { data, error } = await supabase
        .from('demand_predictions')
        .select(`
          *,
          ration_items(name)
        `)
        .order('prediction_date', { ascending: true })
        .limit(50);
      
      if (error) throw error;
      
      const predictionsWithItemNames = data?.map(prediction => ({
        ...prediction,
        item_name: prediction.ration_items?.name || 'Unknown Item'
      })) || [];
      
      setDemandPredictions(predictionsWithItemNames);
    } catch (error) {
      console.error('Error fetching demand predictions:', error);
    }
  };

  const fetchGreenCredits = async () => {
    try {
      const { data, error } = await supabase
        .from('green_credits')
        .select(`
          *,
          distribution_centers(name)
        `)
        .order('created_at', { ascending: false })
        .limit(50);
      
      if (error) throw error;
      
      const creditsWithCenterNames = data?.map(credit => ({
        ...credit,
        center_name: credit.distribution_centers?.name || 'Unknown Center'
      })) || [];
      
      setGreenCredits(creditsWithCenterNames);
    } catch (error) {
      console.error('Error fetching green credits:', error);
    }
  };

  const fetchPolicyRules = async () => {
    try {
      const { data, error } = await supabase
        .from('policy_rules')
        .select('*')
        .order('priority', { ascending: true });
      
      if (error) throw error;
      setPolicyRules(data || []);
    } catch (error) {
      console.error('Error fetching policy rules:', error);
    }
  };

  const fetchDashboardStats = async () => {
    try {
      // Fetch center statistics
      const { data: centerStats } = await supabase
        .from('distribution_centers')
        .select('id, shop_status, green_rating, fraud_risk_score');
      
      // Fetch beneficiary count
      const { count: beneficiaryCount } = await supabase
        .from('beneficiaries')
        .select('*', { count: 'exact' });
      
      // Fetch today's bookings
      const today = new Date().toISOString().split('T')[0];
      const { count: todayBookings } = await supabase
        .from('slot_booking_requests')
        .select('*', { count: 'exact' })
        .eq('request_date', today);
      
      // Fetch green credits total
      const { data: greenCreditsSum } = await supabase
        .from('green_credits')
        .select('credits_earned');
      
      const totalCenters = centerStats?.length || 0;
      const activeCenters = centerStats?.filter(c => c.shop_status === 'open').length || 0;
      const avgGreenRating = centerStats?.length 
        ? centerStats.reduce((acc, c) => acc + (c.green_rating === 'A+' ? 5 : c.green_rating === 'A' ? 4 : c.green_rating === 'B+' ? 3 : c.green_rating === 'B' ? 2 : 1), 0) / centerStats.length 
        : 0;
      const totalGreenCredits = greenCreditsSum?.reduce((acc, g) => acc + g.credits_earned, 0) || 0;
      const fraudAlertsToday = centerStats?.filter(c => (c.fraud_risk_score || 0) > 50).length || 0;
      
      setDashboardStats({
        totalCenters,
        activeCenters,
        totalBeneficiaries: beneficiaryCount || 0,
        todayDistributions: todayBookings || 0,
        avgGreenRating,
        totalGreenCredits,
        systemEfficiency: Math.min(95, 80 + (activeCenters / totalCenters) * 15),
        fraudAlertsToday
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    }
  };

  const generateAIPredictions = async () => {
    try {
      // Simulate AI processing delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Generate mock weather data
      const mockWeatherData = {
        temperature: 25 + Math.random() * 10,
        humidity: 60 + Math.random() * 20,
        rainfall: Math.random() * 10,
        forecast: 'Partly cloudy with light rain expected'
      };
      setWeatherData(mockWeatherData);
      
      // Generate new predictions for next 7 days
      const predictions = centers.flatMap(center => 
        ['Rice', 'Wheat', 'Dal'].map(item => ({
          id: `pred_${center.id}_${item}_${Date.now()}`,
          center_id: center.id,
          item_name: item,
          predicted_demand: 100 + Math.random() * 200,
          confidence_level: 70 + Math.random() * 25,
          weather_factor: (Math.random() - 0.5) * 0.2,
          crop_season_factor: (Math.random() - 0.5) * 0.3,
          historical_trend: (Math.random() - 0.5) * 0.25,
          prediction_date: new Date().toISOString().split('T')[0]
        }))
      );
      
      setDemandPredictions(prev => [...predictions, ...prev.slice(0, 20)]);
      
      toast({
        title: "AI Predictions Generated",
        description: `Generated ${predictions.length} new demand predictions`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate AI predictions",
        variant: "destructive"
      });
    }
  };

  const createPolicyRule = async () => {
    try {
      const { error } = await supabase.from('policy_rules').insert({
        ...newPolicy
      });
      
      if (error) throw error;
      
      setShowPolicyManager(false);
      fetchPolicyRules();
      
      toast({
        title: "Policy Created",
        description: "New policy rule has been created successfully",
      });
    } catch (error) {
      toast({
        title: "Error", 
        description: "Failed to create policy rule",
        variant: "destructive"
      });
    }
  };

  const togglePolicyStatus = async (policyId: string, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from('policy_rules')
        .update({ is_active: !isActive })
        .eq('id', policyId);
      
      if (error) throw error;
      
      fetchPolicyRules();
      toast({
        title: "Policy Updated",
        description: `Policy ${!isActive ? 'activated' : 'deactivated'} successfully`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update policy status",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Activity className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Smart Ration 360° Admin Dashboard</h1>
          <p className="text-muted-foreground">Comprehensive system monitoring and management</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={generateAIPredictions} className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            Generate AI Predictions
          </Button>
          <Dialog open={showPolicyManager} onOpenChange={setShowPolicyManager}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Policy Manager
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New Policy Rule</DialogTitle>
                <DialogDescription>
                  Define automated rules for the Smart Ration system
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="policy-name">Policy Name</Label>
                  <Input 
                    id="policy-name"
                    value={newPolicy.policy_name}
                    onChange={(e) => setNewPolicy({...newPolicy, policy_name: e.target.value})}
                    placeholder="Enter policy name"
                  />
                </div>
                <div>
                  <Label htmlFor="rule-type">Rule Type</Label>
                  <Select 
                    value={newPolicy.rule_type} 
                    onValueChange={(value) => setNewPolicy({...newPolicy, rule_type: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="allocation">Allocation Rule</SelectItem>
                      <SelectItem value="inventory">Inventory Rule</SelectItem>
                      <SelectItem value="rewards">Rewards Rule</SelectItem>
                      <SelectItem value="security">Security Rule</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea 
                    id="description"
                    value={newPolicy.rule_description}
                    onChange={(e) => setNewPolicy({...newPolicy, rule_description: e.target.value})}
                    placeholder="Describe what this policy does"
                  />
                </div>
                <div>
                  <Label htmlFor="priority">Priority (1-10)</Label>
                  <Slider
                    value={[newPolicy.priority]}
                    onValueChange={(value) => setNewPolicy({...newPolicy, priority: value[0]})}
                    max={10}
                    min={1}
                    step={1}
                    className="w-full"
                  />
                  <div className="text-sm text-muted-foreground mt-1">
                    Current priority: {newPolicy.priority}
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch 
                    checked={newPolicy.is_active}
                    onCheckedChange={(checked) => setNewPolicy({...newPolicy, is_active: checked})}
                  />
                  <Label>Active immediately</Label>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowPolicyManager(false)}>
                    Cancel
                  </Button>
                  <Button onClick={createPolicyRule}>
                    Create Policy
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Centers</p>
                <div className="text-2xl font-bold">{dashboardStats.totalCenters}</div>
                <p className="text-xs text-muted-foreground">
                  {dashboardStats.activeCenters} active
                </p>
              </div>
              <MapPin className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Beneficiaries</p>
                <div className="text-2xl font-bold">{dashboardStats.totalBeneficiaries}</div>
                <p className="text-xs text-muted-foreground">Registered users</p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Today's Distributions</p>
                <div className="text-2xl font-bold">{dashboardStats.todayDistributions}</div>
                <p className="text-xs text-muted-foreground">Completed bookings</p>
              </div>
              <Package className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">System Efficiency</p>
                <div className="text-2xl font-bold">{dashboardStats.systemEfficiency.toFixed(1)}%</div>
                <p className="text-xs text-muted-foreground">Overall performance</p>
              </div>
              <TrendingUp className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Dashboard Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="centers">Centers</TabsTrigger>
          <TabsTrigger value="predictions">AI Predictions</TabsTrigger>
          <TabsTrigger value="policies">Policies</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Weather Integration */}
            {weatherData && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Cloud className="h-5 w-5" />
                    Weather Impact Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center gap-2">
                        <Thermometer className="h-4 w-4 text-red-500" />
                        <span className="text-sm">Temperature: {weatherData.temperature.toFixed(1)}°C</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Droplets className="h-4 w-4 text-blue-500" />
                        <span className="text-sm">Humidity: {weatherData.humidity.toFixed(1)}%</span>
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {weatherData.forecast}
                    </div>
                    <Alert>
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        Weather conditions may affect demand for Rice (+12%) and Dal (-5%)
                      </AlertDescription>
                    </Alert>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* System Health */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  System Health
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>Overall System</span>
                      <span>{dashboardStats.systemEfficiency.toFixed(1)}%</span>
                    </div>
                    <Progress value={dashboardStats.systemEfficiency} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>Active Centers</span>
                      <span>{((dashboardStats.activeCenters / dashboardStats.totalCenters) * 100).toFixed(1)}%</span>
                    </div>
                    <Progress value={(dashboardStats.activeCenters / dashboardStats.totalCenters) * 100} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>Green Score</span>
                      <span>{((dashboardStats.avgGreenRating / 5) * 100).toFixed(1)}%</span>
                    </div>
                    <Progress value={(dashboardStats.avgGreenRating / 5) * 100} className="h-2" />
                  </div>
                  
                  {dashboardStats.fraudAlertsToday > 0 && (
                    <Alert>
                      <Shield className="h-4 w-4" />
                      <AlertDescription>
                        {dashboardStats.fraudAlertsToday} fraud alerts detected today
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="centers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Distribution Centers</CardTitle>
              <CardDescription>
                Monitor and manage all distribution centers across the network
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Manager</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Capacity</TableHead>
                    <TableHead>Green Rating</TableHead>
                    <TableHead>Fraud Score</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {centers.map((center) => (
                    <TableRow key={center.id}>
                      <TableCell className="font-medium">{center.name}</TableCell>
                      <TableCell>{center.manager_name}</TableCell>
                      <TableCell>
                        <Badge variant={center.shop_status === 'open' ? 'default' : 'secondary'}>
                          {center.shop_status}
                        </Badge>
                      </TableCell>
                      <TableCell>{center.daily_capacity || 'N/A'}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{center.green_rating || 'N/A'}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          (center.fraud_risk_score || 0) > 50 ? 'destructive' : 
                          (center.fraud_risk_score || 0) > 30 ? 'default' : 'secondary'
                        }>
                          {center.fraud_risk_score?.toFixed(1) || '0'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-1" />
                          View Details
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="predictions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5" />
                AI Demand Predictions
              </CardTitle>
              <CardDescription>
                Machine learning-powered demand forecasting and inventory optimization
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Predicted Demand</TableHead>
                    <TableHead>Confidence</TableHead>
                    <TableHead>Weather Factor</TableHead>
                    <TableHead>Trend</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {demandPredictions.slice(0, 10).map((prediction) => (
                    <TableRow key={prediction.id}>
                      <TableCell>{new Date(prediction.prediction_date).toLocaleDateString()}</TableCell>
                      <TableCell>{prediction.item_name}</TableCell>
                      <TableCell>{prediction.predicted_demand.toFixed(1)} kg</TableCell>
                      <TableCell>
                        <Badge variant={
                          prediction.confidence_level > 80 ? 'default' : 
                          prediction.confidence_level > 60 ? 'secondary' : 'outline'
                        }>
                          {prediction.confidence_level.toFixed(1)}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {prediction.weather_factor ? 
                          (prediction.weather_factor > 0 ? '+' : '') + (prediction.weather_factor * 100).toFixed(1) + '%' : 
                          'N/A'
                        }
                      </TableCell>
                      <TableCell>
                        {prediction.historical_trend ? 
                          (prediction.historical_trend > 0 ? '↗' : prediction.historical_trend < 0 ? '↘' : '→') : 
                          '→'
                        }
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="policies" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Active Policy Rules</CardTitle>
              <CardDescription>
                Manage automated rules and policies for the Smart Ration system
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Policy Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {policyRules.map((policy) => (
                    <TableRow key={policy.id}>
                      <TableCell className="font-medium">{policy.policy_name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{policy.rule_type}</Badge>
                      </TableCell>
                      <TableCell>{policy.rule_description}</TableCell>
                      <TableCell>
                        <Badge variant={(policy.priority || 0) <= 3 ? 'default' : 'secondary'}>
                          {policy.priority || 0}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Switch 
                          checked={policy.is_active}
                          onCheckedChange={() => togglePolicyStatus(policy.id, policy.is_active)}
                        />
                      </TableCell>
                      <TableCell>
                        <Button variant="outline" size="sm">
                          <Settings className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
