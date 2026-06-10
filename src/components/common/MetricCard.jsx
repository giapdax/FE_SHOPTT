function MetricCard({ detail, icon: Icon, label, value }) {
  return (
    <div className="metric-card">
      <Icon size={26} />
      <span>{label}</span>
      <strong>{value}</strong>
      <p>{detail}</p>
    </div>
  )
}

export default MetricCard
