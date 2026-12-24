interface StatsCardsProps {
  stats: {
    totalMembers: number;
    activeMembers: number;
    overdueMembers: number;
    totalRevenue: number;
  };
}

export default function StatsCards({ stats }: StatsCardsProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: "ARS",
      minimumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <div className="max-w-7xl mx-auto mt-8 grid grid-cols-1 md:grid-cols-4 gap-6">
      <div className="premium-card rounded-2xl p-6 border border-emerald-900/20 text-center">
        <div className="text-4xl font-bold text-emerald-400 mb-2">
          {stats.activeMembers}
        </div>
        <p className="text-gray-400">Socios Activos</p>
      </div>
      <div className="premium-card rounded-2xl p-6 border border-red-900/20 text-center">
        <div className="text-4xl font-bold text-red-400 mb-2">
          {stats.overdueMembers}
        </div>
        <p className="text-gray-400">Pagos Vencidos</p>
      </div>
      <div className="premium-card rounded-2xl p-6 border border-gold-900/20 text-center">
        <div className="text-4xl font-bold text-gold-400 mb-2">
          {formatCurrency(stats.totalRevenue)}
        </div>
        <p className="text-gray-400">Ingresos Mensuales</p>
      </div>
      <div className="premium-card rounded-2xl p-6 border border-blue-900/20 text-center">
        <div className="text-4xl font-bold text-blue-400 mb-2">
          {stats.totalMembers}
        </div>
        <p className="text-gray-400">Total de Socios</p>
      </div>
    </div>
  );
}