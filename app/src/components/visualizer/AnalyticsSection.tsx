import { useMemo, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { WazuhAlert } from '@/types';
import {
  Activity,
  TrendingUp,
  AlertTriangle,
  Shield,
  Target,
  BarChart3
} from 'lucide-react';

interface AttackAnalyticsProps {
  alerts: WazuhAlert[];
}

const getAttackType = (desc: string): 'bruteForce' | 'portScan' | 'malware' | 'web' | null => {
  const d = desc.toLowerCase();
  if (d.includes('brute') || d.includes('ssh')) return 'bruteForce';
  if (d.includes('scan')) return 'portScan';
  if (d.includes('malware')) return 'malware';
  if (d.includes('sql') || d.includes('xss')) return 'web';
  return null;
};

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: any[]; label?: string }) => {
  if (!active || !payload?.length) return null;

  const data = payload[0].payload;
  return (
    <div className="p-4 rounded-lg border border-cyan-500/30 bg-black/90 backdrop-blur-md shadow-2xl">
      <div className="mb-2 pb-2 border-b border-cyan-500/20">
        <p className="text-xs text-cyan-600 uppercase tracking-wider">{label}</p>
        <p className="text-lg font-mono font-bold text-cyan-400">{data.totalAttacks} Total Attacks</p>
      </div>
      <div className="space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="text-red-400">Brute Force</span>
          <span className="font-mono text-cyan-400">{data.bruteForce}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-orange-400">Port Scans</span>
          <span className="font-mono text-cyan-400">{data.portScan}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-purple-400">Malware</span>
          <span className="font-mono text-cyan-400">{data.malware}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-yellow-400">Web Attacks</span>
          <span className="font-mono text-cyan-400">{data.webAttacks}</span>
        </div>
      </div>
      <div className="mt-2 pt-2 border-t border-cyan-500/20">
        <p className="text-[10px] text-cyan-700">Top Source IP:</p>
        <p className="text-xs font-mono text-cyan-500">{data.topSourceIp}</p>
      </div>
    </div>
  );
};

export const AttackAnalytics = ({ alerts }: AttackAnalyticsProps) => {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setTick(t => t + 1), 10000);
    return () => clearInterval(interval);
  }, []);

  const stats = useMemo(() => {
    const severityCounts = { critical: 0, high: 0, medium: 0, low: 0 };
    const attackTypes = { bruteForce: 0, portScan: 0, malware: 0, web: 0 };
    const ipCounts: Record<string, number> = {};

    for (const alert of alerts) {
      if (alert.severity >= 10) severityCounts.critical++;
      else if (alert.severity >= 5) severityCounts.high++;
      else if (alert.severity >= 3) severityCounts.medium++;
      else severityCounts.low++;

      const type = getAttackType(alert.description);
      if (type) attackTypes[type]++;

      ipCounts[alert.srcIp] = (ipCounts[alert.srcIp] || 0) + 1;
    }

    const topAttackers = Object.entries(ipCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return { severityCounts, attackTypes, topAttackers };
  }, [alerts]);

  const { chartData, yAxisConfig } = useMemo(() => {
    const now = Math.floor(Date.now() / 10000) * 10000;
    const data = [];

    const alertMap = new Map<number, WazuhAlert[]>();
    for (const alert of alerts) {
      const ts = Math.floor(new Date(alert.timestamp).getTime() / 10000) * 10000;
      if (!alertMap.has(ts)) alertMap.set(ts, []);
      alertMap.get(ts)!.push(alert);
    }

    for (let i = 9; i >= 0; i--) {
      const ts = now - i * 10000;
      const groupAlerts = alertMap.get(ts) || [];

      const types = { bruteForce: 0, portScan: 0, malware: 0, web: 0 };
      const ipCounts: Record<string, number> = {};

      for (const alert of groupAlerts) {
        const type = getAttackType(alert.description);
        if (type) types[type]++;
        ipCounts[alert.srcIp] = (ipCounts[alert.srcIp] || 0) + 1;
      }

      const topSourceIp = Object.entries(ipCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';
      const date = new Date(ts);

      data.push({
        time: `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}`,
        totalAttacks: groupAlerts.length,
        bruteForce: types.bruteForce,
        portScan: types.portScan,
        malware: types.malware,
        webAttacks: types.web,
        topSourceIp
      });
    }

    const maxAttacks = Math.max(...data.map(d => d.totalAttacks), 0);
    const yMax = Math.max(10, Math.ceil(maxAttacks / 2) * 2);
    const tickCount = Math.floor(yMax / 2) + 1;
    const ticks = Array.from({ length: tickCount }, (_, i) => i * 2);

    return { chartData: data, yAxisConfig: { domain: [0, yMax], ticks } };
  }, [alerts, tick]);

  const [isTableExpanded, setIsTableExpanded] = useState(true);

  // Pagination for the table
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const totalPages = Math.ceil(alerts.length / itemsPerPage);

  const currentTableData = useMemo(() => {
    return [...alerts].reverse().slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  }, [alerts, currentPage]);

  const getSeverityBadge = (severity: number) => {
    if (severity >= 10) return { label: 'CRITICAL', color: 'text-red-400', bg: 'bg-red-500/20', border: 'border-red-500/40' };
    if (severity >= 5) return { label: 'HIGH', color: 'text-orange-400', bg: 'bg-orange-500/20', border: 'border-orange-500/40' };
    if (severity >= 3) return { label: 'MEDIUM', color: 'text-yellow-400', bg: 'bg-yellow-500/20', border: 'border-yellow-500/40' };
    return { label: 'LOW', color: 'text-green-400', bg: 'bg-green-500/20', border: 'border-green-500/40' };
  };

  return (
    <div className="h-full flex flex-col">
      <motion.div className="mb-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <div className="flex items-center gap-3 mb-2">
          <BarChart3 className="w-6 h-6 text-cyan-400" />
          <h2 className="text-2xl font-bold text-cyan-400 tracking-wider">ATTACK ANALYTICS</h2>
        </div>
        <p className="text-sm text-cyan-600">Real-time threat intelligence and attack pattern analysis (10s interval)</p>
      </motion.div>

      <motion.div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}>
        <div className="p-4 rounded-lg border border-red-500/30 bg-red-500/5 hover:bg-red-500/10 transition-colors">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-red-400" />
            <span className="text-[10px] text-red-400 uppercase tracking-wider">Critical</span>
          </div>
          <div className="text-3xl font-mono font-bold text-red-400">{stats.severityCounts.critical}</div>
        </div>

        <div className="p-4 rounded-lg border border-orange-500/30 bg-orange-500/5 hover:bg-orange-500/10 transition-colors">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="w-4 h-4 text-orange-400" />
            <span className="text-[10px] text-orange-400 uppercase tracking-wider">High</span>
          </div>
          <div className="text-3xl font-mono font-bold text-orange-400">{stats.severityCounts.high}</div>
        </div>

        <div className="p-4 rounded-lg border border-yellow-500/30 bg-yellow-500/5 hover:bg-yellow-500/10 transition-colors">
          <div className="flex items-center gap-2 mb-2">
            <Target className="w-4 h-4 text-yellow-400" />
            <span className="text-[10px] text-yellow-400 uppercase tracking-wider">Medium</span>
          </div>
          <div className="text-3xl font-mono font-bold text-yellow-400">{stats.severityCounts.medium}</div>
        </div>

        <div className="p-4 rounded-lg border border-cyan-500/30 bg-cyan-500/5 hover:bg-cyan-500/10 transition-colors">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            <span className="text-[10px] text-cyan-400 uppercase tracking-wider">Total</span>
          </div>
          <div className="text-3xl font-mono font-bold text-cyan-400">{alerts.length}</div>
        </div>
      </motion.div>

      <motion.div className="mb-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
        <div className="p-4 rounded-lg border border-cyan-500/20 bg-black/40 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-cyan-400" />
              <h3 className="text-sm font-bold text-cyan-400 uppercase tracking-wider">Realtime Threat Activity</h3>
            </div>
            <div className="flex items-center gap-4 text-[10px] text-cyan-600">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                Total Attacks
              </span>
            </div>
          </div>

          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorAttacks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00ffcc" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00ffcc" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="strokeGradient" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#00ccff" />
                    <stop offset="50%" stopColor="#00ffcc" />
                    <stop offset="100%" stopColor="#00ccff" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 200, 180, 0.1)" />
                <XAxis dataKey="time" stroke="rgba(0, 200, 180, 0.3)" tick={{ fill: 'rgba(0, 200, 180, 0.6)', fontSize: 10 }} tickLine={{ stroke: 'rgba(0, 200, 180, 0.3)' }} />
                <YAxis domain={yAxisConfig.domain} ticks={yAxisConfig.ticks} stroke="rgba(0, 200, 180, 0.3)" tick={{ fill: 'rgba(0, 200, 180, 0.6)', fontSize: 10 }} tickLine={{ stroke: 'rgba(0, 200, 180, 0.3)' }} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="totalAttacks" stroke="url(#strokeGradient)" strokeWidth={2} fillOpacity={1} fill="url(#colorAttacks)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
          <div className="p-4 rounded-lg border border-cyan-500/20 bg-black/40 backdrop-blur-sm h-full">
            <h3 className="text-sm font-bold text-cyan-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Target className="w-4 h-4" /> Attack Types
            </h3>

            <div className="space-y-3">
              {[
                { key: 'bruteForce', label: 'Brute Force', color: 'bg-red-400' },
                { key: 'portScan', label: 'Port Scans', color: 'bg-orange-400' },
                { key: 'malware', label: 'Malware', color: 'bg-purple-400' },
                { key: 'web', label: 'Web Attacks', color: 'bg-yellow-400' },
              ].map(({ key, label, color }) => {
                const count = stats.attackTypes[key as keyof typeof stats.attackTypes];
                const pct = alerts.length ? Math.min((count / alerts.length) * 100, 100) : 0;
                return (
                  <div key={key} className="flex items-center justify-between">
                    <span className="text-xs text-cyan-600">{label}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-cyan-900/30 rounded-full overflow-hidden">
                        <motion.div className={`h-full ${color} rounded-full`} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.5 }} />
                      </div>
                      <span className="text-xs font-mono text-cyan-400 w-8 text-right">{count}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.4 }}>
          <div className="p-4 rounded-lg border border-cyan-500/20 bg-black/40 backdrop-blur-sm h-full">
            <h3 className="text-sm font-bold text-cyan-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Shield className="w-4 h-4" /> Top Attack Sources
            </h3>

            {!stats.topAttackers.length ? (
              <div className="text-center py-8 text-cyan-700">
                <p className="text-sm">No attack data available</p>
              </div>
            ) : (
              <div className="space-y-2">
                {stats.topAttackers.map(([ip, count], index) => (
                  <div key={ip} className="flex items-center justify-between p-2 rounded bg-cyan-500/5 border border-cyan-500/10">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-cyan-600 w-5">#{index + 1}</span>
                      <span className="text-xs font-mono text-cyan-400">{ip}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 bg-cyan-900/30 rounded-full overflow-hidden">
                        <div className="h-full bg-cyan-400 rounded-full" style={{ width: `${(count / stats.topAttackers[0][1]) * 100}%` }} />
                      </div>
                      <span className="text-xs font-mono text-cyan-400 w-6 text-right">{count}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* NEW: Collapsible Detailed Event Log Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.5 }}
        className="mt-auto border border-cyan-500/30 rounded-lg bg-black/60 overflow-hidden"
      >
        {/* Header / Toggle */}
        <div
          className="flex items-center justify-between px-4 py-3 bg-cyan-500/10 cursor-pointer hover:bg-cyan-500/20 transition-colors"
          onClick={() => setIsTableExpanded(!isTableExpanded)}
        >
          <div className="flex items-center gap-2">
            <div className="p-1 rounded bg-cyan-500/20">
              <Activity className="w-4 h-4 text-cyan-400" />
            </div>
            <h3 className="text-sm font-bold text-cyan-400 uppercase tracking-wider">Detailed Event Stream</h3>
            <span className="ml-2 text-xs text-cyan-600 bg-cyan-900/30 px-2 py-0.5 rounded-full">
              {alerts.length} events
            </span>
          </div>
          <button className="text-cyan-500 hover:text-cyan-300">
            {isTableExpanded ? 'Minimize _' : 'Maximize []'}
          </button>
        </div>

        {/* Collapsible Content */}
        <motion.div
          initial={false}
          animate={{ height: isTableExpanded ? 'auto' : 0 }}
          transition={{ duration: 0.3 }}
          className="overflow-hidden"
        >
          <div className="p-4 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-cyan-500/30 text-[10px] text-cyan-500 uppercase tracking-wider">
                  <th className="p-3 w-16">No.</th>
                  <th className="p-3 w-32">Time</th>
                  <th className="p-3">Description</th>
                  <th className="p-3 w-32">Rule ID</th>
                  <th className="p-3 w-32">Source IP</th>
                  <th className="p-3 w-24">Level</th>
                </tr>
              </thead>
              <tbody className="text-xs font-mono">
                {currentTableData.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-cyan-700 italic">
                      No events captured yet. Waiting for data stream...
                    </td>
                  </tr>
                ) : (
                  currentTableData.map((alert, index) => {
                    const badge = getSeverityBadge(alert.severity);
                    const globalIndex = alerts.length - ((currentPage - 1) * itemsPerPage) - index;

                    return (
                      <tr key={alert.id} className="border-b border-cyan-500/10 hover:bg-cyan-500/5 transition-colors group">
                        <td className="p-3 text-cyan-600 group-hover:text-cyan-400 transition-colors">#{globalIndex}</td>
                        <td className="p-3 text-cyan-500">
                          {new Date(alert.timestamp).toLocaleTimeString()}
                        </td>
                        <td className="p-3 text-cyan-300 font-sans font-medium">
                          <div className="flex items-center gap-2">
                            {/* Small dot based on severity */}
                            <div className={`w-1.5 h-1.5 rounded-full ${badge.bg.replace('/20', '')}`} />
                            {alert.description}
                          </div>
                        </td>
                        <td className="p-3 text-cyan-400">{alert.ruleId}</td>
                        <td className="p-3 text-cyan-400">{alert.srcIp}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold border ${badge.bg} ${badge.color} ${badge.border}`}>
                            {badge.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 px-2">
                <div className="text-[10px] text-cyan-700">
                  Page <span className="text-cyan-500">{currentPage}</span> of <span className="text-cyan-500">{totalPages}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1 rounded text-[10px] border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1 rounded text-[10px] border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default AttackAnalytics;
