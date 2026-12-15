import { useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

interface ExpandingButtonProps {
  icon?: ReactNode;
  label: string;
  expandedText: string;
  onClick?: () => void;
  className?: string;
}

export function ExpandingButton({
  icon,
  label,
  expandedText,
  onClick,
  className,
}: ExpandingButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  return (
    <motion.span
      layout
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      onClick={onClick}
      whileTap={{ scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 overflow-hidden rounded-full bg-indigo-500 px-3.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition-colors hover:bg-indigo-400 cursor-pointer',
        className
      )}
    >
      {icon}
      <span>{label}</span>
      <motion.span
        initial={false}
        animate={
          prefersReducedMotion
            ? { width: 'auto', opacity: 1 }
            : hovered
            ? { width: 'auto', opacity: 1 }
            : { width: 0, opacity: 0 }
        }
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        className="inline-block overflow-hidden whitespace-nowrap font-mono text-[11px] text-indigo-100"
      >
        {expandedText}
      </motion.span>
    </motion.span>
  );
}
