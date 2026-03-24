import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Shield, TrendingUp, Target, BookOpen } from "lucide-react";

const PRINCIPLES = [
  { icon: Shield, title: "永不满仓", desc: "永远给自己留机会，留子弹" },
  { icon: TrendingUp, title: "金字塔加仓", desc: "越跌越买，但每次买入量递减" },
  { icon: Target, title: "倒金字塔减仓", desc: "越涨越卖，但每次卖出量递增" },
  { icon: BookOpen, title: "做T降成本", desc: "高抛低吸，不断降低持仓成本" },
];

const QUOTES = [
  "永不满仓，永远给自己留机会。",
  "投资最重要的不是赚多少，而是活下来。",
  "好公司 + 好价格 + 拿得住 = 赚大钱。",
  "别人恐惧我贪婪，但贪婪要有节制。",
  "做T的核心不是赚差价，是降成本。",
  "2-3-3-2，分批建仓，分批止盈。",
  "牛市不言顶，熊市不言底，但仓位管理永远不能丢。",
  "不要试图抄到最低点，也不要试图卖到最高点。",
];

export function InvestSidebar() {
  return (
    <Sidebar collapsible="offcanvas" className="border-r border-border">
      <SidebarContent className="bg-card pt-4">
        <SidebarGroup>
          <SidebarGroupLabel className="text-primary font-display text-sm mb-1">
            核心操作体系
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {PRINCIPLES.map((p) => (
                <SidebarMenuItem key={p.title}>
                  <div className="flex items-start gap-3 px-3 py-2.5">
                    <div className="mt-0.5 w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
                      <p.icon className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground font-display">{p.title}</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">{p.desc}</p>
                    </div>
                  </div>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-primary font-display text-sm mb-1">
            经典语录
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <div className="px-3 space-y-2.5">
              {QUOTES.map((q, i) => (
                <blockquote
                  key={i}
                  className="border-l-2 border-primary/30 pl-3 py-1 text-xs text-muted-foreground leading-relaxed italic"
                >
                  "{q}"
                </blockquote>
              ))}
            </div>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
