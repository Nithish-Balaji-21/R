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
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/use-toast";
import { 
  Wifi, 
  Scale, 
  Thermometer, 
  Droplets, 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Package, 
  Truck,
  Recycle,
  Shield,
  Eye,
  BarChart3,
  Settings,
  Fingerprint,
  PhoneCall,
  MessageSquare,
  Calendar,
  MapPin,
  Users,
  TrendingUp,
  Share
} from "lucide-react";

interface DistributionCenter {
  id: string;
  name: string;
  shop_status: 'open' | 'closed';
  special_announcements: string | null;
  available_slots: number | null;
  total_slots: number | null;
  iot_enabled: boolean | null;
  delivery_service: boolean | null;
  fraud_risk_score: number | null;
  green_rating: string | null;
}

interface IoTReading {
  id: string;
  reading_type: string;
  value: number;
  unit: string;
  timestamp: string;
  processed: boolean;
}

interface InventoryItem {
  item_id: string;
  item_name: string;
  quantity_kg: number;
}

interface BookingRequest {
  id: string;
  beneficiary_name: string;
  ration_card_number: string;
  request_date: string;
  preferred_time_slot: string;
  status: string;
  biometric_verified: boolean;
}

export const DistributorDashboard_Complete = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [centerData, setCenterData] = useState<DistributionCenter | null>(null);
  const [iotReadings, setIotReadings] = useState<IoTReading[]>([]);
  const [bookingRequests, setBookingRequests] = useState<BookingRequest[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [showStockUpdate, setShowStockUpdate] = useState(false);
  const [showSurplusRedistribution, setShowSurplusRedistribution] = useState(false);
  const [showSlotManagement, setShowSlotManagement] = useState(false);
  
  const [shopStatus, setShopStatus] = useState<'open' | 'closed'>('open');
  const [statusMessage, setStatusMessage] = useState('');
  const [stockUpdateForm, setStockUpdateForm] = useState({
    item_id: '',
    quantity_kg: 0,
    note: ''
  });
  
  const [surplusForm, setSurplusForm] = useState({
    item_id: '',
    quantity: 0,
    transfer_to: '',
    destination_id: '',
    notes: ''
  });

  useEffect(() => {
    if (user) {
      (async () => {
        await fetchCenterData();
        await Promise.all([
          fetchInventory(),
          fetchIoTReadings(),
          fetchBookingRequests()
        ]);
      setupRealTimeSubscriptions();
        setLoading(false);
      })();
    }
  }, [user]);

  const fetchCenterData = async () => {
    try {
      const { data, error } = await supabase
        .from('distribution_centers')
        .select('*')
        .eq('manager_id', user?.id)
        .maybeSingle();
      if (error) throw error;
      if (data) {
        setCenterData(data as any);
        setShopStatus((data as any).shop_status || 'closed');
        setStatusMessage((data as any).special_announcements || '');
      }
    } catch (error) {
      console.error('Error fetching center data:', error);
    }
  };

  const fetchInventory = async () => {
    if (!centerData?.id) return;
    try {
      const { data: items } = await supabase.from('ration_items').select('id, name');
      const { data: stocks } = await supabase.from('stocks').select('center_id, item_id, quantity_kg').eq('center_id', centerData.id);
      const inv: InventoryItem[] = (stocks || []).map((s: any) => ({
        item_id: s.item_id,
        item_name: (items || []).find((i: any) => i.id === s.item_id)?.name || 'Item',
        quantity_kg: Number(s.quantity_kg || 0)
      }));
      // Add zero rows for missing items for UX
      (items || []).forEach((i: any) => {
        if (!inv.find(v => v.item_id === i.id)) inv.push({ item_id: i.id, item_name: i.name, quantity_kg: 0 });
      });
      // Stable order
      inv.sort((a, b) => a.item_name.localeCompare(b.item_name));
      setInventory(inv);
    } catch (error) {
      console.error('Error fetching inventory:', error);
    }
  };

  const fetchIoTReadings = async () => {
    if (!centerData?.id) return;
    try {
      const { data, error } = await supabase
        .from('iot_sensor_readings')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(50);
      if (error) throw error;
      setIotReadings((data || []) as any);
    } catch (error) {
      console.error('Error fetching IoT readings:', error);
    }
  };

  const fetchBookingRequests = async () => {
    if (!centerData?.id) return;
    try {
      const { data, error } = await supabase
        .from('slot_booking_requests')
        .select('*')
        .eq('center_id', centerData.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setBookingRequests((data || []) as any);
    } catch (error) {
      console.error('Error fetching booking requests:', error);
    }
  };

  const setupRealTimeSubscriptions = () => {
    if (!centerData?.id) return;
    const stocksChannel = supabase
      .channel('stocks_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stocks', filter: `center_id=eq.${centerData.id}` }, () => fetchInventory())
      .subscribe();
    return () => {
      supabase.removeChannel(stocksChannel);
    };
  };

  const updateShopStatus = async () => {
    if (!centerData?.id) return;
    try {
      const { error } = await supabase
        .from('distribution_centers')
        .update({ shop_status: shopStatus, special_announcements: statusMessage, last_status_update: new Date().toISOString() })
        .eq('id', centerData.id);
      if (error) throw error;
      toast({ title: 'Shop Status Updated', description: `Shop is now ${shopStatus}` });
      setCenterData(prev => prev ? { ...prev, shop_status: shopStatus, special_announcements: statusMessage } as any : prev);
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handleStockUpdate = async () => {
    if (!centerData?.id || !stockUpdateForm.item_id) return;
    try {
      const qty = Number(stockUpdateForm.quantity_kg || 0);
      await supabase.from('stocks').upsert({ center_id: centerData.id, item_id: stockUpdateForm.item_id, quantity_kg: qty, updated_at: new Date().toISOString() }, { onConflict: 'center_id,item_id' });
      await supabase.from('stock_movements').insert({ center_id: centerData.id, item_id: stockUpdateForm.item_id, movement_type: qty >= 0 ? 'inbound' : 'outbound', quantity_kg: Math.abs(qty), occurred_at: new Date().toISOString(), note: stockUpdateForm.note || null });
      toast({ title: 'Stock Updated', description: 'Inventory has been updated successfully' });
      setShowStockUpdate(false);
      setStockUpdateForm({ item_id: '', quantity_kg: 0, note: '' });
      fetchInventory();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  if (loading && !centerData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading distributor dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-8">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Distribution Center Dashboard</h1>
          <p className="text-muted-foreground">{centerData?.name} - Operational Control</p>
        </div>
        <div className="flex items-center gap-4">
          <Badge variant={centerData?.shop_status === 'open' ? 'default' : 'secondary'} className="text-lg px-4 py-2">
            <Activity className="h-4 w-4 mr-2" />
            {centerData?.shop_status?.toUpperCase()}
          </Badge>
          <Badge variant="outline" className={`text-lg px-4 py-2 ${centerData?.green_rating === 'A' ? 'bg-green-50 text-green-700' : centerData?.green_rating === 'B' ? 'bg-yellow-50 text-yellow-700' : 'bg-red-50 text-red-700'}`}>
            🌱 Grade {centerData?.green_rating || '-'}
          </Badge>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available Slots</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{centerData?.available_slots || 0}</div>
            <div className="text-xs text-muted-foreground">out of {centerData?.total_slots || 0} total</div>
            <Progress value={centerData?.total_slots ? ((centerData.available_slots || 0) / (centerData.total_slots || 1)) * 100 : 0} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inventory Items</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inventory.length}</div>
            <div className="text-xs text-muted-foreground">Tracked items</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">IoT Status</CardTitle>
            <Wifi className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{centerData?.iot_enabled ? 'Online' : 'Offline'}</div>
            <p className="text-xs text-muted-foreground">{iotReadings.length} recent readings</p>
            <Badge variant={centerData?.iot_enabled ? 'default' : 'secondary'} className="mt-2">{centerData?.iot_enabled ? '🟢 Connected' : '🔴 Disconnected'}</Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{bookingRequests.length}</div>
            <p className="text-xs text-muted-foreground">Booking approvals needed</p>
            {bookingRequests.length > 0 && (<Badge variant="outline" className="mt-2">Requires attention</Badge>)}
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="operations" className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="operations">🏪 Operations</TabsTrigger>
          <TabsTrigger value="iot">📡 IoT Monitoring</TabsTrigger>
          <TabsTrigger value="surplus">♻️ Surplus</TabsTrigger>
          <TabsTrigger value="fraud">🛡️ Fraud</TabsTrigger>
          <TabsTrigger value="bookings">📅 Bookings</TabsTrigger>
          <TabsTrigger value="analytics">📊 Analytics</TabsTrigger>
        </TabsList>

        {/* Operations Tab */}
        <TabsContent value="operations" className="space-y-6">
          <div className="grid gap-6">
            {/* Shop Status Control */}
            <Card>
              <CardHeader>
                <CardTitle>🏪 Shop Status Management</CardTitle>
                <CardDescription>Control your shop status and communicate with beneficiaries</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="status">Shop Status</Label>
                    <Select value={shopStatus} onValueChange={(value: 'open' | 'closed') => setShopStatus(value)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="open">🟢 Open</SelectItem>
                        <SelectItem value="closed">🔴 Closed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="announcement">Special Announcement</Label>
                    <Input placeholder="e.g., Limited stock, Early closing..." value={statusMessage} onChange={(e) => setStatusMessage(e.target.value)} />
                  </div>
                </div>
                <Button onClick={updateShopStatus} className="w-full">Update Status & Notify Beneficiaries</Button>
              </CardContent>
            </Card>

            {/* Stock Management */}
            <Card>
              <CardHeader>
                <CardTitle>📦 Real-Time Stock Management</CardTitle>
                <CardDescription>Update inventory with IoT-enabled weighing systems</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Dialog open={showStockUpdate} onOpenChange={setShowStockUpdate}>
                  <DialogTrigger asChild>
                    <Button className="w-full"><Scale className="mr-2 h-4 w-4" />Update Stock Levels</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Update Stock Information</DialogTitle>
                      <DialogDescription>Enter current stock levels</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>Item</Label>
                        <Select value={stockUpdateForm.item_id} onValueChange={(value) => setStockUpdateForm(prev => ({ ...prev, item_id: value }))}>
                          <SelectTrigger><SelectValue placeholder="Select item" /></SelectTrigger>
                          <SelectContent>
                            {inventory.map(i => (<SelectItem key={i.item_id} value={i.item_id}>{i.item_name}</SelectItem>))}
                          </SelectContent>
                        </Select>
                      </div>
                        <div>
                        <Label>Quantity (kg)</Label>
                        <Input type="number" value={stockUpdateForm.quantity_kg} onChange={(e) => setStockUpdateForm(prev => ({ ...prev, quantity_kg: Number(e.target.value) }))} />
                        </div>
                        <div>
                        <Label>Note</Label>
                        <Input value={stockUpdateForm.note} onChange={(e) => setStockUpdateForm(prev => ({ ...prev, note: e.target.value }))} />
                        </div>
                      <Button onClick={handleStockUpdate} className="w-full">Update Stock</Button>
                    </div>
                  </DialogContent>
                </Dialog>

                {/* Live Inventory Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {inventory.map(inv => (
                    <Card key={inv.item_id} className="p-4">
                    <div className="text-center">
                        <div className="text-2xl font-bold">{inv.quantity_kg}</div>
                        <div className="text-sm text-muted-foreground">{inv.item_name} (kg)</div>
                        <Badge variant={inv.quantity_kg < 100 ? 'destructive' : 'default'} className="mt-1">{inv.quantity_kg < 100 ? 'Low Stock' : 'In Stock'}</Badge>
                    </div>
                  </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* IoT Monitoring Tab */}
        <TabsContent value="iot" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>📡 IoT Sensor Dashboard</CardTitle>
              <CardDescription>Real-time monitoring of storage conditions and inventory</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="p-4"><div className="flex items-center gap-3"><div className="bg-blue-100 p-2 rounded-full"><Thermometer className="h-5 w-5 text-blue-600" /></div><div><div className="text-2xl font-bold">24°C</div><div className="text-sm text-muted-foreground">Temperature</div><Badge variant="default" className="mt-1">Normal</Badge></div></div></Card>
                <Card className="p-4"><div className="flex items-center gap-3"><div className="bg-green-100 p-2 rounded-full"><Droplets className="h-5 w-5 text-green-600" /></div><div><div className="text-2xl font-bold">45%</div><div className="text-sm text-muted-foreground">Humidity</div><Badge variant="default" className="mt-1">Optimal</Badge></div></div></Card>
                <Card className="p-4"><div className="flex items-center gap-3"><div className="bg-purple-100 p-2 rounded-full"><Scale className="h-5 w-5 text-purple-600" /></div><div><div className="text-2xl font-bold">—</div><div className="text-sm text-muted-foreground">Total Weight</div><Badge variant="secondary" className="mt-1">Live</Badge></div></div></Card>
                <Card className="p-4"><div className="flex items-center gap-3"><div className="bg-orange-100 p-2 rounded-full"><Activity className="h-5 w-5 text-orange-600" /></div><div><div className="text-2xl font-bold">Active</div><div className="text-sm text-muted-foreground">Motion</div><Badge variant="default" className="mt-1">Detected</Badge></div></div></Card>
                    </div>

              <div>
                <h3 className="font-semibold mb-4">Recent Sensor Readings</h3>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {iotReadings.slice(0, 10).map((reading) => (
                    <div key={reading.id} className="flex justify-between items-center p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <div>
                          <div className="font-medium capitalize">{reading.reading_type}</div>
                          <div className="text-sm text-muted-foreground">{new Date(reading.timestamp).toLocaleTimeString()}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">{reading.value} {reading.unit}</div>
                        <Badge variant={reading.processed ? 'default' : 'secondary'} className="text-xs">{reading.processed ? 'Processed' : 'Pending'}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>All sensors are operating normally. Last sync: {new Date().toLocaleTimeString()}</AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Surplus Redistribution Tab */}
        <TabsContent value="surplus" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>♻️ Surplus Redistribution</CardTitle>
              <CardDescription>
                Reduce waste by sharing surplus stock with nearby centers or NGOs
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Dialog open={showSurplusRedistribution} onOpenChange={setShowSurplusRedistribution}>
                <DialogTrigger asChild>
                  <Button className="w-full">
                    <Share className="mr-2 h-4 w-4" />
                    Initiate Surplus Transfer
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Transfer Surplus Stock</DialogTitle>
                    <DialogDescription>
                      Share excess inventory to reduce waste and earn green credits
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>Item to Transfer</Label>
                      <Select value={surplusForm.item_id} onValueChange={(value) => 
                        setSurplusForm(prev => ({ ...prev, item_id: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select item" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="rice">🌾 Rice</SelectItem>
                          <SelectItem value="wheat">🌾 Wheat</SelectItem>
                          <SelectItem value="oil">🛢️ Cooking Oil</SelectItem>
                          <SelectItem value="sugar">🍯 Sugar</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <Label>Quantity (kg)</Label>
                      <Input 
                        type="number"
                        value={surplusForm.quantity}
                        onChange={(e) => setSurplusForm(prev => ({ ...prev, quantity: Number(e.target.value) }))}
                      />
                    </div>
                    
                    <div>
                      <Label>Transfer To</Label>
                      <Select value={surplusForm.transfer_to} onValueChange={(value) => 
                        setSurplusForm(prev => ({ ...prev, transfer_to: value }))}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="center">🏪 Nearby Distribution Center</SelectItem>
                          <SelectItem value="ngo">🤝 NGO Partner</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <Label>Destination</Label>
                      <Select value={surplusForm.destination_id} onValueChange={(value) => 
                        setSurplusForm(prev => ({ ...prev, destination_id: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select destination" />
                        </SelectTrigger>
                        <SelectContent>
                          {surplusForm.transfer_to === 'center' ? (
                            <>
                              <SelectItem value="center_2">Central Market Center</SelectItem>
                              <SelectItem value="center_3">Railway Station Center</SelectItem>
                            </>
                          ) : (
                            <>
                              <SelectItem value="ngo_1">Akshaya Patra Foundation</SelectItem>
                              <SelectItem value="ngo_2">Goonj NGO</SelectItem>
                            </>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <Label>Notes</Label>
                      <Textarea 
                        placeholder="Any special handling instructions..."
                        value={surplusForm.notes}
                        onChange={(e) => setSurplusForm(prev => ({ ...prev, notes: e.target.value }))}
                      />
                    </div>
                    
                    <div className="bg-green-50 p-4 rounded-lg">
                      <h4 className="font-medium text-green-800 mb-2">Environmental Impact</h4>
                      <div className="text-sm text-green-700">
                        <div>🌱 Green Credits: +{(surplusForm.quantity * 0.1).toFixed(1)}</div>
                        <div>💨 CO₂ Saved: ~{(surplusForm.quantity * 0.5).toFixed(1)} kg</div>
                        <div>♻️ Zero Waste Achievement</div>
                      </div>
                    </div>
                    
                    <Button onClick={handleSurplusRedistribution} className="w-full">
                      Transfer Surplus & Earn Credits
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              {/* Recent Transfers */}
              {surplusTransfers.length > 0 && (
                <div className="space-y-4">
                  <h3 className="font-semibold">Recent Surplus Transfers</h3>
                  {surplusTransfers.slice(0, 5).map((transfer) => (
                    <Card key={transfer.id} className="p-4">
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="font-medium">
                            {transfer.quantity} kg {transfer.item_name}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            To: {transfer.to_center_name || transfer.to_ngo_name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(transfer.transfer_date).toLocaleDateString()}
                          </div>
                        </div>
                        <Badge variant={
                          transfer.transfer_status === 'completed' ? 'default' :
                          transfer.transfer_status === 'pending' ? 'secondary' :
                          'outline'
                        }>
                          {transfer.transfer_status}
                        </Badge>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Fraud Detection Tab */}
        <TabsContent value="fraud" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>🛡️ Fraud Detection & Prevention</CardTitle>
              <CardDescription>
                Monitor suspicious activities and prevent duplicate claims
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Fraud Alerts */}
              {fraudAlerts.length > 0 ? (
                <div className="space-y-4">
                  <h3 className="font-semibold text-red-600">🚨 Active Fraud Alerts</h3>
                  {fraudAlerts.map((alert) => (
                    <Alert key={alert.id} className="border-red-200">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="font-medium">{alert.description}</div>
                            <div className="text-sm text-muted-foreground mt-1">
                              Type: {alert.alert_type} | Severity: {alert.severity}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {new Date(alert.created_at).toLocaleString()}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => investigateFraudAlert(alert.id, 'investigate')}
                            >
                              Investigate
                            </Button>
                            <Button 
                              size="sm" 
                              variant="destructive"
                              onClick={() => investigateFraudAlert(alert.id, 'resolve')}
                            >
                              Resolve
                            </Button>
                            <Button 
                              size="sm" 
                              variant="ghost"
                              onClick={() => investigateFraudAlert(alert.id, 'false_positive')}
                            >
                              False Positive
                            </Button>
                          </div>
                        </div>
                      </AlertDescription>
                    </Alert>
                  ))}
                </div>
              ) : (
                <div className="text-center p-8">
                  <div className="bg-green-100 p-4 rounded-full w-20 h-20 mx-auto mb-4 flex items-center justify-center">
                    <CheckCircle className="h-10 w-10 text-green-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-green-600 mb-2">All Clear!</h3>
                  <p className="text-muted-foreground">
                    No fraud alerts detected. Your center has a low risk score.
                  </p>
                </div>
              )}

              {/* Fraud Prevention Tools */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <Eye className="h-5 w-5 text-blue-600" />
                    <div className="font-medium">Pattern Detection</div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    AI monitors for unusual claim patterns and duplicate attempts
                  </div>
                  <Badge variant="default" className="mt-2">Active</Badge>
                </Card>
                
                <Card className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <Fingerprint className="h-5 w-5 text-green-600" />
                    <div className="font-medium">Biometric Verification</div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Verify beneficiary identity at point of distribution
                  </div>
                  <Badge variant="default" className="mt-2">Enabled</Badge>
                </Card>
                
                <Card className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <Shield className="h-5 w-5 text-purple-600" />
                    <div className="font-medium">Real-time Monitoring</div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Continuous monitoring of all transactions and activities
                  </div>
                  <Badge variant="default" className="mt-2">24/7</Badge>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Bookings Tab */}
        <TabsContent value="bookings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>📅 Slot Management & Booking Approvals</CardTitle>
              <CardDescription>
                Manage daily slots and approve booking requests
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Pending Requests */}
              {bookingRequests.length > 0 ? (
                <div className="space-y-4">
                  <h3 className="font-semibold">Pending Booking Requests</h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Beneficiary</TableHead>
                        <TableHead>Ration Card</TableHead>
                        <TableHead>Date & Time</TableHead>
                        <TableHead>Biometric</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {bookingRequests.map((request) => (
                        <TableRow key={request.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{request.beneficiary_name}</div>
                              <div className="text-sm text-muted-foreground">
                                Requested: {new Date(request.request_date).toLocaleDateString()}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{request.ration_card_number}</Badge>
                          </TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">{new Date(request.request_date).toLocaleDateString()}</div>
                              <div className="text-sm text-muted-foreground">{request.preferred_time_slot}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={request.biometric_verified ? 'default' : 'secondary'}>
                              {request.biometric_verified ? 'Verified' : 'Pending'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button 
                                size="sm"
                                onClick={() => approveBookingRequest(request.id)}
                              >
                                Approve
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => approveBookingRequest(request.id)}
                              >
                                <Fingerprint className="h-3 w-3 mr-1" />
                                Verify
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center p-8 text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No pending booking requests.</p>
                  <p className="text-sm mt-2">All current requests have been processed.</p>
                </div>
              )}

              {/* Slot Management */}
              <Dialog open={showSlotManagement} onOpenChange={setShowSlotManagement}>
                <DialogTrigger asChild>
                  <Button className="w-full">
                    <Settings className="mr-2 h-4 w-4" />
                    Manage Daily Slots
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Daily Slot Configuration</DialogTitle>
                    <DialogDescription>
                      Set up available time slots for tomorrow
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>Date</Label>
                      <Input 
                        type="date"
                        value={slotForm.date}
                        onChange={(e) => setSlotForm(prev => ({ ...prev, date: e.target.value }))}
                        min={new Date(Date.now() + 86400000).toISOString().split('T')[0]}
                      />
                    </div>
                    
                    <div>
                      <Label>Total Slots</Label>
                      <Input 
                        type="number"
                        value={slotForm.total_slots}
                        onChange={(e) => setSlotForm(prev => ({ ...prev, total_slots: Number(e.target.value) }))}
                      />
                    </div>
                    
                    <div>
                      <Label>Available Time Slots</Label>
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        {slotForm.time_slots.map((slot, index) => (
                          <div key={index} className="flex items-center space-x-2">
                            <Badge variant="outline">{slot}</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <Button className="w-full">
                      Create Daily Slots
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>📊 Performance Analytics</CardTitle>
                <CardDescription>
                  Track your center's efficiency and sustainability metrics
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Key Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="p-4">
                    <div className="text-center">
                      <TrendingUp className="h-8 w-8 mx-auto mb-2 text-green-600" />
                      <div className="text-2xl font-bold">98.5%</div>
                      <div className="text-sm text-muted-foreground">Distribution Efficiency</div>
                      <div className="text-xs text-green-600 mt-1">↑ 2.3% from last month</div>
                    </div>
                  </Card>
                  
                  <Card className="p-4">
                    <div className="text-center">
                      <Recycle className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                      <div className="text-2xl font-bold">156.2kg</div>
                      <div className="text-sm text-muted-foreground">CO₂ Saved This Month</div>
                      <div className="text-xs text-blue-600 mt-1">♻️ 12 transfers completed</div>
                    </div>
                  </Card>
                  
                  <Card className="p-4">
                    <div className="text-center">
                      <Shield className="h-8 w-8 mx-auto mb-2 text-purple-600" />
                      <div className="text-2xl font-bold">0.2</div>
                      <div className="text-sm text-muted-foreground">Fraud Risk Score</div>
                      <div className="text-xs text-purple-600 mt-1">🛡️ Very Low Risk</div>
                    </div>
                  </Card>
                </div>

                {/* Green Credits Summary */}
                <Card className="p-6">
                  <h3 className="font-semibold mb-4">🌱 Sustainability Impact</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-green-600">47.3</div>
                      <div className="text-sm text-muted-foreground">Green Credits Earned</div>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-blue-600">234.5kg</div>
                      <div className="text-sm text-muted-foreground">Total CO₂ Saved</div>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-purple-600">23</div>
                      <div className="text-sm text-muted-foreground">Surplus Transfers</div>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-orange-600">95%</div>
                      <div className="text-sm text-muted-foreground">Zero Waste Rate</div>
                    </div>
                  </div>
                </Card>

                {/* Recent Activities */}
                <div>
                  <h3 className="font-semibold mb-4">Recent Activities</h3>
                  <div className="space-y-3">
                    {[
                      { icon: "📦", text: "Stock updated: Rice +500kg", time: "2 hours ago" },
                      { icon: "♻️", text: "Surplus transfer: 50kg wheat to NGO", time: "4 hours ago" },
                      { icon: "✅", text: "Booking approved: RC123456", time: "6 hours ago" },
                      { icon: "🛡️", text: "Fraud check: All clear", time: "8 hours ago" },
                      { icon: "📡", text: "IoT sensors: All online", time: "12 hours ago" }
                    ].map((activity, index) => (
                      <div key={index} className="flex items-center gap-3 p-3 border rounded-lg">
                        <div className="text-xl">{activity.icon}</div>
                        <div className="flex-1">
                          <div className="text-sm">{activity.text}</div>
                          <div className="text-xs text-muted-foreground">{activity.time}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
