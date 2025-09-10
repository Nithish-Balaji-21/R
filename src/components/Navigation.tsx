import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { NotificationCenter } from "@/components/NotificationCenter";
import { 
  Wheat, 
  Home, 
  Calendar, 
  Package, 
  Users, 
  Settings, 
  LogOut,
  UserCircle,
  BarChart3,
  Truck
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const Navigation = () => {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  const getNavItems = () => {
    const baseItems = [
      { icon: Home, label: "Dashboard", href: "/dashboard" },
    ];

    switch (profile?.role) {
      case "beneficiary":
        return [
          ...baseItems,
          // Route placeholders point back to dashboard in mock mode
          { icon: Calendar, label: "My Slots", href: "/dashboard" },
          { icon: Package, label: "My Rations", href: "/dashboard" },
        ];
      case "distributor":
        return [
          ...baseItems,
          { icon: Package, label: "Inventory", href: "/dashboard" },
          { icon: Calendar, label: "Distributions", href: "/dashboard" },
          { icon: Users, label: "Beneficiaries", href: "/dashboard" },
          { icon: Truck, label: "NGO Transfers", href: "/dashboard" },
        ];
      case "admin":
        return [
          ...baseItems,
          { icon: BarChart3, label: "Analytics", href: "/dashboard" },
          { icon: Package, label: "Inventory", href: "/dashboard" },
          { icon: Users, label: "Users", href: "/dashboard" },
          { icon: Settings, label: "Centers", href: "/dashboard" },
          { icon: Truck, label: "NGOs", href: "/dashboard" },
        ];
      default:
        return baseItems;
    }
  };

  const navItems = getNavItems();

  return (
    <nav className="bg-card border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          
          {/* Logo */}
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center">
              <Wheat className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg">Smart Ration 360°</span>
          </Link>

          {/* Navigation Items */}
          <div className="hidden md:flex items-center space-x-4">
            {navItems.map((item, index) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.href;
              
              return (
                <Link
                  key={`${item.label}-${index}`}
                  to={item.href}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* User Menu */}
          <div className="flex items-center gap-4">
            <NotificationCenter />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2">
                  <UserCircle className="h-5 w-5" />
                  <span className="hidden sm:block">{profile?.full_name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium">{profile?.full_name}</p>
                    <p className="text-xs text-muted-foreground">{profile?.email}</p>
                    <p className="text-xs text-primary font-medium capitalize">{profile?.role}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    Profile Settings
                  </Link>
                </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut} className="flex items-center gap-2 text-destructive">
                <LogOut className="h-4 w-4" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          </div>
        </div>
      </div>
    </nav>
  );
};