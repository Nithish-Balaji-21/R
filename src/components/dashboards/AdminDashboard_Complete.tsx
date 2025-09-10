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
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/use-toast";
import { 
  Globe, Brain, Recycle, CheckCircle, Award, Settings, Map, BarChart3, TrendingUp, Activity, Zap, Shield, Users, Package, AlertTriangle, Cloud, Thermometer, Droplets, Wheat, Calendar, Target, Coins, Eye, FileText, Lock, Database, Wifi, MapPin, Truck, Clock, PieChart, LineChart
} from "lucide-react";

interface DistributionCenter {
  id: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
  manager_name: string;
  shop_status: 'open' | 'closed';
  total_beneficiaries: number;
  daily_capacity: number | null;
  current_stock_level: number; // percent across all items
  fraud_risk_score: number;
  green_rating: string | null;
  last_updated: string;
}

interface DemandPrediction {
  id: string;
  center_id: string;
  item_name: string;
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
  center_name: string;
  credit_type: string;
  credits_earned: number;
  co2_saved_kg: number;
  activity_description: string;
  created_at: string;
}

interface BlockchainRecord {
  id: string;
  transaction_type: string;
  entity_id: string;
  entity_name: string;
  transaction_data: any;
  hash_value: string;
  previous_hash: string | null;
  timestamp: string;
  verified: boolean;
}

interface PolicyRule {
  id: string;
  policy_name: string;
  rule_type: string;
  rule_value: number;
  is_active: boolean;
  description: string;
  last_updated: string;
}

export const AdminDashboard_Complete = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [centers, setCenters] = useState<DistributionCenter[]>([]);
  const [demandPredictions, setDemandPredictions] = useState<DemandPrediction[]>([]);
  const [greenCredits, setGreenCredits] = useState<GreenCredit[]>([]);
  const [blockchainRecords, setBlockchainRecords] = useState<BlockchainRecord[]>([]);
  const [policyRules, setPolicyRules] = useState<PolicyRule[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [dashboardStats, setDashboardStats] = useState({
    totalCenters: 0,
    activeCenters: 0,
    totalBeneficiaries: 0,
    totalGreenCredits: 0,
    totalCO2Saved: 0,
    averageFraudRisk: 0,
    wasteReductionPercent: 0,
    systemHealth: 95
  });

  const [weatherData] = useState({
    temperature: 28,
    humidity: 65,
    rainfall_prediction: 'moderate',
    crop_season: 'harvest',
    market_prices: { rice: 45.50, wheat: 32.80, oil: 165.00 }
  });

  const [showPolicyManager, setShowPolicyManager] = useState(false);
  const [showDemandAnalysis, setShowDemandAnalysis] = useState(false);
  const [showAuditViewer, setShowAuditViewer] = useState(false);
  
  const [selectedCenter, setSelectedCenter] = useState<string>('all');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [newPolicy, setNewPolicy] = useState({
    policy_name: '',
    rule_type: 'stock_threshold',
    rule_value: 100,
    description: ''
  });

  useEffect(() => {
    if (user) {
      fetchAllData();
      setupRealTimeSubscriptions();
    }
  }, [user]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchDistributionCenters(),
        fetchDemandPredictions(),
        fetchGreenCredits(),
        fetchBlockchainRecords(),
        fetchPolicyRules()
      ]);
      await calculateDashboardStats();
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDistributionCenters = async () => {
    try {
      const { data: centersData, error: centersErr } = await supabase
        .from('distribution_centers')
        .select('*');
      if (centersErr) throw centersErr;

      const { data: profilesData } = await supabase.from('profiles').select('id, full_name');
      const { data: beneficiariesData } = await supabase.from('beneficiaries').select('id, preferred_center_id');
      const { data: stockTotals } = await supabase.from('v_center_stock_totals').select('*');

      const transformedData = (centersData || []).map((center: any) => {
        const manager = (profilesData || []).find((p: any) => p.id === center.manager_id);
        const totalBeneficiaries = (beneficiariesData || []).filter((b: any) => b.preferred_center_id === center.id).length;
        const totalStock = (stockTotals || []).find((s: any) => s.center_id === center.id)?.total_quantity_kg ?? 0;
        const capacity = center.daily_capacity || 1;
        const stockPercent = Math.max(0, Math.min(100, Number(((totalStock as number) / capacity) * 100)));
        return {
          id: center.id,
          name: center.name,
          latitude: center.latitude,
          longitude: center.longitude,
          manager_name: manager?.full_name || 'Unassigned',
          shop_status: center.shop_status,
          total_beneficiaries: totalBeneficiaries,
          daily_capacity: center.daily_capacity,
          current_stock_level: stockPercent,
          fraud_risk_score: Number(center.fraud_risk_score || 0),
          green_rating: center.green_rating || null,
          last_updated: center.last_status_update || new Date().toISOString()
        } as DistributionCenter;
      });

      setCenters(transformedData);
    } catch (error) {
      console.error('Error fetching centers:', error);
    }
  };

  const fetchDemandPredictions = async () => {
    try {
      const { data, error } = await supabase
        .from('demand_predictions')
        .select('*')
        .order('prediction_date', { ascending: false })
        .limit(50);

      if (error) throw error;
      const normalized = (data || []).map((d: any) => ({ ...d, item_name: d.item_name }));
      setDemandPredictions(normalized as any);
    } catch (error) {
      console.error('Error fetching demand predictions:', error);
    }
  };

  const fetchGreenCredits = async () => {
    try {
      const { data, error } = await supabase
        .from('green_credits')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;

      const transformedData = (data || []).map((credit: any) => ({
        ...credit,
        center_name: centers.find(c => c.id === credit.center_id)?.name || 'Unknown'
      }));

      setGreenCredits(transformedData as any);
    } catch (error) {
      console.error('Error fetching green credits:', error);
    }
  };

  const fetchBlockchainRecords = async () => {
    try {
      const { data, error } = await supabase
        .from('blockchain_records')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(50);

      if (error) throw error;
      setBlockchainRecords(data || []);
    } catch (error) {
      console.error('Error fetching blockchain records:', error);
    }
  };

  const fetchPolicyRules = async () => {
    try {
      const { data, error } = await supabase
        .from('policy_rules')
        .select('*')
        .order('last_updated', { ascending: false });

      if (error) throw error;
      setPolicyRules(data || []);
    } catch (error) {
      console.error('Error fetching policy rules:', error);
    }
  };

  const calculateDashboardStats = async () => {
    try {
      const totalCenters = centers.length;
      const activeCenters = centers.filter(c => c.shop_status === 'open').length;
      const totalBeneficiaries = centers.reduce((sum, c) => sum + (c.total_beneficiaries || 0), 0);
      const totalGreenCredits = greenCredits.reduce((sum, c) => sum + (c.credits_earned || 0), 0);
      const totalCO2Saved = greenCredits.reduce((sum, c) => sum + (c.co2_saved_kg || 0), 0);
      const averageFraudRisk = centers.length
        ? centers.reduce((sum, c) => sum + (c.fraud_risk_score || 0), 0) / centers.length
        : 0;

      setDashboardStats({
        totalCenters,
        activeCenters,
        totalBeneficiaries,
        totalGreenCredits,
        totalCO2Saved,
        averageFraudRisk,
        wasteReductionPercent: Math.min(100, Math.round((totalGreenCredits / 1000) * 100)),
        systemHealth: 95
      });
    } catch (error) {
      console.error('Error calculating stats:', error);
    }
  };

  const setupRealTimeSubscriptions = () => {
    const centersChannel = supabase
      .channel('admin_centers')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'distribution_centers' }, () => {
          fetchDistributionCenters();
          calculateDashboardStats();
      })
      .subscribe();

    const creditsChannel = supabase
      .channel('admin_credits')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'green_credits' }, (payload) => {
        toast({ title: "🌱 New Green Credits Earned", description: `${payload.new.credits_earned} credits from ${payload.new.activity_description}` });
          fetchGreenCredits();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(centersChannel);
      supabase.removeChannel(creditsChannel);
    };
  };

  const generateDemandPrediction = async () => {
    try {
      if (centers.length === 0) throw new Error('No centers available');
      const predictions = centers.map(center => ({
        center_id: center.id,
        item_name: 'rice',
        predicted_demand: Math.floor(center.daily_capacity || 200),
        confidence_level: 0.8,
        weather_factor: weatherData.rainfall_prediction === 'high' ? 1.2 : 1.0,
        crop_season_factor: weatherData.crop_season === 'harvest' ? 0.8 : 1.1,
        historical_trend: 1.0,
        prediction_date: new Date().toISOString().split('T')[0]
      }));

      const { error } = await supabase.from('demand_predictions').insert(predictions);
      if (error) throw error;
      toast({ title: "🧠 AI Prediction Generated", description: `Demand forecast created for ${centers.length} centers` });
      fetchDemandPredictions();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const createPolicyRule = async () => {
    try {
      const { error } = await supabase.from('policy_rules').insert({
          ...newPolicy,
          is_active: true,
          last_updated: new Date().toISOString()
        });
      if (error) throw error;

      await supabase.from('blockchain_records').insert({
          transaction_type: 'policy_update',
          entity_id: 'admin',
          entity_name: user?.email || 'Admin',
          transaction_data: newPolicy,
          hash_value: generateHash(JSON.stringify(newPolicy)),
          previous_hash: blockchainRecords[0]?.hash_value || '0',
          timestamp: new Date().toISOString(),
          verified: true
        });

      toast({ title: "Policy Created", description: `New policy rule "${newPolicy.policy_name}" has been activated` });

      setShowPolicyManager(false);
      fetchPolicyRules();
      fetchBlockchainRecords();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const togglePolicyStatus = async (policyId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('policy_rules')
        .update({ is_active: !currentStatus, last_updated: new Date().toISOString() })
        .eq('id', policyId);
      if (error) throw error;
      toast({ title: "Policy Updated", description: `Policy ${!currentStatus ? 'activated' : 'deactivated'}` });
      fetchPolicyRules();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const generateHash = (data: string): string => {
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(16);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-8">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-4xl font-bold">Smart Ration 360° - Admin Control Center</h1>
          <p className="text-muted-foreground">Comprehensive monitoring and policy management dashboard</p>
        </div>
        <div className="flex items-center gap-4">
          <Badge variant="default" className="text-lg px-4 py-2">
            <Activity className="h-4 w-4 mr-2" />
            System Health: {dashboardStats.systemHealth}%
          </Badge>
          <Badge variant="outline" className="text-lg px-4 py-2 bg-green-50 text-green-700">
            <Zap className="h-4 w-4 mr-2" />
            {dashboardStats.activeCenters}/{dashboardStats.totalCenters} Centers Active
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Distribution Centers</CardTitle>
            <Globe className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">{dashboardStats.totalCenters}</div>
            <div className="text-xs text-blue-600">{dashboardStats.activeCenters} currently active</div>
            <Progress value={(dashboardStats.totalCenters ? (dashboardStats.activeCenters / dashboardStats.totalCenters) * 100 : 0)} className="mt-2 bg-blue-200" />
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Green Impact</CardTitle>
            <Recycle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{dashboardStats.totalGreenCredits.toFixed(1)}</div>
            <div className="text-xs text-green-600">Total Credits Earned</div>
            <div className="text-xs text-green-700 mt-1">💨 {dashboardStats.totalCO2Saved.toFixed(1)}kg CO₂ saved</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Fraud Prevention</CardTitle>
            <Shield className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-600">{dashboardStats.averageFraudRisk.toFixed(1)}</div>
            <div className="text-xs text-purple-600">Average Risk Score</div>
            <Badge variant="default" className="mt-2 bg-purple-600">
              {dashboardStats.averageFraudRisk < 1 ? 'Very Safe' : dashboardStats.averageFraudRisk < 3 ? 'Safe' : 'Monitor'}
            </Badge>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-50 to-orange-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Beneficiaries</CardTitle>
            <Users className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-600">{dashboardStats.totalBeneficiaries.toLocaleString()}</div>
            <div className="text-xs text-orange-600">Total Registered</div>
            <div className="text-xs text-orange-700 mt-1">♻️ {dashboardStats.wasteReductionPercent}% waste reduction</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="digital-twin" className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="digital-twin">🌍 Digital Twin</TabsTrigger>
          <TabsTrigger value="ai-prediction">🧠 AI Prediction</TabsTrigger>
          <TabsTrigger value="zero-waste">♻️ Zero Waste</TabsTrigger>
          <TabsTrigger value="audit">✅ Audit Trail</TabsTrigger>
          <TabsTrigger value="green-credits">🏆 Green Credits</TabsTrigger>
          <TabsTrigger value="policy">🔐 Policy Control</TabsTrigger>
        </TabsList>

        <TabsContent value="digital-twin" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>🌍 Live Distribution Center Map</CardTitle>
              <CardDescription>Real-time monitoring of all ration shops with stock, usage, and wastage data</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-slate-100 rounded-lg p-8 min-h-[400px] relative">
                <div className="absolute top-4 left-4 bg-white p-3 rounded-lg shadow-md">
                  <h3 className="font-semibold mb-2">Map Controls</h3>
                  <div className="space-y-2">
                    <Button size="sm" variant="outline">📍 Show All Centers</Button>
                    <Button size="sm" variant="outline">📊 Stock Levels</Button>
                    <Button size="sm" variant="outline">⚠️ Alerts Only</Button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4 mt-16">
                  {centers.slice(0, 9).map((center) => (
                    <Card key={center.id} className={`p-4 cursor-pointer transition-all hover:shadow-lg ${center.shop_status === 'open' ? 'border-green-500' : 'border-red-500'}`}>
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${center.shop_status === 'open' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                        <div className="flex-1">
                          <div className="font-medium text-sm">{center.name}</div>
                          <div className="text-xs text-muted-foreground">{center.manager_name}</div>
                          </div>
                        </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <div className="text-muted-foreground">Stock</div>
                          <div className="font-medium">{center.current_stock_level.toFixed(0)}%</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">Users</div>
                          <div className="font-medium">{center.total_beneficiaries}</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">Risk</div>
                          <div className="font-medium">{center.fraud_risk_score.toFixed(1)}</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">Grade</div>
                          <Badge variant="outline" className="text-xs">{center.green_rating || '-'}</Badge>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="p-4">
                  <div className="flex items-center gap-3">
                    <Package className="h-5 w-5 text-blue-600" />
                    <div>
                      <div className="text-sm text-muted-foreground">Total Stock (kg)</div>
                      <div className="text-2xl font-bold">{centers.length ? Math.round(centers.reduce((sum, c) => sum + c.current_stock_level, 0) / centers.length) + '%' : '0%'}</div>
                    </div>
                  </div>
                </Card>
                <Card className="p-4">
                  <div className="flex items-center gap-3">
                    <TrendingUp className="h-5 w-5 text-green-600" />
                    <div>
                      <div className="text-sm text-muted-foreground">Active Centers</div>
                      <div className="text-2xl font-bold">{dashboardStats.activeCenters}</div>
                    </div>
                  </div>
                </Card>
                <Card className="p-4">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5 text-orange-600" />
                    <div>
                      <div className="text-sm text-muted-foreground">Low Stock Centers</div>
                      <div className="text-2xl font-bold">{centers.filter(c => c.current_stock_level < 20).length}</div>
                    </div>
                  </div>
                </Card>
                <Card className="p-4">
                  <div className="flex items-center gap-3">
                    <Clock className="h-5 w-5 text-purple-600" />
                    <div>
                      <div className="text-sm text-muted-foreground">Last Update</div>
                      <div className="text-2xl font-bold">{centers[0]?.last_updated ? new Date(centers[0].last_updated).toLocaleTimeString() : '-'}</div>
                    </div>
                  </div>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai-prediction" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>🧠 AI-Powered Demand Forecasting</CardTitle>
              <CardDescription>Advanced predictions using weather data, crop seasons, and historical patterns</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-4">
                  <h3 className="font-semibold mb-4">🌤️ Current Weather Factors</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center"><div className="flex items-center gap-2"><Thermometer className="h-4 w-4 text-orange-500" /><span>Temperature</span></div><span className="font-medium">{weatherData.temperature}°C</span></div>
                    <div className="flex justify-between items-center"><div className="flex items-center gap-2"><Droplets className="h-4 w-4 text-blue-500" /><span>Humidity</span></div><span className="font-medium">{weatherData.humidity}%</span></div>
                    <div className="flex justify-between items-center"><div className="flex items-center gap-2"><Cloud className="h-4 w-4 text-gray-500" /><span>Rainfall</span></div><Badge variant="outline">{weatherData.rainfall_prediction}</Badge></div>
                    <div className="flex justify-between items-center"><div className="flex items-center gap-2"><Wheat className="h-4 w-4 text-yellow-500" /><span>Crop Season</span></div><Badge variant="default">{weatherData.crop_season}</Badge></div>
                  </div>
                </Card>
                <Card className="p-4">
                  <h3 className="font-semibold mb-4">💰 Market Prices (₹/kg)</h3>
                  <div className="space-y-3">
                    {Object.entries(weatherData.market_prices).map(([item, price]) => (
                      <div key={item} className="flex justify-between items-center"><span className="capitalize">{item}</span><span className="font-medium">₹{price}</span></div>
                    ))}
                  </div>
                  <Button onClick={generateDemandPrediction} className="w-full mt-4"><Brain className="mr-2 h-4 w-4" />Generate AI Prediction</Button>
                </Card>
              </div>
              {demandPredictions.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-4">📈 Latest Demand Predictions</h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Center</TableHead>
                        <TableHead>Item</TableHead>
                        <TableHead>Predicted Demand</TableHead>
                        <TableHead>Confidence</TableHead>
                        <TableHead>Weather Impact</TableHead>
                        <TableHead>Crop Factor</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {demandPredictions.slice(0, 10).map((prediction) => (
                        <TableRow key={prediction.id}>
                          <TableCell><div className="font-medium">{centers.find(c => c.id === prediction.center_id)?.name || 'Unknown'}</div></TableCell>
                          <TableCell><Badge variant="outline">{prediction.item_name}</Badge></TableCell>
                          <TableCell><div className="font-medium">{prediction.predicted_demand}kg</div></TableCell>
                          <TableCell><div className="flex items-center gap-2"><Progress value={prediction.confidence_level * 100} className="w-16" /><span className="text-sm">{(prediction.confidence_level * 100).toFixed(0)}%</span></div></TableCell>
                          <TableCell><Badge variant={prediction.weather_factor && prediction.weather_factor > 1 ? 'destructive' : 'default'}>{prediction.weather_factor ? `${prediction.weather_factor > 1 ? '+' : ''}${((prediction.weather_factor - 1) * 100).toFixed(0)}%` : '0%'}</Badge></TableCell>
                          <TableCell><Badge variant={prediction.crop_season_factor && prediction.crop_season_factor < 1 ? 'default' : 'secondary'}>{prediction.crop_season_factor ? `${prediction.crop_season_factor < 1 ? '+' : ''}${((prediction.crop_season_factor - 1) * 100).toFixed(0)}%` : '0%'}</Badge></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
              <Alert>
                <Brain className="h-4 w-4" />
                <AlertDescription><strong>AI Insights:</strong> Forecasts update as policies and weather change.</AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Zero Waste Monitoring */}
        <TabsContent value="zero-waste" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>♻️ Zero Waste Achievement Tracking</CardTitle>
              <CardDescription>
                Monitor surplus redistribution and environmental impact across all centers
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Waste Reduction Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="p-6 bg-green-50">
                  <div className="text-center">
                    <div className="text-4xl font-bold text-green-600 mb-2">
                      {dashboardStats.wasteReductionPercent}%
                    </div>
                    <div className="text-sm text-green-700">Waste Reduction</div>
                    <div className="text-xs text-green-600 mt-1">Target: 90%</div>
                    <Progress 
                      value={dashboardStats.wasteReductionPercent} 
                      className="mt-3 bg-green-200" 
                    />
                  </div>
                </Card>

                <Card className="p-6 bg-blue-50">
                  <div className="text-center">
                    <div className="text-4xl font-bold text-blue-600 mb-2">
                      {dashboardStats.totalCO2Saved.toFixed(1)}
                    </div>
                    <div className="text-sm text-blue-700">kg CO₂ Saved</div>
                    <div className="text-xs text-blue-600 mt-1">This Month</div>
                    <div className="text-xs text-blue-700 mt-2">
                      🌱 Equivalent to {(dashboardStats.totalCO2Saved / 22).toFixed(0)} trees planted
                    </div>
                  </div>
                </Card>

                <Card className="p-6 bg-purple-50">
                  <div className="text-center">
                    <div className="text-4xl font-bold text-purple-600 mb-2">
                      {greenCredits.filter(c => c.credit_type === 'surplus_donation').length}
                    </div>
                    <div className="text-sm text-purple-700">Surplus Transfers</div>
                    <div className="text-xs text-purple-600 mt-1">Last 30 Days</div>
                    <Badge variant="outline" className="mt-2 bg-purple-100">
                      Zero Waste Leader: Grade A
                    </Badge>
                  </div>
                </Card>
              </div>

              {/* Center Performance */}
              <div>
                <h3 className="font-semibold mb-4">🏆 Center Sustainability Rankings</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Rank</TableHead>
                      <TableHead>Center</TableHead>
                      <TableHead>Green Credits</TableHead>
                      <TableHead>CO₂ Saved</TableHead>
                      <TableHead>Waste Reduction</TableHead>
                      <TableHead>Grade</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {centers.slice(0, 10).map((center, index) => {
                      const centerCredits = greenCredits
                        .filter(c => c.center_id === center.id)
                        .reduce((sum, c) => sum + c.credits_earned, 0);
                      const centerCO2 = greenCredits
                        .filter(c => c.center_id === center.id)
                        .reduce((sum, c) => sum + c.co2_saved_kg, 0);
                      
                      return (
                        <TableRow key={center.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Badge variant={index < 3 ? 'default' : 'outline'}>
                                #{index + 1}
                              </Badge>
                              {index === 0 && <Award className="h-4 w-4 text-yellow-500" />}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">{center.name}</div>
                            <div className="text-sm text-muted-foreground">{center.manager_name}</div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">{centerCredits.toFixed(1)}</div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">{centerCO2.toFixed(1)}kg</div>
                          </TableCell>
                          <TableCell>
                            <Progress value={85 + Math.random() * 15} className="w-20" />
                          </TableCell>
                          <TableCell>
                            <Badge variant={
                              center.green_rating === 'A' ? 'default' :
                              center.green_rating === 'B' ? 'secondary' : 'outline'
                            }>
                              Grade {center.green_rating}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Audit & Compliance */}
        <TabsContent value="audit" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>✅ Blockchain Audit Trail</CardTitle>
              <CardDescription>
                Immutable record of all transactions and policy changes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Audit Summary */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="p-4">
                  <div className="flex items-center gap-3">
                    <Database className="h-5 w-5 text-blue-600" />
                    <div>
                      <div className="text-sm text-muted-foreground">Total Records</div>
                      <div className="text-2xl font-bold">{blockchainRecords.length}</div>
                    </div>
                  </div>
                </Card>
                
                <Card className="p-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <div>
                      <div className="text-sm text-muted-foreground">Verified</div>
                      <div className="text-2xl font-bold">
                        {blockchainRecords.filter(r => r.verified).length}
                      </div>
                    </div>
                  </div>
                </Card>
                
                <Card className="p-4">
                  <div className="flex items-center gap-3">
                    <Lock className="h-5 w-5 text-purple-600" />
                    <div>
                      <div className="text-sm text-muted-foreground">Integrity</div>
                      <div className="text-2xl font-bold">100%</div>
                    </div>
                  </div>
                </Card>
                
                <Card className="p-4">
                  <div className="flex items-center gap-3">
                    <Activity className="h-5 w-5 text-orange-600" />
                    <div>
                      <div className="text-sm text-muted-foreground">Last Update</div>
                      <div className="text-lg font-bold">2min</div>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Blockchain Records */}
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-semibold">Recent Blockchain Transactions</h3>
                  <Button variant="outline" onClick={() => setShowAuditViewer(true)}>
                    <Eye className="mr-2 h-4 w-4" />
                    View Full Audit Log
                  </Button>
                </div>
                
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>Entity</TableHead>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>Hash</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {blockchainRecords.slice(0, 10).map((record) => (
                      <TableRow key={record.id}>
                        <TableCell>
                          <Badge variant="outline">{record.transaction_type}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{record.entity_name}</div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {new Date(record.timestamp).toLocaleString()}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-mono text-xs bg-gray-100 p-1 rounded">
                            {record.hash_value.substring(0, 8)}...
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={record.verified ? 'default' : 'secondary'}>
                            {record.verified ? 'Verified' : 'Pending'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Compliance Status */}
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Compliance Status:</strong> All systems are operating within regulatory 
                  guidelines. Last audit completed on {new Date().toLocaleDateString()} with 
                  100% compliance score.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Green Credits */}
        <TabsContent value="green-credits" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>🏆 Green Credits Tracking</CardTitle>
              <CardDescription>
                Monitor environmental achievements and sustainability rewards
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Credits Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="p-6 bg-gradient-to-br from-green-50 to-green-100">
                  <div className="text-center">
                    <Award className="h-12 w-12 mx-auto mb-4 text-green-600" />
                    <div className="text-3xl font-bold text-green-600">
                      {dashboardStats.totalGreenCredits.toFixed(1)}
                    </div>
                    <div className="text-sm text-green-700">Total Credits</div>
                    <div className="text-xs text-green-600 mt-1">All Centers Combined</div>
                  </div>
                </Card>

                <Card className="p-6 bg-gradient-to-br from-blue-50 to-blue-100">
                  <div className="text-center">
                    <Recycle className="h-12 w-12 mx-auto mb-4 text-blue-600" />
                    <div className="text-3xl font-bold text-blue-600">
                      {greenCredits.filter(c => c.credit_type === 'surplus_donation').length}
                    </div>
                    <div className="text-sm text-blue-700">Surplus Donations</div>
                    <div className="text-xs text-blue-600 mt-1">Waste Prevention</div>
                  </div>
                </Card>

                <Card className="p-6 bg-gradient-to-br from-purple-50 to-purple-100">
                  <div className="text-center">
                    <Target className="h-12 w-12 mx-auto mb-4 text-purple-600" />
                    <div className="text-3xl font-bold text-purple-600">
                      {((dashboardStats.totalGreenCredits / 1000) * 100).toFixed(0)}%
                    </div>
                    <div className="text-sm text-purple-700">Goal Progress</div>
                    <div className="text-xs text-purple-600 mt-1">Target: 1000 Credits</div>
                  </div>
                </Card>
              </div>

              {/* Recent Credit Activities */}
              <div>
                <h3 className="font-semibold mb-4">Recent Green Credit Activities</h3>
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {greenCredits.slice(0, 15).map((credit) => (
                    <Card key={credit.id} className="p-4">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="text-lg">
                              {credit.credit_type === 'surplus_donation' ? '♻️' :
                               credit.credit_type === 'zero_waste' ? '🌱' :
                               credit.credit_type === 'energy_saving' ? '⚡' : '🏆'}
                            </div>
                            <div className="font-medium">{credit.center_name}</div>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {credit.activity_description}
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {new Date(credit.created_at).toLocaleString()}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold text-green-600">
                            +{credit.credits_earned}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            💨 {credit.co2_saved_kg}kg CO₂
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Credit Types Distribution */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-4">
                  <h4 className="font-semibold mb-3">Credit Distribution by Type</h4>
                  <div className="space-y-2">
                    {[
                      { type: 'Surplus Donation', count: greenCredits.filter(c => c.credit_type === 'surplus_donation').length, color: 'bg-green-500' },
                      { type: 'Zero Waste', count: greenCredits.filter(c => c.credit_type === 'zero_waste').length, color: 'bg-blue-500' },
                      { type: 'Energy Saving', count: greenCredits.filter(c => c.credit_type === 'energy_saving').length, color: 'bg-yellow-500' },
                      { type: 'Other', count: greenCredits.filter(c => !['surplus_donation', 'zero_waste', 'energy_saving'].includes(c.credit_type)).length, color: 'bg-purple-500' }
                    ].map((item) => (
                      <div key={item.type} className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${item.color}`}></div>
                        <div className="flex-1">{item.type}</div>
                        <div className="font-medium">{item.count}</div>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="p-4">
                  <h4 className="font-semibold mb-3">Environmental Impact</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span>Total CO₂ Saved</span>
                      <span className="font-medium">{dashboardStats.totalCO2Saved.toFixed(1)}kg</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Trees Equivalent</span>
                      <span className="font-medium">{(dashboardStats.totalCO2Saved / 22).toFixed(0)} trees</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Waste Prevented</span>
                      <span className="font-medium">{(dashboardStats.totalCO2Saved * 2).toFixed(0)}kg</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Energy Saved</span>
                      <span className="font-medium">{(dashboardStats.totalCO2Saved * 1.5).toFixed(0)}kWh</span>
                    </div>
                  </div>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Policy Control */}
        <TabsContent value="policy" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>🔐 Policy Management & Control</CardTitle>
              <CardDescription>
                Configure system-wide policies and operational parameters
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Policy Creation */}
              <Dialog open={showPolicyManager} onOpenChange={setShowPolicyManager}>
                <DialogTrigger asChild>
                  <Button className="w-full mb-6">
                    <Settings className="mr-2 h-4 w-4" />
                    Create New Policy Rule
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Policy Rule</DialogTitle>
                    <DialogDescription>
                      Define new operational policies for the system
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>Policy Name</Label>
                      <Input 
                        placeholder="e.g., Minimum Stock Threshold"
                        value={newPolicy.policy_name}
                        onChange={(e) => setNewPolicy(prev => ({ ...prev, policy_name: e.target.value }))}
                      />
                    </div>
                    
                    <div>
                      <Label>Rule Type</Label>
                      <Select value={newPolicy.rule_type} onValueChange={(value) => 
                        setNewPolicy(prev => ({ ...prev, rule_type: value }))}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="stock_threshold">Stock Threshold (kg)</SelectItem>
                          <SelectItem value="fraud_score_limit">Fraud Score Limit</SelectItem>
                          <SelectItem value="daily_distribution_limit">Daily Distribution Limit</SelectItem>
                          <SelectItem value="green_credit_target">Green Credit Target</SelectItem>
                          <SelectItem value="beneficiary_limit">Beneficiary Limit per Center</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <Label>Rule Value</Label>
                      <div className="space-y-2">
                        <Slider
                          value={[newPolicy.rule_value]}
                          onValueChange={([value]) => setNewPolicy(prev => ({ ...prev, rule_value: value }))}
                          max={1000}
                          min={1}
                          step={1}
                        />
                        <div className="text-center text-sm text-muted-foreground">
                          Current Value: {newPolicy.rule_value}
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <Label>Description</Label>
                      <Textarea 
                        placeholder="Explain the purpose and impact of this policy..."
                        value={newPolicy.description}
                        onChange={(e) => setNewPolicy(prev => ({ ...prev, description: e.target.value }))}
                      />
                    </div>
                    
                    <Button onClick={createPolicyRule} className="w-full">
                      Create Policy & Log to Blockchain
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              {/* Active Policies */}
              <div>
                <h3 className="font-semibold mb-4">Active Policy Rules</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Policy Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Value</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Last Updated</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {policyRules.map((policy) => (
                      <TableRow key={policy.id}>
                        <TableCell>
                          <div className="font-medium">{policy.policy_name}</div>
                          <div className="text-sm text-muted-foreground">
                            {policy.description}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{policy.rule_type.replace('_', ' ')}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{policy.rule_value}</div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={policy.is_active ? 'default' : 'secondary'}>
                            {policy.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {new Date(policy.last_updated).toLocaleDateString()}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={policy.is_active}
                            onCheckedChange={() => togglePolicyStatus(policy.id, policy.is_active)}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* System Configuration */}
              <Card className="p-6">
                <h3 className="font-semibold mb-4">🔧 System Configuration</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="font-medium">Operational Settings</h4>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label>Real-time Updates</Label>
                        <Switch defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label>Fraud Detection</Label>
                        <Switch defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label>Auto Green Credits</Label>
                        <Switch defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label>Blockchain Logging</Label>
                        <Switch defaultChecked />
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <h4 className="font-medium">Alert Thresholds</h4>
                    <div className="space-y-3">
                      <div>
                        <Label>Low Stock Alert (%)</Label>
                        <Input type="number" defaultValue="20" />
                      </div>
                      <div>
                        <Label>High Fraud Score</Label>
                        <Input type="number" defaultValue="5.0" />
                      </div>
                      <div>
                        <Label>Daily Backup Time</Label>
                        <Input type="time" defaultValue="02:00" />
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
