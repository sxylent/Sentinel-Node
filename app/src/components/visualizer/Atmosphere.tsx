/**
 * Sentinel Node - Atmosphere Component
 * Creates the cyberpunk HUD environment with:
 * - Perspective grid floor (retro-wave style)
 * - Digital particles with network connections
 * - Vignette overlay
 * - CRT scanlines
 */

import { useRef, useEffect, useState } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

export const Atmosphere: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const gridOffsetRef = useRef(0);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  // Initialize canvas dimensions
  useEffect(() => {
    const updateDimensions = () => {
      setDimensions({
        width: window.innerWidth,
        height: window.innerHeight
      });
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Initialize particles
  useEffect(() => {
    const particleCount = 50;
    particlesRef.current = [];
    
    for (let i = 0; i < particleCount; i++) {
      particlesRef.current.push({
        x: Math.random() * dimensions.width,
        y: Math.random() * dimensions.height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        size: Math.random() * 2 + 1,
        alpha: Math.random() * 0.5 + 0.2
      });
    }
  }, [dimensions]);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = dimensions;
    const horizonY = height * 0.55;
    const centerX = width / 2;

    let animationId: number;

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      // ========================================
      // 1. PERSPECTIVE GRID FLOOR (Retro-wave)
      // ========================================
      gridOffsetRef.current += 0.5;
      if (gridOffsetRef.current > 40) gridOffsetRef.current = 0;

      ctx.save();
      
      // Vertical lines (perspective)
      const vanishingPointX = centerX;
      const vanishingPointY = horizonY;
      
      for (let i = -20; i <= 20; i++) {
        const x = centerX + i * 80;
        const gradient = ctx.createLinearGradient(x, height, vanishingPointX, vanishingPointY);
        gradient.addColorStop(0, 'rgba(0, 255, 200, 0.15)');
        gradient.addColorStop(1, 'rgba(0, 255, 200, 0)');
        
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, height);
        ctx.lineTo(vanishingPointX, vanishingPointY);
        ctx.stroke();
      }

      // Horizontal lines (moving toward horizon)
      for (let i = 0; i < 15; i++) {
        const y = height - Math.pow(i / 15, 2) * (height - horizonY);
        const offsetY = y - gridOffsetRef.current * Math.pow(i / 15, 2);
        
        if (offsetY > horizonY && offsetY < height) {
          const alpha = 0.1 * (1 - i / 15);
          ctx.strokeStyle = `rgba(0, 255, 200, ${alpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, offsetY);
          ctx.lineTo(width, offsetY);
          ctx.stroke();
        }
      }
      ctx.restore();

      // ========================================
      // 2. DIGITAL PARTICLES WITH NETWORK WEB
      // ========================================
      const particles = particlesRef.current;
      const connectionDistance = 120;

      // Update and draw particles
      particles.forEach((particle, i) => {
        // Update position
        particle.x += particle.vx;
        particle.y += particle.vy;

        // Wrap around screen
        if (particle.x < 0) particle.x = width;
        if (particle.x > width) particle.x = 0;
        if (particle.y < 0) particle.y = height;
        if (particle.y > height) particle.y = 0;

        // Draw connections to nearby particles
        for (let j = i + 1; j < particles.length; j++) {
          const other = particles[j];
          const dx = particle.x - other.x;
          const dy = particle.y - other.y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < connectionDistance) {
            const alpha = (1 - distance / connectionDistance) * 0.15;
            ctx.strokeStyle = `rgba(0, 255, 200, ${alpha})`;
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.moveTo(particle.x, particle.y);
            ctx.lineTo(other.x, other.y);
            ctx.stroke();
          }
        }

        // Draw particle
        ctx.save();
        ctx.fillStyle = `rgba(0, 255, 200, ${particle.alpha})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'rgba(0, 255, 200, 0.5)';
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      animationId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [dimensions]);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden">
      {/* Particle and Grid Canvas */}
      <canvas
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        className="absolute inset-0"
      />

      {/* ========================================
          3. VIGNETTE OVERLAY
      ======================================== */}
      <div 
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(ellipse at center, 
              transparent 0%, 
              transparent 50%, 
              rgba(0, 0, 0, 0.4) 80%, 
              rgba(0, 0, 0, 0.8) 100%
            )
          `
        }}
      />

      {/* ========================================
          4. CRT SCANLINES
      ======================================== */}
      <div 
        className="absolute inset-0 opacity-[0.08]"
        style={{
          background: `
            repeating-linear-gradient(
              0deg,
              rgba(0, 0, 0, 0.3),
              rgba(0, 0, 0, 0.3) 1px,
              transparent 1px,
              transparent 2px
            )
          `,
          backgroundSize: '100% 4px'
        }}
      />

      {/* CRT Flicker Effect */}
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          animation: 'crtFlicker 0.15s infinite',
          background: 'rgba(0, 255, 200, 0.01)'
        }}
      />

      {/* Horizontal Scan Line */}
      <div 
        className="absolute w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent"
        style={{
          animation: 'scanlineMove 4s linear infinite',
          boxShadow: '0 0 10px rgba(0, 255, 200, 0.5)'
        }}
      />

      {/* Corner Decorations */}
      <div className="absolute top-4 left-4 w-16 h-16 border-l-2 border-t-2 border-cyan-500/40" />
      <div className="absolute top-4 right-4 w-16 h-16 border-r-2 border-t-2 border-cyan-500/40" />
      <div className="absolute bottom-4 left-4 w-16 h-16 border-l-2 border-b-2 border-cyan-500/40" />
      <div className="absolute bottom-4 right-4 w-16 h-16 border-r-2 border-b-2 border-cyan-500/40" />
    </div>
  );
};

export default Atmosphere;
