import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  LayoutDashboard,
  ScanLine,
  Inbox,
  Bell,
  Leaf,
  User as UserIcon,
  ClipboardList,
  Map,
  BarChart3,
  ShieldCheck,
  Store,
  LogOut,
  Wifi,
  WifiOff,
  CircleDot,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useAuth } from "@/hooks/use-auth";
import type { Role } from "@/types";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface NavItem {
  title: string;
  url: string;
  icon: typeof LayoutDashboard;
}

const NAV: Record<Role, { label: string; items: NavItem[] }[]> = {
  farmer: [
    {
      label: "Field operations",
      items: [
        { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
        { title: "Scan plant", url: "/scan", icon: ScanLine },
        { title: "Pending queue", url: "/queue", icon: Inbox },
        { title: "Treatments", url: "/treatments", icon: ClipboardList },
        { title: "Marketplace", url: "/marketplace", icon: Store },
        { title: "Alerts", url: "/alerts", icon: Bell },
      ],
    },
  ],
  expert: [
    {
      label: "Agronomy desk",
      items: [
        { title: "Review queue", url: "/expert/dashboard", icon: LayoutDashboard },
      ],
    },
  ],
  admin: [
    {
      label: "National surveillance",
      items: [
        { title: "Command center", url: "/admin/dashboard", icon: ShieldCheck },
        { title: "Outbreak heatmap", url: "/admin/heatmap", icon: Map },
        { title: "Regional analytics", url: "/admin/analytics", icon: BarChart3 },
      ],
    },
  ],
};

function AppSidebar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [online, setOnline] = useState(true);
  if (!user) return null;
  const groups = NAV[user.role];

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b">
        <Link to="/" className="flex items-center gap-2 px-2 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Leaf className="h-4 w-4" />
          </div>
          <div className="flex flex-col leading-tight group-data-[collapsible=icon]:hidden">
            <span className="text-sm font-semibold">Agrotify</span>
            <span className="text-[11px] text-muted-foreground">Crop intelligence</span>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        {groups.map((g) => (
          <SidebarGroup key={g.label}>
            <SidebarGroupLabel>{g.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {g.items.map((item) => {
                  const active = pathname === item.url;
                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton asChild isActive={active}>
                        <Link to={item.url}>
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="border-t">
        <button
          onClick={() => {
            const next = !online;
            setOnline(next);
            toast(next ? "Network restored — syncing queue" : "Working offline", {
              description: next ? "Pending scans will upload automatically." : "Scans will queue locally.",
            });
          }}
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-muted-foreground hover:bg-sidebar-accent group-data-[collapsible=icon]:justify-center"
        >
          {online ? (
            <>
              <Wifi className="h-4 w-4 text-success" />
              <span className="group-data-[collapsible=icon]:hidden">Online · Sync ready</span>
            </>
          ) : (
            <>
              <WifiOff className="h-4 w-4 text-destructive" />
              <span className="group-data-[collapsible=icon]:hidden">Offline mode</span>
            </>
          )}
        </button>
        <div className="flex items-center gap-2 px-2 py-2">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
              {user.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 leading-tight group-data-[collapsible=icon]:hidden">
            <div className="text-xs font-semibold">{user.name}</div>
            <div className="text-[11px] text-muted-foreground capitalize">{user.role} · {user.region}</div>
          </div>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 group-data-[collapsible=icon]:hidden"
            onClick={() => {
              signOut();
              navigate({ to: "/login" });
            }}
            aria-label="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

interface AppLayoutProps {
  allow: Role[];
  title: string;
  subtitle?: string;
  children: ReactNode;
  actions?: ReactNode;
}

export function AppLayout({ allow, title, subtitle, children, actions }: AppLayoutProps) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate({ to: "/login" });
    }
    if (!loading && user && !allow.includes(user.role)) {
      toast.error("Access restricted", { description: `This area is for ${allow.join(" / ")} only.` });
      navigate({ to: "/login" });
    }
  }, [user, loading, allow, navigate]);

  if (loading || !user || !allow.includes(user.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Verifying session…
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex flex-1 flex-col">
          <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b bg-surface/80 px-4 backdrop-blur">
            <SidebarTrigger />
            <div className="flex flex-1 items-center gap-3">
              <div className="leading-tight">
                <h1 className="text-sm font-semibold">{title}</h1>
                {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="border-success/30 bg-success/10 text-success">
                <CircleDot className="mr-1 h-3 w-3" />
                Online
              </Badge>
              {actions}
              <Button size="icon" variant="ghost" aria-label="Profile" className="h-8 w-8">
                <UserIcon className="h-4 w-4" />
              </Button>
            </div>
          </header>
          <main className="flex-1 p-4 md:p-6">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  );
}
