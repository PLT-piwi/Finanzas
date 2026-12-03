import { CATEGORY_COLORS, MONTHS } from '../constants';
import { formatCLP } from '../utils';

export default function TxItem({ tx, onDelete, onEdit }) {
  return (
    <div className="tx-item">
      <span className="tx-item__dot" style={{ background: CATEGORY_COLORS[tx.category] || CATEGORY_COLORS.Otro }} />
      <div className="tx-item__info">
        <p className="tx-item__desc">{tx.description}</p>
        <p className="tx-item__meta">
          {tx.category}, {MONTHS[tx.month].toLowerCase()} {tx.year}
        </p>
      </div>
      <span className={`tx-item__amount tx-item__amount--${tx.type === 'income' ? 'income' : 'expense'}`}>
        {tx.type === 'income' ? '+' : '-'}
        {formatCLP(tx.amount)}
      </span>
      <div className="tx-item__actions">
        <button className="tx-item__btn tx-item__btn--edit" onClick={onEdit}>
          Editar
        </button>
        <button className="tx-item__btn tx-item__btn--delete" onClick={onDelete}>
          Eliminar
        </button>
      </div>
    </div>
  );
}