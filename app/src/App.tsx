/**
 * Sentinel Node - Main Application (VISUAL RESTORATION)
 * Wazuh IoT Security Visualization Dashboard
 * 
 * STRUCTURE:
 * - Layer 1 (Back): Giant Faded Text & Grid (BackgroundLayers)
 * - Layer 2 (Middle): Uplink Line (in Visualizer)
 * - Layer 3 (Front): Hexagon Node (absolute center)
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { Visualizer } from '@/components/visualizer/Visualizer';
import { LogPanel } from '@/components/visualizer/LogPanel';
import { StatsPanel } from '@/components/visualizer/StatsPanel';
import { BackgroundLayers } from '@/components/visualizer/BackgroundLayers';
import { AttackAnalytics } from '@/components/visualizer/AnalyticsSection';
import { useSocket } from '@/hooks/useSocket';
import type { WazuhAlert, ConnectionStatus } from '@/types';
import { Shield, Activity, Cpu, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import './App.css';

// Fake attack data for demo mode
const FAKE_ATTACKS = [
  { description: 'SSH Brute Force Attempt', severity: 10, ruleId: '5712', srcIp: '192.168.1.50' },
  { description: 'Multiple Failed Login Attempts', severity: 8, ruleId: '5503', srcIp: '192.168.1.105' },
  { description: 'Port Scan Detected', severity: 6, ruleId: '1002', srcIp: '10.0.0.15' },
  { description: 'Suspicious Network Activity', severity: 4, ruleId: '3001', srcIp: '172.16.0.5' },
  { description: 'Unauthorized Access Attempt', severity: 12, ruleId: '5710', srcIp: '192.168.1.77' },
  { description: 'Malware Signature Detected', severity: 15, ruleId: '5100', srcIp: '10.0.0.42' },
  { description: 'SQL Injection Attempt', severity: 14, ruleId: '31103', srcIp: '192.168.1.23' },
  { description: 'Cross-Site Scripting Attempt', severity: 11, ruleId: '31104', srcIp: '10.0.0.88' },
];

function App() {
  // Start with empty alerts
  const [alerts, setAlerts] = useState<WazuhAlert[]>([]);
  const [stats, setStats] = useState({ totalEvents: 0, threatLevel: 0 });
  const [, setConnectionStatus] = useState<ConnectionStatus | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [radarRipple, setRadarRipple] = useState<{ active: boolean; x: number; y: number } | null>(null);

  // Scroll animations
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    container: scrollContainerRef,
  });

  // Transform values for scroll animations
  const hexagonScale = useTransform(scrollYProgress, [0, 0.3], [1, 0.8]);
  const hexagonY = useTransform(scrollYProgress, [0, 0.3], [0, -30]);
  const hexagonOpacity = useTransform(scrollYProgress, [0, 0.3, 0.5], [1, 1, 0]);
  const analyticsOpacity = useTransform(scrollYProgress, [0.2, 0.4], [0, 1]);
  const analyticsY = useTransform(scrollYProgress, [0.2, 0.4], [50, 0]);

  // Handle incoming alerts
  const handleAlert = useCallback((alert: WazuhAlert) => {
    setAlerts(prev => {
      if (prev.some(a => a.id === alert.id)) return prev;
      return [...prev, alert].slice(-100);
    });
  }, []);

  // Handle connection status
  const handleConnectionStatus = useCallback((status: ConnectionStatus) => {
    setConnectionStatus(status);
  }, []);

  // Handle stats updates
  const handleStatsUpdate = useCallback((newStats: { totalEvents: number; threatLevel: number }) => {
    setStats(newStats);
  }, []);

  // Initialize socket connection
  const { isConnected } = useSocket({
    onAlert: handleAlert,
    onConnectionStatus: handleConnectionStatus
  });

  // Generate fake attack (frontend-only)
  const generateFakeAttack = useCallback((): WazuhAlert => {
    const attack = FAKE_ATTACKS[Math.floor(Math.random() * FAKE_ATTACKS.length)];
    return {
      id: `demo-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
      ruleId: attack.ruleId,
      description: attack.description,
      severity: attack.severity,
      agent: 'iot-gateway-01',
      srcIp: attack.srcIp,
      dstIp: '192.168.1.1',
      protocol: 'TCP',
      location: '/var/log/auth.log',
      isDemo: true
    };
  }, []);

  // Trigger single attack
  const triggerAttack = useCallback(() => {
    const attack = generateFakeAttack();
    handleAlert(attack);
    setStats(prev => ({
      totalEvents: prev.totalEvents + 1,
      threatLevel: Math.max(prev.threatLevel, attack.severity)
    }));
  }, [generateFakeAttack, handleAlert]);

  // Trigger burst of attacks
  const triggerBurst = useCallback(() => {
    for (let i = 0; i < 15; i++) {
      setTimeout(() => triggerAttack(), i * 80);
    }
  }, [triggerAttack]);

  // DEMO MODE LOGIC
  useEffect(() => {
    if (!isDemoMode) return;

    const interval = setInterval(() => {
      triggerAttack();
    }, 800);

    return () => clearInterval(interval);
  }, [isDemoMode, triggerAttack]);

  // Keyboard handler
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'd' || event.key === 'D') {
        if (event.shiftKey) {
          triggerBurst();
        } else {
          setIsDemoMode(prev => !prev);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [triggerBurst]);

  // Handle radar ripple from visualizer
  const handleRadarTrigger = useCallback((x: number, y: number) => {
    setRadarRipple({ active: true, x, y });
    setTimeout(() => setRadarRipple(null), 1000);
  }, []);

  return (
    <div className="min-h-screen bg-black text-cyan-400 font-mono overflow-hidden">
      {/* ========================================
          LAYER 1 (BACK): Background Effects
      ======================================== */}
      <BackgroundLayers />

      {/* Scan Line Effect */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-[1]">
        <div
          className="absolute w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent"
          style={{ animation: 'scanlineMove 4s linear infinite' }}
        />
      </div>

      {/* CRT Scanlines Overlay */}
      <div
        className="fixed inset-0 pointer-events-none z-[1] opacity-[0.05]"
        style={{
          background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.3) 0px, rgba(0,0,0,0.3) 1px, transparent 1px, transparent 2px)',
          backgroundSize: '100% 4px'
        }}
      />

      {/* Vignette */}
      <div
        className="fixed inset-0 pointer-events-none z-[1]"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 0%, transparent 50%, rgba(0,0,0,0.5) 100%)'
        }}
      />

      {/* ========================================
          MAIN CONTENT (z-10+)
      ======================================== */}
      <div
        ref={scrollContainerRef}
        className="relative z-10 h-screen overflow-y-auto overflow-x-hidden scroll-smooth"
      >
        {/* SECTION 1: Main Dashboard */}
        <div className="h-screen flex flex-col">
          {/* Header */}
          <header className="flex-none flex items-center justify-between px-6 py-3 border-b border-cyan-500/30 bg-black/70 z-50">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Shield className="w-7 h-7 text-cyan-400" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-wider text-cyan-400">
                  SENTINEL NODE
                </h1>
                <p className="text-[10px] text-cyan-600 uppercase tracking-widest">
                  IoT Security Monitoring
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Status Indicators */}
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-2 py-1 rounded bg-cyan-500/10 border border-cyan-500/20">
                  <Cpu className="w-3 h-3 text-cyan-400" />
                  <span className="text-[10px] text-cyan-400 uppercase">Gateway</span>
                  <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                </div>

                <div className={`flex items-center gap-2 px-2 py-1 rounded border ${isConnected
                  ? 'bg-green-500/10 border-green-500/20'
                  : 'bg-red-500/10 border-red-500/20'
                  }`}>
                  <Activity className={`w-3 h-3 ${isConnected ? 'text-green-400' : 'text-red-400'}`} />
                  <span className={`text-[10px] uppercase ${isConnected ? 'text-green-400' : 'text-red-400'}`}>
                    Wazuh
                  </span>
                  <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`} />
                </div>
              </div>

              {/* Demo Mode Indicator */}
              {isDemoMode && (
                <div className="flex items-center gap-2 px-2 py-1 rounded bg-yellow-500/20 border border-yellow-500/40">
                  <span className="text-[10px] text-yellow-400 font-bold animate-pulse">SIMULATION ACTIVE</span>
                </div>
              )}
            </div>
          </header>

          {/* Main Content Area */}
          <div className="flex-1 flex overflow-hidden p-3 gap-3 min-h-0">
            {/* Left Panel - Stats */}
            <motion.aside
              className={`${leftPanelOpen ? 'w-96' : 'w-10'} flex-none flex flex-col transition-all duration-300 z-50`}
            >
              <div className="flex-1 rounded-lg border border-cyan-500/30 bg-black/60 overflow-hidden flex flex-col">
                {/* Panel Header */}
                <div
                  className="flex items-center justify-between px-3 py-2 border-b border-cyan-500/20 cursor-pointer hover:bg-cyan-500/5"
                  onClick={() => setLeftPanelOpen(!leftPanelOpen)}
                >
                  {leftPanelOpen ? (
                    <>
                      <span className="text-xs font-bold tracking-wider text-cyan-400">SYSTEM STATUS</span>
                      <ChevronLeft className="w-4 h-4 text-cyan-500" />
                    </>
                  ) : (
                    <ChevronRight className="w-4 h-4 text-cyan-500 mx-auto" />
                  )}
                </div>

                {/* Panel Content */}
                <AnimatePresence>
                  {leftPanelOpen && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex-1 p-3 overflow-y-auto"
                    >
                      <StatsPanel
                        totalEvents={stats.totalEvents}
                        threatLevel={stats.threatLevel}
                        connected={isConnected}
                        alerts={alerts}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.aside>

            {/* ========================================
                CENTER: Hexagon Visualizer
                - Transparent background
                - Absolute center
                - Z-index layering
            ======================================== */}
            <main className="flex-1 relative flex items-center justify-center min-h-0">
              {/* Visualizer Container - Transparent, centered */}
              <motion.div
                style={{
                  scale: hexagonScale,
                  y: hexagonY,
                  opacity: hexagonOpacity,
                }}
                initial={{ opacity: 1 }}
                className="w-full h-full flex items-center justify-center bg-transparent"
              >
                <Visualizer
                  alerts={alerts}
                  onStatsUpdate={handleStatsUpdate}
                  onRadarTrigger={handleRadarTrigger}
                  radarRipple={radarRipple}
                />
              </motion.div>

              {/* Overlay Info */}
              <motion.div
                className="absolute top-3 left-3 pointer-events-none z-50"
                style={{ opacity: hexagonOpacity }}
              >
                <div className="text-[10px] text-cyan-600/80 space-y-0.5 font-mono">
                  <div>TACTICAL_OVERLAY</div>
                  <div>ZOOM: 100%</div>
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-cyan-500/50 rounded-full animate-pulse" />
                    <span>GRID: ACTIVE</span>
                  </div>
                </div>
              </motion.div>

              {/* Click hint */}
              <motion.div
                className="absolute bottom-3 left-3 pointer-events-none z-50"
                style={{ opacity: hexagonOpacity }}
              >
                <div className="text-[10px] text-cyan-700/60 font-mono">
                  Click node for Radar Scan
                </div>
              </motion.div>

              {/* Scroll indicator */}
              <motion.div
                className="absolute bottom-3 left-1/2 -translate-x-1/2 pointer-events-none z-50"
                style={{ opacity: hexagonOpacity }}
              >
                <div className="flex flex-col items-center gap-1 text-cyan-600/40">
                  <span className="text-[9px] uppercase tracking-wider">Scroll for Analytics</span>
                  <ChevronDown className="w-4 h-4 animate-bounce" />
                </div>
              </motion.div>
            </main>

            {/* Right Panel - Logs */}
            <motion.aside
              className={`${rightPanelOpen ? 'w-[450px]' : 'w-10'} flex-none flex flex-col transition-all duration-300 z-50`}
            >
              <div className="h-full rounded-lg border border-cyan-500/30 bg-black/60 overflow-hidden flex flex-col">
                {/* Panel Header */}
                <div
                  className="flex items-center justify-between px-3 py-2 border-b border-cyan-500/20 cursor-pointer hover:bg-cyan-500/5"
                  onClick={() => setRightPanelOpen(!rightPanelOpen)}
                >
                  {rightPanelOpen ? (
                    <>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold tracking-wider text-cyan-400">EVENT STREAM</span>
                        <div className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                          <span className="text-[10px] text-cyan-600">LIVE</span>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-cyan-500" />
                    </>
                  ) : (
                    <ChevronLeft className="w-4 h-4 text-cyan-500 mx-auto" />
                  )}
                </div>

                {/* Panel Content */}
                <AnimatePresence>
                  {rightPanelOpen && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex-1 p-3 overflow-hidden"
                    >
                      <LogPanel alerts={alerts} maxLogs={10} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.aside>
          </div>

          {/* Footer */}
          <footer className="flex-none px-4 py-2 border-t border-cyan-500/20 bg-black/70 flex items-center justify-between z-50">
            <div className="flex items-center gap-3 text-[10px] text-cyan-700">
              <span>SENTINEL NODE v1.0</span>
              <span>|</span>
              <span>wazuh-alerts-*</span>
              <span>|</span>
              <span>~5s latency</span>
            </div>

            {/* Subtle dev hint */}
            <div className="text-[10px] text-cyan-800/50">
              Dev: Press 'D' for Simulation
            </div>
          </footer>
        </div>

        {/* SECTION 2: Analytics */}
        <motion.section
          className="min-h-screen flex flex-col p-6 z-40 relative"
          style={{
            opacity: analyticsOpacity,
            y: analyticsY,
          }}
        >
          <div className="flex-1 rounded-lg border border-cyan-500/30 bg-black/80 p-6 min-h-[600px]">
            <AttackAnalytics alerts={alerts} />
          </div>
        </motion.section>
      </div>
    </div>
  );
}

export default App;
