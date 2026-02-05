/**
 * Sentinel Node - Log Panel Component (Event Stream Pro)
 * Displays scrolling list of security alerts with enhanced UI
 * 
 * Features:
 * - Severity badges (Low/Med/High color-coded)
 * - Attack type icons using lucide-react
 * - Filter inputs for Rule ID and Source IP
 * - Glassmorphism styling
 */

import { useRef, useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { WazuhAlert } from '@/types';
import {
  Shield,
  AlertTriangle,
  AlertCircle,
  Info,
  Terminal,
  Wifi,
  Lock,
  Search,
  Filter,
  Server,
  Globe,
  Bug,
  Fingerprint
} from 'lucide-react';
import { Input } from '@/components/ui/input';

interface LogPanelProps {
  alerts: WazuhAlert[];
  maxLogs?: number;
}

type SeverityLevel = 'low' | 'medium' | 'high';

const getSeverityIcon = (severity: number) => {
  if (severity >= 10) return <Shield className="w-3 h-3 text-red-400" />;
  if (severity >= 5) return <AlertTriangle className="w-3 h-3 text-orange-400" />;
  if (severity >= 3) return <AlertCircle className="w-3 h-3 text-yellow-400" />;
  return <Info className="w-3 h-3 text-cyan-400" />;
};

const getSeverityBadge = (severity: number): { label: string; color: string; bg: string } => {
  if (severity >= 10) return { label: 'High', color: 'text-red-400', bg: 'bg-red-500/20 border-red-500/40' };
  if (severity >= 5) return { label: 'Med', color: 'text-orange-400', bg: 'bg-orange-500/20 border-orange-500/40' };
  return { label: 'Low', color: 'text-green-400', bg: 'bg-green-500/20 border-green-500/40' };
};

const getAttackTypeIcon = (description: string) => {
  const desc = description.toLowerCase();
  if (desc.includes('ssh') || desc.includes('login') || desc.includes('brute')) {
    return <Lock className="w-3 h-3 text-cyan-400" />;
  }
  if (desc.includes('ddos') || desc.includes('flood') || desc.includes('scan')) {
    return <Wifi className="w-3 h-3 text-cyan-400" />;
  }
  if (desc.includes('malware') || desc.includes('virus') || desc.includes('trojan')) {
    return <Bug className="w-3 h-3 text-cyan-400" />;
  }
  if (desc.includes('sql') || desc.includes('injection') || desc.includes('xss')) {
    return <Terminal className="w-3 h-3 text-cyan-400" />;
  }
  if (desc.includes('unauthorized') || desc.includes('access')) {
    return <Fingerprint className="w-3 h-3 text-cyan-400" />;
  }
  if (desc.includes('port') || desc.includes('network')) {
    return <Globe className="w-3 h-3 text-cyan-400" />;
  }
  return <Server className="w-3 h-3 text-cyan-400" />;
};

const getSeverityColor = (severity: number): string => {
  if (severity >= 10) return 'border-red-500/30 bg-red-500/5';
  if (severity >= 5) return 'border-orange-500/30 bg-orange-500/5';
  if (severity >= 3) return 'border-yellow-500/30 bg-yellow-500/5';
  return 'border-cyan-500/30 bg-cyan-500/5';
};

export const LogPanel: React.FC<LogPanelProps> = ({ alerts, maxLogs = 10 }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [ruleIdFilter, setRuleIdFilter] = useState('');
  const [sourceIpFilter, setSourceIpFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState<SeverityLevel | 'all'>('all');

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [alerts]);

  // Filter alerts based on user input
  const filteredAlerts = useMemo(() => {
    return alerts.filter(alert => {
      const matchesRuleId = !ruleIdFilter || alert.ruleId.includes(ruleIdFilter);
      const matchesSourceIp = !sourceIpFilter || alert.srcIp.includes(sourceIpFilter);

      let matchesSeverity = true;
      if (severityFilter !== 'all') {
        if (severityFilter === 'high') matchesSeverity = alert.severity >= 10;
        else if (severityFilter === 'medium') matchesSeverity = alert.severity >= 5 && alert.severity < 10;
        else if (severityFilter === 'low') matchesSeverity = alert.severity < 5;
      }

      return matchesRuleId && matchesSourceIp && matchesSeverity;
    });
  }, [alerts, ruleIdFilter, sourceIpFilter, severityFilter]);

  const recentAlerts = filteredAlerts.slice(-maxLogs).reverse();

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="h-full flex flex-col">
      {/* Filter Bar */}
      <div className="mb-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-cyan-500 uppercase tracking-wider">
          <Filter className="w-3.5 h-3.5" />
          <span>Event Filters</span>
        </div>

        {/* Rule ID Filter */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cyan-600" />
          <Input
            placeholder="Search by Rule ID..."
            value={ruleIdFilter}
            onChange={(e) => setRuleIdFilter(e.target.value)}
            className="h-9 pl-9 text-xs bg-black/40 border-cyan-500/20 text-cyan-300 placeholder:text-cyan-700 focus:border-cyan-500/50"
          />
        </div>

        {/* Source IP Filter */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cyan-600" />
          <Input
            placeholder="Search by Source IP..."
            value={sourceIpFilter}
            onChange={(e) => setSourceIpFilter(e.target.value)}
            className="h-9 pl-9 text-xs bg-black/40 border-cyan-500/20 text-cyan-300 placeholder:text-cyan-700 focus:border-cyan-500/50"
          />
        </div>

        {/* Severity Filter Buttons */}
        <div className="flex gap-2">
          {(['all', 'low', 'medium', 'high'] as const).map((level) => (
            <button
              key={level}
              onClick={() => setSeverityFilter(level)}
              className={`flex-1 py-1.5 px-2 rounded text-[10px] font-bold uppercase border transition-colors ${severityFilter === level
                  ? 'bg-cyan-500/30 border-cyan-500/50 text-cyan-300'
                  : 'bg-black/40 border-cyan-500/10 text-cyan-600 hover:bg-cyan-500/10'
                }`}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      {/* Event Stream */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto space-y-2.5 pr-1 scrollbar-thin"
      >
        <AnimatePresence mode="popLayout">
          {recentAlerts.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-cyan-700 text-sm font-mono border border-dashed border-cyan-900/30 rounded-lg">
              <span className="animate-pulse">
                {alerts.length > 0 ? 'No matching events found' : 'Waiting for incoming events...'}
              </span>
            </div>
          ) : (
            recentAlerts.map((alert, index) => {
              const severityBadge = getSeverityBadge(alert.severity);
              return (
                <motion.div
                  key={`${alert.id}-${index}`}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                  className={`p-3 rounded-lg border glassmorphism-card ${getSeverityColor(alert.severity)}`}
                >
                  {/* Header Row */}
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      {getSeverityIcon(alert.severity)}
                      <span className="text-[10px] font-mono text-cyan-600">{formatTime(alert.timestamp)}</span>
                    </div>
                    {/* Severity Badge */}
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded border ${severityBadge.bg} ${severityBadge.color}`}>
                      {severityBadge.label}
                    </span>
                  </div>

                  {/* Description with Attack Type Icon */}
                  <div className="flex items-start gap-2.5 mb-2.5">
                    <div className="mt-0.5 p-1.5 rounded bg-cyan-500/10">
                      {getAttackTypeIcon(alert.description)}
                    </div>
                    <div className="text-xs font-medium text-cyan-200 leading-snug flex-1">
                      {alert.description}
                    </div>
                  </div>

                  {/* Footer Row */}
                  <div className="flex items-center justify-between pt-2 border-t border-cyan-500/10 text-[10px] font-mono">
                    <span className="flex items-center gap-1.5">
                      <span className="text-cyan-700 font-bold">Rule:</span>
                      <span className="text-cyan-500">{alert.ruleId}</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="text-cyan-700 font-bold">IP:</span>
                      <span className="text-cyan-500">{alert.srcIp}</span>
                    </span>
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      {/* Footer Stats */}
      <div className="mt-3 pt-3 border-t border-cyan-500/10 text-[10px] text-cyan-700 flex justify-between font-mono">
        <span>Displaying: <span className="text-cyan-500">{filteredAlerts.length}</span></span>
        <span>Total Events: <span className="text-cyan-500">{alerts.length}</span></span>
      </div>
    </div>
  );
};

export default LogPanel;
