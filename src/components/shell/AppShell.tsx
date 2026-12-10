import { ReactNode } from "react";
import { useTheme } from "../../theme/ThemeContext";
import Sidebar from "./Sidebar";
import Header from "./Header";

export default function AppShell({
  children,
  onNewUpdate,
}: {
  children: ReactNode;
  onNewUpdate: () => void;
}) {
  const { theme } = useTheme();

  return (
    <div className="min-h-screen flex" style={{ background: theme.appBg }}>
      {/* Ambient glows */}
      <div
        className="fixed -top-40 -left-40 w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{ background: theme.ambientGlow1 }}
      />
      <div
        className="fixed -bottom-40 -right-40 w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{ background: theme.ambientGlow2 }}
      />

      <Sidebar onNewUpdate={onNewUpdate} />

      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="relative flex-1 p-8">{children}</main>
      </div>
    </div>
  );
}
