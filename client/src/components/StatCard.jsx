import { motion } from 'framer-motion';

export default function StatCard({ label, value, hint, icon: Icon, tone = 'primary', index = 0 }) {
  const palette = {
    primary: { bg: 'var(--primary-soft)', color: 'var(--primary)' },
    success: { bg: 'var(--success-soft)', color: 'var(--success)' },
    warning: { bg: 'var(--warning-soft)', color: 'var(--warning)' },
    info: { bg: 'var(--info-soft)', color: 'var(--info)' },
    danger: { bg: 'var(--danger-soft)', color: 'var(--danger)' },
  }[tone] || { bg: 'var(--primary-soft)', color: 'var(--primary)' };

  return (
    <motion.div
      className="card card-interactive stat-card"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5, scale: 1.025 }}
      whileTap={{ scale: 0.99 }}
      transition={{ duration: 0.24, delay: index * 0.05 }}
    >
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {hint && <div className="stat-hint">{hint}</div>}
      </div>
      {Icon && (
        <div className="stat-icon" style={{ background: palette.bg, color: palette.color }}>
          <Icon size={20} />
        </div>
      )}
    </motion.div>
  );
}
