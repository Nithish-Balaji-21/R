import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { supabase } from "@/integrations/supabase/client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/use-toast";
import { Wheat, Users, Shield } from "lucide-react";

export default function Auth() {
  const { user, signUp, signIn } = useAuth();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    fullName: "",
    phone: "",
    address: "",
    pincode: "",
    role: "beneficiary"
  });
  const [otpPhase, setOtpPhase] = useState<'enter_card' | 'enter_otp'>('enter_card');
  const [rationCardId, setRationCardId] = useState("");
  const [otpValue, setOtpValue] = useState("");
  const [otpSessionId, setOtpSessionId] = useState<string | null>(null);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const { error } = await signUp(
      formData.email,
      formData.password,
      {
        full_name: formData.fullName,
        role: formData.role,
        phone: formData.phone,
        address: formData.address,
        pincode: formData.pincode
      }
    );

    if (error) {
      toast({
        title: "Sign Up Failed",
        description: error.message,
        variant: "destructive"
      });
    } else {
      toast({
        title: "Account created",
        description: "You can sign in now.",
      });
    }

    setIsLoading(false);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const { error } = await signIn(formData.email, formData.password);

    if (error) {
      toast({
        title: "Sign In Failed",
        description: error.message,
        variant: "destructive"
      });
    }

    setIsLoading(false);
  };

  // Ration Card + OTP flow (magic link via SMS/Email or OTP verify)
  const startOtpLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rationCardId) return;
    setIsLoading(true);
    try {
      // Look up beneficiary by ration card number
      const { data: beneficiary, error } = await supabase
        .from('beneficiaries')
        .select('id, user_id, ration_card_number')
        .eq('ration_card_number', rationCardId)
        .maybeSingle();

      if (error || !beneficiary) {
        throw new Error('Ration card not found.');
      }

      // Fetch profile to get phone/email for OTP delivery
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, phone, email')
        .eq('id', beneficiary.user_id)
        .maybeSingle();

      if (profileError || !profile) {
        throw new Error('Linked profile not found.');
      }

      // Use Supabase OTP to phone if available, else email as fallback
      if (profile.phone) {
        const { data: otpStart, error: otpErr } = await supabase.auth.signInWithOtp({
          phone: profile.phone,
          options: { channel: 'sms' }
        });
        if (otpErr) throw otpErr;
        setOtpSessionId(otpStart?.session?.access_token || 'sms');
      } else if (profile.email) {
        const { data: otpStart, error: otpErr } = await supabase.auth.signInWithOtp({
          email: profile.email,
          options: { emailRedirectTo: window.location.origin }
        });
        if (otpErr) throw otpErr;
        setOtpSessionId(otpStart?.session?.access_token || 'email');
      } else {
        throw new Error('No phone or email on file for OTP.');
      }

      setOtpPhase('enter_otp');
      toast({ title: 'OTP sent', description: 'Enter the code you received.' });
    } catch (err: any) {
      toast({ title: 'OTP start failed', description: err.message, variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpValue) return;
    setIsLoading(true);
    try {
      // Try phone verification first
      const { error: verifyErr } = await supabase.auth.verifyOtp({
        token: otpValue,
        type: 'sms'
      });

      if (verifyErr) {
        // Fallback to email token
        const { error: emailErr } = await supabase.auth.verifyOtp({
          token: otpValue,
          type: 'email'
        });
        if (emailErr) throw verifyErr;
      }

      toast({ title: 'Logged in', description: 'OTP verification successful.' });
    } catch (err: any) {
      toast({ title: 'OTP verification failed', description: err.message, variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 gap-8 items-center">
        
        {/* Branding Side */}
        <div className="space-y-6 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-3">
            <div className="h-12 w-12 bg-primary rounded-lg flex items-center justify-center">
              <Wheat className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Smart Ration 360°</h1>
              <p className="text-sm text-muted-foreground">Streamlined Distribution System</p>
            </div>
          </div>
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Revolutionizing Ration Distribution</h2>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-primary" />
                <span className="text-sm">AI-powered slot allocation</span>
              </div>
              <div className="flex items-center gap-3">
                <Shield className="h-5 w-5 text-primary" />
                <span className="text-sm">Real-time inventory tracking</span>
              </div>
              <div className="flex items-center gap-3">
                <Wheat className="h-5 w-5 text-primary" />
                <span className="text-sm">Smart surplus redistribution</span>
              </div>
            </div>
          </div>
        </div>

        {/* Auth Form */}
        <Card className="w-full max-w-md mx-auto">
          <CardHeader>
            <CardTitle>Welcome</CardTitle>
            <CardDescription>
              Sign in to access your Smart Ration 360° account
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="signin" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="signin">Sign In</TabsTrigger>
                <TabsTrigger value="signup">Sign Up</TabsTrigger>
              </TabsList>
              
              <TabsContent value="signin">
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signin-email">Email</Label>
                    <Input
                      id="signin-email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signin-password">Password</Label>
                    <Input
                      id="signin-password"
                      type="password"
                      required
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? "Signing In..." : "Sign In"}
                  </Button>
                </form>

                {/* Alternate: Ration Card + OTP */}
                <div className="relative my-6">
                  <div className="w-full border-t" />
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-card px-3 text-xs text-muted-foreground">or</div>
                </div>
                {otpPhase === 'enter_card' ? (
                  <form onSubmit={startOtpLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="ration-card">Ration Card Number</Label>
                      <Input id="ration-card" value={rationCardId} onChange={(e) => setRationCardId(e.target.value)} placeholder="e.g., TN-XX-XXXX-XXXX" />
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading || !rationCardId}>
                      {isLoading ? 'Sending OTP...' : 'Login with OTP'}
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={verifyOtp} className="space-y-4">
                    <div className="space-y-2">
                      <Label>Enter OTP</Label>
                      <InputOTP maxLength={6} value={otpValue} onChange={setOtpValue}>
                        <InputOTPGroup>
                          <InputOTPSlot index={0} />
                          <InputOTPSlot index={1} />
                          <InputOTPSlot index={2} />
                          <InputOTPSlot index={3} />
                          <InputOTPSlot index={4} />
                          <InputOTPSlot index={5} />
                        </InputOTPGroup>
                      </InputOTP>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="secondary" type="button" onClick={() => setOtpPhase('enter_card')} className="w-1/3">Back</Button>
                      <Button type="submit" className="w-2/3" disabled={isLoading || otpValue.length !== 6}>
                        {isLoading ? 'Verifying...' : 'Verify & Login'}
                      </Button>
                    </div>
                  </form>
                )}
              </TabsContent>
              
              <TabsContent value="signup">
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-name">Full Name</Label>
                    <Input
                      id="signup-name"
                      required
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-phone">Phone</Label>
                    <Input
                      id="signup-phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-address">Address</Label>
                    <Input
                      id="signup-address"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-pincode">Pincode</Label>
                    <Input
                      id="signup-pincode"
                      value={formData.pincode}
                      onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Role</Label>
                    <Select value={formData.role} onValueChange={(value) => setFormData({ ...formData, role: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="beneficiary">Beneficiary</SelectItem>
                        <SelectItem value="distributor">Distributor</SelectItem>
                        <SelectItem value="admin">Administrator</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Password</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      required
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? "Creating Account..." : "Create Account"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}