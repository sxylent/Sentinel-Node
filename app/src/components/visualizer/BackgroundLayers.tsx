/**
 * Sentinel Node - Background Layers Component
 * Multi-layered background with depth effects
 * 
 * Features:
 * - Base grid layer (cyan, low opacity)
 * - Noise texture overlay
 * - Typography layer with drift animation
 * - Radial gradient glow (Power Core effect)
 * - Concentric radar ripples
 */

import { motion } from 'framer-motion';

export const BackgroundLayers: React.FC = () => {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      {/* Base Layer: Dark background with subtle cyan grid */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,10,15,1) 100%)
          `,
        }}
      />

      {/* Grid Layer */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `
            linear-gradient(rgba(0, 212, 170, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 212, 170, 0.03) 1px, transparent 1px)
          `,
          backgroundSize: '50px 50px',
        }}
      />

      {/* Noise Texture Overlay */}
      <div className="noise-overlay" />

      {/* Typography Layer: Giant Faded Text */}
      <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
        <motion.div
          className="absolute whitespace-nowrap animate-typography-drift"
          style={{
            fontSize: 'clamp(120px, 20vw, 300px)',
            fontWeight: 900,
            letterSpacing: '0.1em',
            color: 'rgba(0, 212, 170, 0.03)',
            textTransform: 'uppercase',
            userSelect: 'none',
          }}
        >
          SENTINEL NODE
        </motion.div>
        <motion.div
          className="absolute whitespace-nowrap animate-typography-drift"
          style={{
            fontSize: 'clamp(80px, 15vw, 200px)',
            fontWeight: 900,
            letterSpacing: '0.15em',
            color: 'rgba(0, 212, 170, 0.02)',
            textTransform: 'uppercase',
            userSelect: 'none',
            marginTop: '20vh',
            animationDirection: 'reverse',
            animationDuration: '25s',
          }}
        >
          SSXYYLENT
        </motion.div>
      </div>

      {/* Background elements preserved */}

    </div>
  );
};

export default BackgroundLayers;
