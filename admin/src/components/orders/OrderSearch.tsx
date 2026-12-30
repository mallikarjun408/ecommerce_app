import { useState, type FormEvent } from 'react';

export function OrderSearch({ onSearch }: { onSearch: (term: string) => void }) {
  const [term, setTerm] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    onSearch(term.trim());
  }

  return (
    <form className="order-search" onSubmit={submit}>
      <label htmlFor="order-search">Find by order number or city</label>
      <div><input id="order-search" value={term} onChange={event => setTerm(event.target.value)} placeholder="Order number" /><button className="button button-secondary" type="submit">Search</button></div>
    </form>
  );
}
