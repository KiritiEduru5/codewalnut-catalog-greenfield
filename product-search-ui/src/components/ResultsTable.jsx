import { formatPrice } from '../format.js';

const CATEGORY_LABEL = { ELECTRONICS: 'Electronics', OFFICE: 'Office', TOOLS: 'Tools' };

export default function ResultsTable({ items }) {
  return (
    <div className="table-responsive">
      <table className="table table-striped align-middle">
        <caption className="visually-hidden">Product search results</caption>
        <thead>
          <tr>
            <th scope="col">ID</th>
            <th scope="col">Name</th>
            <th scope="col">Category</th>
            <th scope="col" className="text-end">Price</th>
          </tr>
        </thead>
        <tbody>
          {items.map((p) => (
            <tr key={p.id}>
              <td className="text-nowrap">{p.id}</td>
              <td>{p.name}</td>
              <td>
                <span className={`badge badge-cat badge-${p.category}`}>{CATEGORY_LABEL[p.category] ?? p.category}</span>
              </td>
              <td className="text-end text-nowrap price">{formatPrice(p.priceCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}