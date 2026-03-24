import { useState, useEffect } from "react";
import { InvestSidebar } from "./InvestSidebar";

export function SidebarWrapper() {
  const [props, setProps] = useState<any>(null);
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    const handler = () => {
      setProps((window as any).__sidebarProps ?? null);
      forceUpdate((n) => n + 1);
    };
    window.addEventListener("sidebar-props-update", handler);
    // Initial check
    if ((window as any).__sidebarProps) {
      setProps((window as any).__sidebarProps);
    }
    return () => window.removeEventListener("sidebar-props-update", handler);
  }, []);

  return (
    <InvestSidebar
      user={props?.user ?? null}
      conversations={props?.conversations ?? []}
      activeConversationId={props?.activeConversationId ?? null}
      onSelectConversation={props?.onSelectConversation ?? (() => {})}
      onNewConversation={props?.onNewConversation ?? (() => {})}
      onDeleteConversation={props?.onDeleteConversation ?? (() => {})}
      onLoginClick={props?.onLoginClick ?? (() => {})}
      onLogout={props?.onLogout ?? (() => {})}
    />
  );
}
