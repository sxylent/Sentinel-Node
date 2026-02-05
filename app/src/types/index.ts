/**
 * Sentinel Node - Type Definitions
 */

export interface WazuhAlert {
  id: string;
  timestamp: string;
  ruleId: string;
  description: string;
  severity: number;
  agent: string;
  srcIp: string;
  dstIp: string;
  protocol: string;
  location: string;
  isDemo?: boolean;
}

export interface AttackEvent {
  id: string;
  timestamp: string;
  ruleId: string;
  description: string;
  severity: number;
  srcIp: string;
  agent: string;
}

export interface ConnectionStatus {
  connected: boolean;
  wazuhHost: string;
  timestamp: number;
}

export interface HeartbeatData {
  timestamp: number;
  connected: boolean;
  totalEvents: number;
}

export interface StatsData {
  totalEvents: number;
  threatLevel: number;
  highSeverityCount: number;
  mediumSeverityCount: number;
  lowSeverityCount: number;
}

export type SeverityLevel = 'low' | 'medium' | 'high' | 'critical';

export interface Projectile {
  id: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  speed: number;
  color: string;
  severity: number;
  description: string;
  srcIp: string;
  timestamp: number;
  active: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

export interface DataPulse {
  y: number;
  speed: number;
  alpha: number;
  active: boolean;
}

export interface AnalyticsData {
  timestamp: string;
  totalAttacks: number;
  attackTypes: AttackBreakdown[];
  topSourceIp: string;
}

export interface AttackBreakdown {
  type: string;
  count: number;
  color: string;
}

export interface AnalyticsDataPoint {
  timestamp: string;
  totalAttacks: number;
  bruteForce: number;
  portScan: number;
  malware: number;
  webAttacks: number;
  topSourceIp: string;
}

export interface FilterState {
  ruleId: string;
  sourceIp: string;
  severity: 'all' | 'low' | 'medium' | 'high';
}
