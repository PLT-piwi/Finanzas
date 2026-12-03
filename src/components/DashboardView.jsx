import { useEffect } from 'react';
import { CATEGORY_COLORS } from '../constants';
import { drawMonthlyChart, formatCLP, groupByCategory } from '../utils';
import TxItem from './TxItem';

export default function DashboardView({ title, totals, monthTxs, monthlyHistory, canvasRef, onDeleteTx, onEditTx }) {
  const byCategory = groupByCategory(monthTxs);
  const overspent = totals.balance < 0;
  const scale = Math.max(totals.income, totals.expense, 1);
  const savingsRate = totals.income > 0 ? Math.max(0, Math.round((totals.balance / totals.income) * 100)) : 0;
  const colorOf = (cat) => CATEGORY_COLORS[cat] || CATEGORY_COLORS.Otro;

  useEffect(() => {
    const draw = () => drawMonthlyChart(canvasRef.current, monthlyHistory);
    draw();
    // Redibuja al cambiar el ancho y cuando termina de cargar la fuente
    const observer = new ResizeObserver(draw);
    observer.observe(canvasRef.current.parentElement);
    document.fonts.ready.then(draw);
    return () => observer.disconnect();
  }, [canvasRef, monthlyHistory]);

  return (
    <section className="view active">
      <header className="view__header">
        <h1 className="view__title">{title}</h1>
      </header>
      <div className={`month-summary ${overspent ? 'month-summary--over' : ''}`}>
        <div>
          <p className="month-summary__label">{overspent ? 'Gastaste de más' : 'Te quedan'}</p>
          <p className="month-summary__balance">{formatCLP(Math.abs(totals.balance))}</p>
        </div>
        <dl className="month-summary__figures">
          <dt>Ingresos</dt>
          <dd>{formatCLP(totals.income)}</dd>
          <dt>Gastos</dt>
          <dd>{formatCLP(totals.expense)}</dd>
          <dt>Tasa de ahorro</dt>
          <dd>{savingsRate}%</dd>
        </dl>
      </div>
      <div className="split-bar" aria-hidden="true">
        {byCategory.map(([cat, amt]) => (
          <span key={cat} className="split-bar__part" title={`${cat}: ${formatCLP(amt)}`} style={{ width: `${(amt / scale) * 100}%`, background: colorOf(cat) }} />
        ))}
        {totals.balance > 0 && (
          <span className="split-bar__part split-bar__part--free" title={`Te quedan: ${formatCLP(totals.balance)}`} style={{ width: `${(totals.balance / scale) * 100}%` }} />
        )}
      </div>
      {byCategory.length === 0 && <p className="empty-state">Sin gastos este mes.</p>}
      <ul className="split-list" aria-label="Gastos por categoría">
        {byCategory.map(([cat, amt]) => (
          <li key={cat}>
            <span className="split-list__swatch" style={{ background: colorOf(cat) }} />
            <span>{cat}</span>
            <span className="split-list__amount">{formatCLP(amt)}</span>
            <span className="split-list__pct">{Math.round((amt / totals.expense) * 100)}%</span>
          </li>
        ))}
      </ul>
      <div className="dashboard-section">
        <h2 className="section-title">Evolución mensual</h2>
        <div className="monthly-chart">
          <div>
            <canvas ref={canvasRef} />
          </div>
          <div className="chart-legend">
            <span className="legend-dot legend-dot--income" /> Ingresos
            <span className="legend-dot legend-dot--expense" /> Gastos
          </div>
        </div>
      </div>
      <div className="dashboard-section">
        <h2 className="section-title">Últimas transacciones</h2>
        <div className="card">
          {monthTxs.slice(0, 5).map((tx) => (
            <TxItem key={tx.id} tx={tx} onDelete={() => onDeleteTx(tx.id)} onEdit={() => onEditTx(tx)} />
          ))}
          {!monthTxs.length && <p className="empty-state">Agrega tu primer ingreso o gasto del mes en “Agregar”.</p>}
        </div>
      </div>
    </section>
  );
}

