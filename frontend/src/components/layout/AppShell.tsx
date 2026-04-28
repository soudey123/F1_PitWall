import { Outlet } from "react-router-dom";
import TopNav from "./TopNav";
import BottomTabBar from "./BottomTabBar";
import CircuitBackground from "./CircuitBackground";

export default function AppShell() {
  return (
    <div className="flex flex-col min-h-screen relative">
      {/* Animated Monaco circuit background — fixed, behind all content */}
      <CircuitBackground />
      <TopNav />
      <main className="flex-1 pb-16 md:pb-0 relative z-10">
        <Outlet />
      </main>
      <BottomTabBar />
    </div>
  );
}
