/**
 * Sentinel Node - Stats Panel Component (Quick Intelligence)
 * Displays security statistics with glassmorphism cards
 */

import { useMemo } from 'react';
import { Activity, Shield, Zap, Radio, Lock, AlertTriangle, Ban, Clock } from 'lucide-react';
import type { WazuhAlert } from '@/types';

interface StatsPanelProps {
  totalEvents: number;
  threatLevel: number;
  connected: boolean;
  alerts?: WazuhAlert[];
}

export const StatsPanel: React.FC<StatsPanelProps> = ({
  totalEvents,
  threatLevel,
  connected,
  alerts = []
}) => {
  const getThreatStatus = (level: number) => {
    if (level >= 10) return { color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30', label: 'CRITICAL' };
    if (level >= 5) return { color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/30', label: 'ELEVATED' };
    if (level > 0) return { color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', label: 'LOW' };
    return { color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/30', label: 'NORMAL' };
  };

  const threatStatus = getThreatStatus(threatLevel);
  const threatPercentage = Math.min((threatLevel / 15) * 100, 100);

  // Calculate 24h stats from alerts
  const stats24h = useMemo(() => {
    const now = new Date();
    const last24h = alerts.filter(alert => {
      const alertTime = new Date(alert.timestamp);
      return (now.getTime() - alertTime.getTime()) <= 24 * 60 * 60 * 1000;
    });

    const activeIncidents = last24h.filter(a => a.severity >= 8).length;
    const uniqueBlockedIps = new Set(last24h.map(a => a.srcIp)).size;
    const lastAttack = last24h.length > 0 ? last24h[last24h.length - 1] : null;

    return {
      totalAlerts24h: last24h.length,
      activeIncidents,
      blockedIps: uniqueBlockedIps,
      lastAttackTime: lastAttack ? getRelativeTime(lastAttack.timestamp) : 'None'
    };
  }, [alerts]);

  function getRelativeTime(timestamp: string): string {
    const date = new Date(timestamp);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }

  return (
    <div className="space-y-4">
      {/* Connection Status */}
      <div className={`flex items-center justify-between p-3 rounded border ${connected ? 'bg-green-500/5 border-green-500/20' : 'bg-red-500/5 border-red-500/20'
        }`}>
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${connected ? 'bg-green-400' : 'bg-red-400'} animate-pulse`} />
          <span className="text-xs font-bold text-cyan-600 uppercase tracking-widest">Wazuh Connection</span>
        </div>
        <Radio className={`w-4 h-4 ${connected ? 'text-green-400' : 'text-red-400'}`} />
      </div>

      {/* Quick Intelligence - Attack Summary Cards */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 mb-3">
          <Activity className="w-4 h-4 text-cyan-500" />
          <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">Quick Intelligence</span>
        </div>

        {/* Total Alerts (24h) */}
        <div className="glassmorphism-card p-3.5 rounded-lg transition-all hover:bg-cyan-500/5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded bg-cyan-500/10">
                <AlertTriangle className="w-4 h-4 text-cyan-400" />
              </div>
              <span className="text-xs font-medium text-cyan-500 uppercase tracking-wide">Total Alerts (24h)</span>
            </div>
            <span className="text-2xl font-mono font-bold text-cyan-300">{stats24h.totalAlerts24h}</span>
          </div>
        </div>

        {/* Active Incidents */}
        <div className="glassmorphism-card p-3.5 rounded-lg transition-all hover:bg-orange-500/5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded bg-orange-500/10">
                <Shield className="w-4 h-4 text-orange-400" />
              </div>
              <span className="text-xs font-medium text-cyan-500 uppercase tracking-wide">Active Incidents</span>
            </div>
            <span className={`text-2xl font-mono font-bold ${stats24h.activeIncidents > 0 ? 'text-orange-400' : 'text-cyan-300'}`}>
              {stats24h.activeIncidents}
            </span>
          </div>
        </div>

        {/* Blocked IPs */}
        <div className="glassmorphism-card p-3.5 rounded-lg transition-all hover:bg-red-500/5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded bg-red-500/10">
                <Ban className="w-4 h-4 text-red-400" />
              </div>
              <span className="text-xs font-medium text-cyan-500 uppercase tracking-wide">Blocked IPs</span>
            </div>
            <span className="text-2xl font-mono font-bold text-cyan-300">{stats24h.blockedIps}</span>
          </div>
        </div>

        {/* Last Attack Time */}
        <div className="glassmorphism-card p-3.5 rounded-lg transition-all hover:bg-purple-500/5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded bg-purple-500/10">
                <Clock className="w-4 h-4 text-purple-400" />
              </div>
              <span className="text-xs font-medium text-cyan-500 uppercase tracking-wide">Last Attack</span>
            </div>
            <span className="text-sm font-mono font-bold text-cyan-300">{stats24h.lastAttackTime}</span>
          </div>
        </div>
      </div>

      {/* Security Status */}
      <div className={`p-3 rounded-lg border ${threatStatus.bg} ${threatStatus.border}`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Lock className={`w-4 h-4 ${threatStatus.color}`} />
            <span className="text-[10px] font-bold text-cyan-600 uppercase tracking-widest">SYSTEM THREAT LEVEL</span>
          </div>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${threatStatus.bg} ${threatStatus.color} border ${threatStatus.border}`}>
            {threatStatus.label}
          </span>
        </div>

        <div className="h-3 bg-black/40 rounded-full overflow-hidden border border-cyan-500/10">
          <div
            className={`h-full rounded-full transition-all duration-500 ${threatLevel >= 10 ? 'bg-red-500' : threatLevel >= 5 ? 'bg-orange-500' : 'bg-cyan-500'
              }`}
            style={{ width: `${threatPercentage}%` }}
          />
        </div>

        <div className="flex justify-between mt-1 text-[10px] font-mono text-cyan-700">
          <span>0</span>
          <span>5</span>
          <span>10</span>
          <span>15</span>
        </div>
      </div>

      {/* Original Stats Grid */}
      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-cyan-500/10">
        <div className="p-3 rounded border border-cyan-500/20 bg-black/30">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="w-3.5 h-3.5 text-cyan-500" />
            <span className="text-[10px] text-cyan-600 uppercase tracking-wider">Total Events</span>
          </div>
          <div className="text-xl font-mono text-cyan-400">{totalEvents.toLocaleString()}</div>
        </div>

        <div className="p-3 rounded border border-cyan-500/20 bg-black/30">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="w-3.5 h-3.5 text-cyan-500" />
            <span className="text-[10px] text-cyan-600 uppercase tracking-wider">Threat Score</span>
          </div>
          <div className={`text-xl font-mono ${threatStatus.color}`}>{threatLevel}</div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-3 rounded border border-dashed border-cyan-500/20 bg-cyan-500/5">
        <div className="flex items-center gap-2 mb-2">
          <Zap className="w-3.5 h-3.5 text-yellow-500" />
          <span className="text-[10px] font-bold text-cyan-500 uppercase tracking-wider">Controls</span>
        </div>
        <div className="space-y-1.5 text-xs text-cyan-600">
          <div className="flex items-center justify-between">
            <span>Toggle Simulation</span>
            <kbd className="px-2 py-0.5 bg-cyan-900/40 rounded text-cyan-300 border border-cyan-700/50 font-mono text-[10px]">D</kbd>
          </div>
          <div className="flex items-center justify-between">
            <span>Trigger Burst</span>
            <kbd className="px-2 py-0.5 bg-cyan-900/40 rounded text-cyan-300 border border-cyan-700/50 font-mono text-[10px]">Shift+D</kbd>
          </div>
        </div>
      </div>

      {/* System Info */}
      <div className="pt-2 border-t border-cyan-500/10 space-y-1.5">
        <div className="flex justify-between text-[10px] text-cyan-700 font-mono">
          <span>Index</span>
          <span className="text-cyan-500">wazuh-alerts-*</span>
        </div>
        <div className="flex justify-between text-[10px] text-cyan-700 font-mono">
          <span>Poll Interval</span>
          <span className="text-cyan-500">10000ms</span>
        </div>
      </div>
    </div>
  );
};

export default StatsPanel;
