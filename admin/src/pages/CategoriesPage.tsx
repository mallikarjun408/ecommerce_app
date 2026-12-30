import { catalogService } from '../api';
import { allowedUnitsFor, unitLabels } from '../catalog';
import { CategoryForm } from '../components/CategoryForm';
import { Icon, ListPagination, ListState, PageHeading, Panel, Status } from '../components/ui';
import { useEditor } from '../hooks/useEditor';
import { usePageList } from '../hooks/useList';
import type { Category } from '../types';

const loadCategoryPage = (page: number) => catalogService.getCategoriesPage(page);

export function CategoriesPage() {
  const { items, loading, error, reload, page, pages, total, setPage } = usePageList<Category>(loadCategoryPage);
  const editor = useEditor<Category>();
  return (
    <>
      <PageHeading eyebrow="CATALOG" title="Categories" description="A little organization goes a long way." action={<button className="button button-primary" onClick={editor.create}><Icon name="plus" size={18} /> Add category</button>} />
      {editor.isOpen && <CategoryForm key={editor.item?._id ?? 'new'} category={editor.item} onClose={editor.close} onSaved={reload} />}
      <Panel title="All categories" description="Keep your catalog organized and easy to explore.">
        <ListState loading={loading} error={error} empty={!items.length} icon="categories" title="No categories yet" description="Create a category to start organizing your products." onRetry={reload} />
        {!loading && !error && items.length > 0 && <div className="table-scroll"><table><thead><tr><th>Category</th><th>Slug</th><th>Allowed units</th><th>Status</th><th>Actions</th></tr></thead><tbody>{items.map(category => <tr key={category._id}><td><div className="category-name">{category.imageUrl && <img className="category-image" src={category.imageUrl} alt="" />}<strong>{category.name}</strong></div></td><td>{category.slug}</td><td>{allowedUnitsFor(category).map(unit => unitLabels[unit]).join(', ')}</td><td><Status value={category.isActive ? 'active' : 'inactive'} /></td><td><button className="button button-secondary" type="button" onClick={() => editor.edit(category)} aria-label={`Edit ${category.name}`}>Edit</button></td></tr>)}</tbody></table></div>}
        {!error && <ListPagination page={page} pages={pages} total={total} count={items.length} loading={loading} onPage={setPage} />}
      </Panel>
    </>
  );
}
