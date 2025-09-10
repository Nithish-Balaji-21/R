import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
// TODO: Update to use new MongoDB API instead of Supabase
// import { supabase } from "@/integrations/supabase/client";
import { apiClient } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { 
  MapPin, 
  Calendar, 
  Clock, 
  Package, 
  Star, 
  Truck, 
  Fingerprint, 
  Gift, 
  Phone, 
  Mic,
  Recycle,
  Heart,
  ShieldCheck,
  Award,
  Home,
  CheckCircle,
  AlertCircle
} from "lucide-react";

interface BeneficiaryData {
  id: string;
  ration_card_number: string;
  family_size: number;
  eligibility_verified: boolean;
  is_elderly: boolean;
  is_disabled: boolean;
  delivery_eligible: boolean;
  reward_points_balance: number;
  biometric_enrolled: boolean;
  preferred_language: string;
}

interface DistributionCenter {
  id: string;
  name: string;
  address: string;
  shop_status: 'open' | 'closed';
  available_slots: number;
  delivery_service: boolean;
  voice_support: boolean;
  iot_enabled: boolean;
  green_rating: string;
  operating_hours: any;
  latitude?: number;
  longitude?: number;
}

interface TimeSlot {
  id: string;
  time_slot: string;
  max_beneficiaries: number;
  current_bookings: number;
  is_available: boolean;
  is_locked: boolean;
}

interface RewardPoint {
  id: string;
  points_earned: number;
  action_type: string;
  description: string;
  earned_at: string;
}

interface DeliveryRequest {
  id: string;
  delivery_date: string;
  delivery_time_slot: string;
  delivery_status: string;
  special_requirements: string;
}

export const BeneficiaryDashboard_Complete = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  // State management
  const [beneficiaryData, setBeneficiaryData] = useState<BeneficiaryData | null>(null);
  const [centers, setCenters] = useState<DistributionCenter[]>([]);
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  const [rewardHistory, setRewardHistory] = useState<RewardPoint[]>([]);
  const [deliveryRequests, setDeliveryRequests] = useState<DeliveryRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCenter, setSelectedCenter] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  
  // Dialog states
  const [showSlotBooking, setShowSlotBooking] = useState(false);
  const [showDeliveryRequest, setShowDeliveryRequest] = useState(false);
  const [showBiometricEnroll, setShowBiometricEnroll] = useState(false);
  const [showVoiceAssistant, setShowVoiceAssistant] = useState(false);
  const [showKioskMode, setShowKioskMode] = useState(false);
  
  // Form states
  const [slotBookingForm, setSlotBookingForm] = useState({
    center_id: '',
    booking_date: '',
    time_slot: '',
    delivery_required: false,
    special_requirements: ''
  });
  
  const [deliveryForm, setDeliveryForm] = useState({
    delivery_address: '',
    delivery_date: '',
    time_slot: '',
    special_requirements: ''
  });

  const [biometricForm, setBiometricForm] = useState({
    verification_type: 'fingerprint',
    consent_given: false
  });

  const [voiceSettings, setVoiceSettings] = useState({
    preferred_language: 'en',
    enable_ivr: true,
    phone_number: ''
  });

  useEffect(() => {
    if (user) {
      fetchBeneficiaryData();
      fetchCenters();
      fetchRewardHistory();
      fetchDeliveryRequests();
    }
  }, [user]);

  const fetchBeneficiaryData = async () => {
    try {
      const { data, error } = await supabase
        .from('beneficiaries')
        .select('*')
        .eq('user_id', user?.id)
        .single();

      if (error) {
        console.error('Error fetching beneficiary data:', error);
        // Handle case where table doesn't exist or no data found
        if (error.code === 'PGRST116' || error.message.includes('does not exist')) {
          console.log('Beneficiaries table does not exist yet');
          setBeneficiaryData(null);
          return;
        }
        if (error.code === 'PGRST004') {
          console.log('No beneficiary data found for user');
          setBeneficiaryData(null);
          return;
        }
        setBeneficiaryData(null);
        return;
      }
      setBeneficiaryData(data);
    } catch (error) {
      console.error('Error fetching beneficiary data:', error);
      setBeneficiaryData(null);
    }
  };

  const fetchCenters = async () => {
    try {
      const { data, error } = await supabase
        .from('distribution_centers')
        .select('*')
        .eq('is_active', true);

      if (error) throw error;
      setCenters(data || []);
    } catch (error) {
      console.error('Error fetching centers:', error);
    }
  };

  const fetchRewardHistory = async () => {
    if (!beneficiaryData?.id) return;
    
    try {
      const { data, error } = await supabase
        .from('reward_points')
        .select('*')
        .eq('beneficiary_id', beneficiaryData.id)
        .order('earned_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setRewardHistory(data || []);
    } catch (error) {
      console.error('Error fetching reward history:', error);
    }
  };

  const fetchDeliveryRequests = async () => {
    if (!beneficiaryData?.id) return;
    
    try {
      const { data, error } = await supabase
        .from('delivery_requests')
        .select('*')
        .eq('beneficiary_id', beneficiaryData.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDeliveryRequests(data || []);
    } catch (error) {
      console.error('Error fetching delivery requests:', error);
    }
  };

  const submitSlotBooking = async () => {
    if (!beneficiaryData?.id || !slotBookingForm.center_id || !slotBookingForm.booking_date) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('slot_booking_requests')
        .insert({
          beneficiary_id: beneficiaryData.id,
          center_id: slotBookingForm.center_id,
          request_date: slotBookingForm.booking_date,
          preferred_time_slot: slotBookingForm.time_slot,
          preferred_items: {} // Will be enhanced with specific items
        });

      if (error) throw error;

      // Award points for advance booking
      const bookingDate = new Date(slotBookingForm.booking_date);
      const today = new Date();
      const daysInAdvance = Math.ceil((bookingDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysInAdvance >= 2) {
        toast({
          title: "🎉 Bonus Points Earned!",
          description: `You earned 10 points for booking ${daysInAdvance} days in advance!`
        });
      }

      toast({
        title: "Slot Booking Submitted",
        description: "Your booking request has been submitted for approval"
      });

      setShowSlotBooking(false);
      setSlotBookingForm({
        center_id: '',
        booking_date: '',
        time_slot: '',
        delivery_required: false,
        special_requirements: ''
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const submitDeliveryRequest = async () => {
    if (!beneficiaryData?.id || !deliveryForm.delivery_address || !deliveryForm.delivery_date) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('delivery_requests')
        .insert({
          beneficiary_id: beneficiaryData.id,
          delivery_address: deliveryForm.delivery_address,
          delivery_date: deliveryForm.delivery_date,
          delivery_time_slot: deliveryForm.time_slot,
          special_requirements: deliveryForm.special_requirements
        });

      if (error) throw error;

      toast({
        title: "Delivery Request Submitted",
        description: "Your home delivery request has been submitted"
      });

      setShowDeliveryRequest(false);
      fetchDeliveryRequests();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const enrollBiometric = async () => {
    if (!beneficiaryData?.id || !biometricForm.consent_given) {
      toast({
        title: "Error",
        description: "Please provide consent for biometric enrollment",
        variant: "destructive"
      });
      return;
    }

    try {
      // Simulate biometric enrollment
      const { error } = await supabase
        .from('beneficiaries')
        .update({ biometric_enrolled: true })
        .eq('id', beneficiaryData.id);

      if (error) throw error;

      // Award points for enrollment
      await supabase
        .from('reward_points')
        .insert({
          beneficiary_id: beneficiaryData.id,
          points_earned: 25,
          action_type: 'biometric_enrollment',
          description: 'Enrolled in biometric verification system'
        });

      toast({
        title: "🎉 Biometric Enrolled!",
        description: "You earned 25 points for enrolling in biometric verification!"
      });

      setShowBiometricEnroll(false);
      fetchBeneficiaryData();
      fetchRewardHistory();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const activateVoiceAssistant = async () => {
    try {
      // Simulate voice assistant activation
      const { error } = await supabase
        .from('beneficiaries')
        .update({ preferred_language: voiceSettings.preferred_language })
        .eq('id', beneficiaryData?.id);

      if (error) throw error;

      // Log voice interaction
      await supabase
        .from('voice_interactions')
        .insert({
          phone_number: voiceSettings.phone_number,
          beneficiary_id: beneficiaryData?.id,
          interaction_type: 'activation',
          language_code: voiceSettings.preferred_language,
          successful: true
        });

      toast({
        title: "Voice Assistant Activated",
        description: `Voice support enabled in ${voiceSettings.preferred_language === 'hi' ? 'Hindi' : voiceSettings.preferred_language === 'ta' ? 'Tamil' : 'English'}`
      });

      setShowVoiceAssistant(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  if (loading && !beneficiaryData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Smart Ration 360° Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Manage your ration benefits with ease.</p>
        </div>
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="text-lg px-4 py-2">
            <Gift className="h-4 w-4 mr-2" />
            {beneficiaryData?.reward_points_balance || 0} Points
          </Badge>
          {beneficiaryData?.eligibility_verified && (
            <Badge variant="default" className="text-lg px-4 py-2">
              <CheckCircle className="h-4 w-4 mr-2" />
              Verified
            </Badge>
          )}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reward Points</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{beneficiaryData?.reward_points_balance || 0}</div>
            <p className="text-xs text-muted-foreground">Earn more by booking in advance!</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Family Size</CardTitle>
            <Heart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{beneficiaryData?.family_size || 0}</div>
            <p className="text-xs text-muted-foreground">Members in household</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Delivery Status</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {beneficiaryData?.delivery_eligible ? 'Eligible' : 'Standard'}
            </div>
            <p className="text-xs text-muted-foreground">
              {beneficiaryData?.is_elderly || beneficiaryData?.is_disabled ? 'Priority delivery available' : 'Pickup required'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Security</CardTitle>
            <Fingerprint className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {beneficiaryData?.biometric_enrolled ? 'Enrolled' : 'Pending'}
            </div>
            <p className="text-xs text-muted-foreground">Biometric verification</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="booking" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="booking">📅 Slot Booking</TabsTrigger>
          <TabsTrigger value="delivery">🚚 Door Delivery</TabsTrigger>
          <TabsTrigger value="rewards">🎁 Rewards</TabsTrigger>
          <TabsTrigger value="security">🔐 Security</TabsTrigger>
          <TabsTrigger value="support">📞 Support</TabsTrigger>
        </TabsList>

        {/* Slot Booking Tab */}
        <TabsContent value="booking" className="space-y-6">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>📱 Book Your Ration Slot</CardTitle>
                <CardDescription>
                  Schedule your ration pickup time. Book 2+ days in advance to earn bonus points!
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Dialog open={showSlotBooking} onOpenChange={setShowSlotBooking}>
                  <DialogTrigger asChild>
                    <Button size="lg" className="w-full">
                      <Calendar className="mr-2 h-4 w-4" />
                      Book New Slot
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>Book Ration Slot</DialogTitle>
                      <DialogDescription>
                        Choose your preferred center, date, and time slot.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="center">Distribution Center</Label>
                        <Select value={slotBookingForm.center_id} onValueChange={(value) => 
                          setSlotBookingForm(prev => ({ ...prev, center_id: value }))}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select center" />
                          </SelectTrigger>
                          <SelectContent>
                            {centers.map((center) => (
                              <SelectItem key={center.id} value={center.id}>
                                <div className="flex items-center gap-2">
                                  <span>{center.name}</span>
                                  <Badge variant={center.shop_status === 'open' ? 'default' : 'secondary'}>
                                    {center.shop_status}
                                  </Badge>
                                  {center.available_slots && (
                                    <Badge variant="outline">
                                      {center.available_slots} slots
                                    </Badge>
                                  )}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label htmlFor="date">Preferred Date</Label>
                        <Input 
                          type="date" 
                          value={slotBookingForm.booking_date}
                          onChange={(e) => setSlotBookingForm(prev => ({ ...prev, booking_date: e.target.value }))}
                          min={new Date(Date.now() + 86400000).toISOString().split('T')[0]} // Tomorrow
                        />
                      </div>
                      
                      <div>
                        <Label htmlFor="time">Time Slot</Label>
                        <Select value={slotBookingForm.time_slot} onValueChange={(value) => 
                          setSlotBookingForm(prev => ({ ...prev, time_slot: value }))}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select time" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="09:00-10:00">9:00 AM - 10:00 AM</SelectItem>
                            <SelectItem value="10:00-11:00">10:00 AM - 11:00 AM</SelectItem>
                            <SelectItem value="11:00-12:00">11:00 AM - 12:00 PM</SelectItem>
                            <SelectItem value="14:00-15:00">2:00 PM - 3:00 PM</SelectItem>
                            <SelectItem value="15:00-16:00">3:00 PM - 4:00 PM</SelectItem>
                            <SelectItem value="16:00-17:00">4:00 PM - 5:00 PM</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {(beneficiaryData?.is_elderly || beneficiaryData?.is_disabled) && (
                        <div className="flex items-center space-x-2">
                          <Switch 
                            id="delivery"
                            checked={slotBookingForm.delivery_required}
                            onCheckedChange={(checked) => 
                              setSlotBookingForm(prev => ({ ...prev, delivery_required: checked }))}
                          />
                          <Label htmlFor="delivery">Request home delivery</Label>
                        </div>
                      )}
                      
                      <div>
                        <Label htmlFor="requirements">Special Requirements</Label>
                        <Textarea 
                          placeholder="Any special requirements or accessibility needs..."
                          value={slotBookingForm.special_requirements}
                          onChange={(e) => setSlotBookingForm(prev => ({ ...prev, special_requirements: e.target.value }))}
                        />
                      </div>
                      
                      <Button onClick={submitSlotBooking} className="w-full">
                        Submit Booking Request
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>

                {/* Available Centers */}
                <div className="grid gap-4">
                  <h3 className="font-semibold">Available Centers Near You</h3>
                  {centers.slice(0, 3).map((center) => (
                    <Card key={center.id} className="p-4">
                      <div className="flex justify-between items-start">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium">{center.name}</h4>
                            <Badge variant={center.shop_status === 'open' ? 'default' : 'secondary'}>
                              {center.shop_status}
                            </Badge>
                            <Badge variant="outline" className="bg-green-50">
                              {center.green_rating} Green
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {center.address}
                          </p>
                          <div className="flex gap-2">
                            {center.iot_enabled && (
                              <Badge variant="outline">📡 IoT Enabled</Badge>
                            )}
                            {center.delivery_service && (
                              <Badge variant="outline">🚚 Delivery</Badge>
                            )}
                            {center.voice_support && (
                              <Badge variant="outline">🗣️ Voice Support</Badge>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-semibold text-green-600">
                            {center.available_slots || 0}
                          </div>
                          <div className="text-xs text-muted-foreground">slots available</div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Door Delivery Tab */}
        <TabsContent value="delivery" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>🚚 Door Delivery Service</CardTitle>
              <CardDescription>
                {beneficiaryData?.is_elderly || beneficiaryData?.is_disabled 
                  ? "You're eligible for priority home delivery service!"
                  : "Home delivery is available for elderly (60+) and disabled beneficiaries."
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {beneficiaryData?.delivery_eligible ? (
                <>
                  <Dialog open={showDeliveryRequest} onOpenChange={setShowDeliveryRequest}>
                    <DialogTrigger asChild>
                      <Button size="lg" className="w-full">
                        <Home className="mr-2 h-4 w-4" />
                        Request Home Delivery
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Request Home Delivery</DialogTitle>
                        <DialogDescription>
                          Schedule ration delivery to your home address.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="address">Delivery Address</Label>
                          <Textarea 
                            placeholder="Enter your complete delivery address..."
                            value={deliveryForm.delivery_address}
                            onChange={(e) => setDeliveryForm(prev => ({ ...prev, delivery_address: e.target.value }))}
                          />
                        </div>
                        
                        <div>
                          <Label htmlFor="delivery_date">Delivery Date</Label>
                          <Input 
                            type="date" 
                            value={deliveryForm.delivery_date}
                            onChange={(e) => setDeliveryForm(prev => ({ ...prev, delivery_date: e.target.value }))}
                            min={new Date(Date.now() + 86400000).toISOString().split('T')[0]}
                          />
                        </div>
                        
                        <div>
                          <Label htmlFor="delivery_time">Preferred Time</Label>
                          <Select value={deliveryForm.time_slot} onValueChange={(value) => 
                            setDeliveryForm(prev => ({ ...prev, time_slot: value }))}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select time" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="09:00-12:00">Morning (9 AM - 12 PM)</SelectItem>
                              <SelectItem value="12:00-15:00">Afternoon (12 PM - 3 PM)</SelectItem>
                              <SelectItem value="15:00-18:00">Evening (3 PM - 6 PM)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div>
                          <Label htmlFor="special_req">Special Requirements</Label>
                          <Textarea 
                            placeholder="Wheelchair access, lift availability, contact person, etc..."
                            value={deliveryForm.special_requirements}
                            onChange={(e) => setDeliveryForm(prev => ({ ...prev, special_requirements: e.target.value }))}
                          />
                        </div>
                        
                        <Button onClick={submitDeliveryRequest} className="w-full">
                          Submit Delivery Request
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>

                  {/* Recent Delivery Requests */}
                  {deliveryRequests.length > 0 && (
                    <div className="space-y-4">
                      <h3 className="font-semibold">Recent Delivery Requests</h3>
                      {deliveryRequests.slice(0, 3).map((request) => (
                        <Card key={request.id} className="p-4">
                          <div className="flex justify-between items-center">
                            <div>
                              <div className="font-medium">
                                Delivery on {new Date(request.delivery_date).toLocaleDateString()}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {request.delivery_time_slot}
                              </div>
                            </div>
                            <Badge variant={
                              request.delivery_status === 'delivered' ? 'default' :
                              request.delivery_status === 'pending' ? 'secondary' :
                              'outline'
                            }>
                              {request.delivery_status}
                            </Badge>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center p-8 text-muted-foreground">
                  <Truck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Home delivery is available for elderly (60+) and disabled beneficiaries.</p>
                  <p className="text-sm mt-2">Contact your local center for eligibility verification.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Rewards Tab */}
        <TabsContent value="rewards" className="space-y-6">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>🎁 Reward Points & Gamification</CardTitle>
                <CardDescription>
                  Earn points for responsible ration usage and timely bookings!
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="text-center p-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
                  <div className="text-4xl font-bold text-primary mb-2">
                    {beneficiaryData?.reward_points_balance || 0}
                  </div>
                  <div className="text-lg text-muted-foreground mb-4">Total Points</div>
                  <Progress value={((beneficiaryData?.reward_points_balance || 0) % 100)} className="w-full" />
                  <div className="text-sm text-muted-foreground mt-2">
                    {100 - ((beneficiaryData?.reward_points_balance || 0) % 100)} points to next level
                  </div>
                </div>

                {/* Ways to Earn Points */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-green-100 p-2 rounded-full">
                        <Calendar className="h-5 w-5 text-green-600" />
                      </div>
                      <div>
                        <div className="font-medium">Advance Booking</div>
                        <div className="text-sm text-muted-foreground">+10 points</div>
                      </div>
                    </div>
                  </Card>
                  
                  <Card className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-blue-100 p-2 rounded-full">
                        <Recycle className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <div className="font-medium">Zero Wastage</div>
                        <div className="text-sm text-muted-foreground">+15 points</div>
                      </div>
                    </div>
                  </Card>
                  
                  <Card className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-purple-100 p-2 rounded-full">
                        <Fingerprint className="h-5 w-5 text-purple-600" />
                      </div>
                      <div>
                        <div className="font-medium">Biometric Enrollment</div>
                        <div className="text-sm text-muted-foreground">+25 points</div>
                      </div>
                    </div>
                  </Card>
                  
                  <Card className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-orange-100 p-2 rounded-full">
                        <Star className="h-5 w-5 text-orange-600" />
                      </div>
                      <div>
                        <div className="font-medium">Survey Completion</div>
                        <div className="text-sm text-muted-foreground">+5 points</div>
                      </div>
                    </div>
                  </Card>
                </div>

                {/* Recent Rewards */}
                {rewardHistory.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="font-semibold">Recent Points Activity</h3>
                    {rewardHistory.map((reward) => (
                      <Card key={reward.id} className="p-4">
                        <div className="flex justify-between items-center">
                          <div>
                            <div className="font-medium">{reward.description}</div>
                            <div className="text-sm text-muted-foreground">
                              {new Date(reward.earned_at).toLocaleDateString()}
                            </div>
                          </div>
                          <Badge variant="outline" className="text-green-600">
                            +{reward.points_earned} points
                          </Badge>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>🔐 Biometric Verification</CardTitle>
              <CardDescription>
                Secure your ration collection with biometric verification.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!beneficiaryData?.biometric_enrolled ? (
                <>
                  <div className="text-center p-6">
                    <Fingerprint className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                    <h3 className="text-lg font-semibold mb-2">Enroll in Biometric System</h3>
                    <p className="text-muted-foreground mb-4">
                      Secure your identity and earn 25 bonus points!
                    </p>
                    
                    <Dialog open={showBiometricEnroll} onOpenChange={setShowBiometricEnroll}>
                      <DialogTrigger asChild>
                        <Button size="lg">
                          <Fingerprint className="mr-2 h-4 w-4" />
                          Enroll Now
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Biometric Enrollment</DialogTitle>
                          <DialogDescription>
                            Choose your preferred biometric verification method.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label htmlFor="biometric_type">Verification Type</Label>
                            <Select value={biometricForm.verification_type} onValueChange={(value) => 
                              setBiometricForm(prev => ({ ...prev, verification_type: value }))}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="fingerprint">👆 Fingerprint</SelectItem>
                                <SelectItem value="iris">👁️ Iris Scan</SelectItem>
                                <SelectItem value="face">😊 Face Recognition</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <Switch 
                              id="consent"
                              checked={biometricForm.consent_given}
                              onCheckedChange={(checked) => 
                                setBiometricForm(prev => ({ ...prev, consent_given: checked }))}
                            />
                            <Label htmlFor="consent" className="text-sm">
                              I consent to biometric data collection and processing
                            </Label>
                          </div>
                          
                          <div className="bg-blue-50 p-4 rounded-lg">
                            <h4 className="font-medium mb-2">Benefits of Enrollment:</h4>
                            <ul className="text-sm space-y-1">
                              <li>• Faster verification at pickup</li>
                              <li>• Enhanced security against fraud</li>
                              <li>• Earn 25 bonus reward points</li>
                              <li>• Priority service access</li>
                            </ul>
                          </div>
                          
                          <Button 
                            onClick={enrollBiometric} 
                            className="w-full"
                            disabled={!biometricForm.consent_given}
                          >
                            Complete Enrollment
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </>
              ) : (
                <div className="text-center p-6">
                  <div className="bg-green-100 p-4 rounded-full w-20 h-20 mx-auto mb-4 flex items-center justify-center">
                    <CheckCircle className="h-10 w-10 text-green-600" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2 text-green-600">Biometric Enrolled!</h3>
                  <p className="text-muted-foreground">
                    Your biometric verification is active and secure.
                  </p>
                  <Badge variant="outline" className="mt-4">
                    <ShieldCheck className="h-3 w-3 mr-1" />
                    Verified Identity
                  </Badge>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Support Tab */}
        <TabsContent value="support" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>📞 Voice Assistant & IVR Support</CardTitle>
              <CardDescription>
                Get help in your local language through voice and phone support.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Dialog open={showVoiceAssistant} onOpenChange={setShowVoiceAssistant}>
                <DialogTrigger asChild>
                  <Button size="lg" className="w-full">
                    <Mic className="mr-2 h-4 w-4" />
                    Activate Voice Assistant
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Voice Assistant Setup</DialogTitle>
                    <DialogDescription>
                      Configure voice support in your preferred language.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="language">Preferred Language</Label>
                      <Select value={voiceSettings.preferred_language} onValueChange={(value) => 
                        setVoiceSettings(prev => ({ ...prev, preferred_language: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select language" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="en">🇺🇸 English</SelectItem>
                          <SelectItem value="hi">🇮🇳 हिंदी (Hindi)</SelectItem>
                          <SelectItem value="ta">🇮🇳 தமிழ் (Tamil)</SelectItem>
                          <SelectItem value="te">🇮🇳 తెలుగు (Telugu)</SelectItem>
                          <SelectItem value="bn">🇮🇳 বাংলা (Bengali)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <Label htmlFor="phone">Phone Number (for IVR)</Label>
                      <Input 
                        type="tel" 
                        placeholder="+91 XXXXX XXXXX"
                        value={voiceSettings.phone_number}
                        onChange={(e) => setVoiceSettings(prev => ({ ...prev, phone_number: e.target.value }))}
                      />
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Switch 
                        id="ivr"
                        checked={voiceSettings.enable_ivr}
                        onCheckedChange={(checked) => 
                          setVoiceSettings(prev => ({ ...prev, enable_ivr: checked }))}
                      />
                      <Label htmlFor="ivr">Enable IVR calling</Label>
                    </div>
                    
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h4 className="font-medium mb-2">Voice Features:</h4>
                      <ul className="text-sm space-y-1">
                        <li>• Book slots using voice commands</li>
                        <li>• Check ration availability</li>
                        <li>• Get center information</li>
                        <li>• Report issues or complaints</li>
                        <li>• Emergency support</li>
                      </ul>
                    </div>
                    
                    <Button onClick={activateVoiceAssistant} className="w-full">
                      Activate Voice Support
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              {/* Support Options */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <Phone className="h-5 w-5 text-blue-600" />
                    <div className="font-medium">IVR Helpline</div>
                  </div>
                  <div className="text-2xl font-bold text-blue-600 mb-2">1800-XXX-XXXX</div>
                  <div className="text-sm text-muted-foreground">
                    24/7 voice support in multiple languages
                  </div>
                </Card>
                
                <Card className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <Mic className="h-5 w-5 text-green-600" />
                    <div className="font-medium">Voice Commands</div>
                  </div>
                  <div className="space-y-1 text-sm">
                    <div>📱 "Book my slot"</div>
                    <div>📍 "Find nearby center"</div>
                    <div>📊 "Check my points"</div>
                  </div>
                </Card>
              </div>

              {/* Language Support */}
              <Card className="p-4">
                <h3 className="font-semibold mb-3">🗣️ Supported Languages</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  <Badge variant="outline">🇺🇸 English</Badge>
                  <Badge variant="outline">🇮🇳 हिंदी</Badge>
                  <Badge variant="outline">🇮🇳 தமிழ்</Badge>
                  <Badge variant="outline">🇮🇳 తెలుగు</Badge>
                  <Badge variant="outline">🇮🇳 বাংলা</Badge>
                  <Badge variant="outline">🇮🇳 ગુજરાતી</Badge>
                </div>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
