'use client';
// The data table of the registry. Edit a row or add a row, then save it with POST /api/registry.
import {useState} from 'react';
import type {RegistryRow} from '@/lib/db';

type Draft = {key: string; id?: number; name: string; folder: string; branch: string; last_refresh: string | null};

const toDraft = (r: RegistryRow): Draft => ({key: `row-${r.id}`, ...r});

export default function RegistryTable({initialRows}: {initialRows: RegistryRow[]}) {
  const [rows, setRows] = useState<Draft[]>(initialRows.map(toDraft));
  const [saved, setSaved] = useState<Record<string, string>>(
    Object.fromEntries(initialRows.map((r) => [`row-${r.id}`, JSON.stringify([r.name, r.folder, r.branch])])),
  );
  const [status, setStatus] = useState<Record<string, string>>({});

  const change = (key: string, field: 'name' | 'folder' | 'branch', value: string) =>
    setRows((all) => all.map((r) => (r.key === key ? {...r, [field]: value} : r)));

  const add = () =>
    setRows((all) => [...all, {key: `new-${Date.now()}`, name: '', folder: '', branch: '', last_refresh: null}]);

  const save = async (row: Draft) => {
    setStatus((s) => ({...s, [row.key]: 'Saving...'}));
    const response = await fetch('/api/registry', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({id: row.id, name: row.name, folder: row.folder, branch: row.branch}),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setStatus((s) => ({...s, [row.key]: `Error ${response.status}: ${body.error ?? 'save failed'}`}));
      return;
    }
    const fresh = toDraft(body.row as RegistryRow);
    setRows((all) => all.map((r) => (r.key === row.key ? fresh : r)));
    setSaved((s) => ({...s, [fresh.key]: JSON.stringify([fresh.name, fresh.folder, fresh.branch])}));
    setStatus((s) => ({...s, [row.key]: '', [fresh.key]: 'Saved'}));
  };

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Folder</th>
            <th scope="col">Branch</th>
            <th scope="col">Last refresh</th>
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const dirty = saved[r.key] !== JSON.stringify([r.name, r.folder, r.branch]);
            return (
              <tr key={r.key} className={dirty ? 'dirty' : undefined}>
                <td>
                  <input aria-label="Name" value={r.name} onChange={(e) => change(r.key, 'name', e.target.value)} />
                </td>
                <td>
                  <input aria-label="Folder" value={r.folder} onChange={(e) => change(r.key, 'folder', e.target.value)} />
                </td>
                <td>
                  <input aria-label="Branch" value={r.branch} onChange={(e) => change(r.key, 'branch', e.target.value)} />
                </td>
                <td className="muted">{r.last_refresh ?? '-'}</td>
                <td className="actions">
                  <button type="button" onClick={() => save(r)} disabled={!dirty}>
                    Save
                  </button>
                  {r.id ? (
                    <a href={`/docs/${encodeURIComponent(r.name)}`} className="open-link">
                      Open
                    </a>
                  ) : null}
                  <span className="row-status" role="status">
                    {status[r.key]}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <button type="button" className="add-row" onClick={add}>
        Add a row
      </button>
    </div>
  );
}
