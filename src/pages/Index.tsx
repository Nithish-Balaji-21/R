import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Wheat, Users, Shield, BarChart3, Smartphone, Globe } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";

const Index = () => {
  const { user } = useAuth();

  // If user is already logged in, redirect to dashboard
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center">
                <Wheat className="h-4 w-4 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold">Smart Ration 360°</h1>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/auth">
                <Button variant="outline">Sign In</Button>
              </Link>
              <Link to="/auth">
                <Button>Get Started</Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-6">
            Revolutionizing{" "}
            <span className="text-primary">Ration Distribution</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto">
            Streamline ration distribution with AI-powered allocation, real-time tracking, 
            and smart surplus redistribution for efficient food security management.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/auth">
              <Button size="lg" className="w-full sm:w-auto">
                Start Distributing
              </Button>
            </Link>
            <Link to="/auth">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                Register as Beneficiary
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Comprehensive Features</h2>
            <p className="text-xl text-muted-foreground">
              Everything you need for efficient ration distribution
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="text-center p-6">
              <div className="h-16 w-16 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <BarChart3 className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">AI-Powered Allocation</h3>
              <p className="text-muted-foreground">
                Smart slot allocation based on family size, location, and availability patterns.
              </p>
            </div>

            <div className="text-center p-6">
              <div className="h-16 w-16 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Globe className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Real-Time Tracking</h3>
              <p className="text-muted-foreground">
                Monitor inventory levels, distribution progress, and system health in real-time.
              </p>
            </div>

            <div className="text-center p-6">
              <div className="h-16 w-16 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Smartphone className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">IoT Integration</h3>
              <p className="text-muted-foreground">
                Smart sensors for automated inventory tracking and quality monitoring.
              </p>
            </div>

            <div className="text-center p-6">
              <div className="h-16 w-16 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Users className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Multi-Role Access</h3>
              <p className="text-muted-foreground">
                Tailored interfaces for beneficiaries, distributors, and administrators.
              </p>
            </div>

            <div className="text-center p-6">
              <div className="h-16 w-16 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Shield className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Secure & Compliant</h3>
              <p className="text-muted-foreground">
                Bank-level security with complete audit trails and compliance reporting.
              </p>
            </div>

            <div className="text-center p-6">
              <div className="h-16 w-16 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Wheat className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Surplus Redistribution</h3>
              <p className="text-muted-foreground">
                Automatic surplus detection and redistribution to NGOs and food banks.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary text-primary-foreground">
        <div className="max-w-4xl mx-auto text-center px-4">
          <h2 className="text-3xl font-bold mb-4">
            Ready to Transform Food Distribution?
          </h2>
          <p className="text-xl mb-8 opacity-90">
            Join thousands of organizations already using Smart Ration 360° to 
            efficiently manage their food distribution programs.
          </p>
          <Link to="/auth">
            <Button size="lg" variant="secondary">
              Get Started Today
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center">
                <Wheat className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold">Smart Ration 360°</span>
            </div>
            <p className="text-muted-foreground">
              Streamlining food distribution for a hunger-free world.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
