/**
 * Sentinel Node - Visualizer Component (RESTORED ALIGNMENT)
 * Canvas-based HUD visualization with proper layering
 * 
 * LAYER STRUCTURE:
 * - Layer 1 (Back): Giant Faded Text & Grid (in BackgroundLayers)
 * - Layer 2 (Middle): Uplink Line (50vh from top)
 * - Layer 3 (Front): Hexagon Node (absolute center)
 */

import { useRef, useEffect, useCallback, useState } from 'react';
import type { WazuhAlert, Projectile, Particle } from '@/types';

interface VisualizerProps {
  alerts: WazuhAlert[];
  onStatsUpdate?: (stats: { totalEvents: number; threatLevel: number }) => void;
  onRadarTrigger?: (x: number, y: number) => void;
  radarRipple: { active: boolean; x: number; y: number } | null;
}

// Severity color mapping
const getSeverityColor = (severity: number): string => {
  if (severity >= 10) return '#ff0040';
  if (severity >= 5) return '#ff8800';
  return '#00ccff';
};

// Extended projectile with trail history
interface CometProjectile extends Projectile {
  trail: { x: number; y: number }[];
  maxTrailLength: number;
}

export const Visualizer: React.FC<VisualizerProps> = ({
  alerts,
  onStatsUpdate,
  onRadarTrigger,
  radarRipple
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);
  const projectilesRef = useRef<CometProjectile[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const shieldRipplesRef = useRef<{ x: number; y: number; radius: number; alpha: number; color: string }[]>([]);
  const radarRipplesRef = useRef<{ radius: number; alpha: number }[]>([]);
  const nodeFlashRef = useRef(0);
  const cameraShakeRef = useRef({ x: 0, y: 0, intensity: 0 });

  // Gyroscopic ring rotations
  const ring1Rotation = useRef(0);
  const ring2Rotation = useRef(0);
  const ring3Rotation = useRef(0);

  // Breathing effect
  const breathePhase = useRef(0);

  const [dimensions, setDimensions] = useState({ width: 600, height: 600 });

  // Initialize canvas dimensions - DYNAMIC SIZING (No 600px limit)
  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        // Use full width/height of the container
        setDimensions({
          width: rect.width,
          height: rect.height
        });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);

    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Create a new comet projectile from alert
  const createProjectile = useCallback((alert: WazuhAlert): CometProjectile => {
    const { width, height } = dimensions;
    const centerX = width / 2;
    const centerY = height / 2;

    // Random spawn point on edge of screen (Dynamic based on container size)
    const edge = Math.floor(Math.random() * 4);
    let x = 0, y = 0;

    switch (edge) {
      case 0: x = Math.random() * width; y = -50; break;
      case 1: x = width + 50; y = Math.random() * height; break;
      case 2: x = Math.random() * width; y = height + 50; break;
      case 3: x = -50; y = Math.random() * height; break;
    }

    const color = getSeverityColor(alert.severity);
    const speed = 3 + (alert.severity / 3);

    return {
      id: alert.id,
      x,
      y,
      targetX: centerX,
      targetY: centerY,
      speed,
      color,
      severity: alert.severity,
      description: alert.description,
      srcIp: alert.srcIp,
      timestamp: Date.now(),
      active: true,
      trail: [],
      maxTrailLength: 15 + alert.severity
    };
  }, [dimensions]);

  // Create explosion particles
  const createExplosion = useCallback((x: number, y: number, color: string, intensity: number = 1) => {
    const particleCount = Math.floor(20 * intensity);

    for (let i = 0; i < particleCount; i++) {
      const angle = (Math.PI * 2 * i) / particleCount + Math.random() * 0.5;
      const speed = 3 + Math.random() * 5;

      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        maxLife: 40 + Math.random() * 30,
        color,
        size: 2 + Math.random() * 4
      });
    }
  }, []);

  // Create shield ripple effect
  const createShieldRipple = useCallback((x: number, y: number, color: string, intensity: number) => {
    shieldRipplesRef.current.push({
      x,
      y,
      radius: 20,
      alpha: 1 * intensity,
      color
    });
  }, []);

  // Trigger camera shake
  const triggerCameraShake = useCallback((intensity: number) => {
    cameraShakeRef.current.intensity = intensity;
  }, []);

  // Handle click on canvas (check if clicked on node)
  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const { width, height } = dimensions;
    const centerX = width / 2;
    const centerY = height / 2;
    const nodeRadius = 65; // Updated radius

    // Check if click is within node area
    const dx = clickX - centerX;
    const dy = clickY - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < nodeRadius + 40) {
      // Trigger radar ripple
      radarRipplesRef.current.push({ radius: 10, alpha: 1 });
      onRadarTrigger?.(centerX, centerY);
    }
  }, [dimensions, onRadarTrigger]);

  // Process new alerts
  useEffect(() => {
    if (alerts.length > 0) {
      const latestAlert = alerts[alerts.length - 1];
      const projectile = createProjectile(latestAlert);
      projectilesRef.current.push(projectile);

      onStatsUpdate?.({
        totalEvents: alerts.length,
        threatLevel: Math.max(...alerts.map(a => a.severity), 0)
      });
    }
  }, [alerts, createProjectile, onStatsUpdate]);

  // Process external radar ripple
  useEffect(() => {
    if (radarRipple?.active) {
      radarRipplesRef.current.push({ radius: 10, alpha: 1 });
    }
  }, [radarRipple]);

  // Main animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = dimensions;
    const centerX = width / 2;
    const centerY = height / 2;
    const baseNodeRadius = 65; // INCREASED NODE SIZE (was 50)

    const animate = () => {
      // Apply camera shake
      const shake = cameraShakeRef.current;
      let offsetX = 0, offsetY = 0;

      if (shake.intensity > 0) {
        offsetX = (Math.random() - 0.5) * shake.intensity;
        offsetY = (Math.random() - 0.5) * shake.intensity;
        shake.intensity *= 0.9;
        if (shake.intensity < 0.5) shake.intensity = 0;
      }

      // Clear canvas - TRANSPARENT BACKGROUND
      ctx.clearRect(0, 0, width, height);

      ctx.save();
      ctx.translate(offsetX, offsetY);

      // Update gyroscopic rotations
      ring1Rotation.current += 0.008;
      ring2Rotation.current -= 0.012;
      ring3Rotation.current += 0.016;

      // Update breathing phase
      breathePhase.current += 0.03;
      const breatheScale = 1 + Math.sin(breathePhase.current) * 0.05;

      // Flash effect decay
      if (nodeFlashRef.current > 0) {
        nodeFlashRef.current -= 0.04;
      }

      // ========================================
      // GYROSCOPIC RINGS (3 concentric)
      // ========================================
      const flashIntensity = nodeFlashRef.current;
      const ringColor = flashIntensity > 0
        ? `rgba(255, 0, 64, ${0.6 + flashIntensity * 0.4})`
        : '#00d4aa';
      const ringGlow = flashIntensity > 0 ? '#ff0040' : '#00d4aa';

      // Ring 1 - Outer hexagon (slowest)
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.scale(breatheScale, breatheScale);
      ctx.rotate(ring1Rotation.current);

      ctx.shadowBlur = 20;
      ctx.shadowColor = ringGlow;
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 1.5;

      const r1 = baseNodeRadius + 25;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 2;
        const x = Math.cos(angle) * r1;
        const y = Math.sin(angle) * r1;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();

      // Ring nodes
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 2;
        const x = Math.cos(angle) * r1;
        const y = Math.sin(angle) * r1;
        ctx.fillStyle = ringColor;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Ring 2 - Middle circle (medium speed, opposite direction)
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.scale(breatheScale * 0.85, breatheScale * 0.85);
      ctx.rotate(ring2Rotation.current);

      ctx.shadowBlur = 15;
      ctx.shadowColor = ringGlow;
      ctx.strokeStyle = flashIntensity > 0
        ? `rgba(255, 0, 64, ${0.4 + flashIntensity * 0.3})`
        : 'rgba(0, 212, 170, 0.7)';
      ctx.lineWidth = 1.5;

      const r2 = baseNodeRadius + 15;
      ctx.beginPath();
      ctx.arc(0, 0, r2, 0, Math.PI * 2);
      ctx.stroke();

      // Inner decorative marks
      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI / 6) * i;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * (r2 - 6), Math.sin(angle) * (r2 - 6));
        ctx.lineTo(Math.cos(angle) * r2, Math.sin(angle) * r2);
        ctx.stroke();
      }
      ctx.restore();

      // Ring 3 - Inner hexagon (fastest)
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.scale(breatheScale * 0.7, breatheScale * 0.7);
      ctx.rotate(ring3Rotation.current);

      ctx.shadowBlur = 12;
      ctx.shadowColor = ringGlow;
      ctx.strokeStyle = flashIntensity > 0
        ? `rgba(255, 0, 64, ${0.5 + flashIntensity * 0.5})`
        : 'rgba(0, 212, 170, 0.9)';
      ctx.lineWidth = 2;

      const r3 = baseNodeRadius;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 2;
        const x = Math.cos(angle) * r3;
        const y = Math.sin(angle) * r3;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();

      // Inner core glow
      const coreGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, r3 * 0.6);
      coreGradient.addColorStop(0, flashIntensity > 0
        ? `rgba(255, 0, 64, ${0.4 + flashIntensity * 0.4})`
        : 'rgba(0, 212, 170, 0.3)');
      coreGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreGradient;
      ctx.fill();
      ctx.restore();

      // Center core
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.shadowBlur = 25;
      ctx.shadowColor = ringGlow;
      ctx.fillStyle = flashIntensity > 0 ? '#ff0040' : '#00d4aa';
      ctx.beginPath();
      ctx.arc(0, 0, 8 * breatheScale, 0, Math.PI * 2);
      ctx.fill();

      // Core inner dot
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // ========================================
      // RADAR RIPPLES (from click)
      // ========================================
      radarRipplesRef.current = radarRipplesRef.current.filter(ripple => {
        ripple.radius += 8;
        ripple.alpha -= 0.02;

        if (ripple.alpha <= 0) return false;

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.strokeStyle = `rgba(0, 212, 170, ${ripple.alpha})`;
        ctx.lineWidth = 2;
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#00d4aa';
        ctx.beginPath();
        ctx.arc(0, 0, ripple.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        return true;
      });

      // ========================================
      // COMET PROJECTILES
      // ========================================
      projectilesRef.current = projectilesRef.current.filter(proj => {
        if (!proj.active) return false;

        const dx = proj.targetX - proj.x;
        const dy = proj.targetY - proj.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < baseNodeRadius + 15) {
          nodeFlashRef.current = 1;
          const impactIntensity = proj.severity / 10;

          createExplosion(proj.x, proj.y, proj.color, impactIntensity);
          createShieldRipple(proj.x, proj.y, proj.color, impactIntensity);

          if (proj.severity >= 8) {
            triggerCameraShake(proj.severity);
          }

          return false;
        }

        const moveX = (dx / distance) * proj.speed;
        const moveY = (dy / distance) * proj.speed;
        proj.x += moveX;
        proj.y += moveY;

        proj.trail.unshift({ x: proj.x, y: proj.y });
        if (proj.trail.length > proj.maxTrailLength) {
          proj.trail.pop();
        }

        // Draw comet trail
        if (proj.trail.length > 1) {
          ctx.save();
          for (let i = 0; i < proj.trail.length - 1; i++) {
            const alpha = (1 - i / proj.trail.length) * 0.8;
            const width = (1 - i / proj.trail.length) * 5;

            ctx.strokeStyle = proj.color;
            ctx.globalAlpha = alpha;
            ctx.lineWidth = width;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(proj.trail[i].x, proj.trail[i].y);
            ctx.lineTo(proj.trail[i + 1].x, proj.trail[i + 1].y);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Draw comet head
        ctx.save();
        ctx.shadowBlur = 20;
        ctx.shadowColor = proj.color;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, 4 + proj.severity / 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.5;
        ctx.fillStyle = proj.color;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, 8 + proj.severity / 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        return true;
      });

      // ========================================
      // SHIELD RIPPLES (from impacts)
      // ========================================
      shieldRipplesRef.current = shieldRipplesRef.current.filter(ripple => {
        ripple.radius += 4;
        ripple.alpha -= 0.025;

        if (ripple.alpha <= 0) return false;

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.strokeStyle = ripple.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = ripple.alpha;
        ctx.shadowBlur = 12;
        ctx.shadowColor = ripple.color;
        ctx.beginPath();
        ctx.arc(0, 0, ripple.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = ripple.alpha * 0.5;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, ripple.radius * 0.7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        return true;
      });

      // ========================================
      // EXPLOSION PARTICLES
      // ========================================
      particlesRef.current = particlesRef.current.filter(particle => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.life -= 1 / particle.maxLife;
        particle.vx *= 0.97;
        particle.vy *= 0.97;

        if (particle.life <= 0) return false;

        ctx.save();
        ctx.globalAlpha = particle.life;
        ctx.shadowBlur = 8;
        ctx.shadowColor = particle.color;
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size * particle.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        return true;
      });

      ctx.restore(); // End camera shake

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationRef.current);
    };
  }, [dimensions, createProjectile, createExplosion, createShieldRipple, triggerCameraShake]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full flex items-center justify-center bg-transparent overflow-hidden"
    >
      {/* 
        LAYER: BACKGROUND ACCENTS (Moved from BackgroundLayers for centering) 
        These are now absolutely centered relative to the visualizer container
      */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-0">
        {/* Radial Gradient Glow - Power Core Effect */}
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{
            width: '600px',
            height: '600px',
            background: 'radial-gradient(circle, rgba(0, 212, 170, 0.08) 0%, rgba(0, 100, 120, 0.03) 40%, transparent 70%)',
            filter: 'blur(40px)',
          }}
        />

        {/* Radar Ripple Concentric Rings */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div
            className="absolute rounded-full border border-cyan-500/10 animate-radar-ripple"
            style={{ width: '300px', height: '300px', left: '-150px', top: '-150px' }}
          />
          <div
            className="absolute rounded-full border border-cyan-500/10 animate-radar-ripple-delayed"
            style={{ width: '300px', height: '300px', left: '-150px', top: '-150px' }}
          />
          <div
            className="absolute rounded-full border border-cyan-500/10 animate-radar-ripple-delayed-2"
            style={{ width: '300px', height: '300px', left: '-150px', top: '-150px' }}
          />
        </div>

        {/* Additional smaller ripples */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div
            className="absolute rounded-full border border-cyan-500/5 animate-radar-ripple"
            style={{ width: '200px', height: '200px', left: '-100px', top: '-100px', animationDuration: '4s' }}
          />
        </div>
      </div>

      {/* UPLINK LINE - Layer 2 (Middle) - spans from top to center */}
      <div
        className="absolute left-1/2 -translate-x-1/2 w-[2px] pointer-events-none z-10"
        style={{
          top: 0,
          height: '50vh',
          background: 'linear-gradient(to bottom, rgba(0, 212, 170, 0.4) 0%, rgba(0, 212, 170, 0.1) 70%, transparent 100%)'
        }}
      >
        {/* Animated packet flow */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="animate-packet-flow">
            <div className="w-2 h-2 bg-cyan-400 rounded-full shadow-[0_0_10px_rgba(0,212,170,0.8)] mb-8 mx-auto" />
            <div className="w-1.5 h-1.5 bg-cyan-300 rounded-full shadow-[0_0_8px_rgba(0,212,170,0.6)] mb-12 mx-auto" />
            <div className="w-2 h-2 bg-cyan-400 rounded-full shadow-[0_0_10px_rgba(0,212,170,0.8)] mx-auto" />
          </div>
        </div>
      </div>

      {/* HEXAGON NODE - Layer 3 (Front) */}
      <div className="relative z-20 bg-transparent flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={dimensions.width}
          height={dimensions.height}
          className="block bg-transparent"
          style={{
            width: '100%',
            height: '100%'
          }}
          onClick={handleCanvasClick}
        />
      </div>
    </div>
  );
};

export default Visualizer;
