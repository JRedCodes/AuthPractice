import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchWithAuth } from "../api/http";
import { useAuth } from "../auth/useAuth";

export default function AppHome() {
  const { user, signOut } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const sortedNotes = useMemo(
    () =>
      [...notes].sort((a, b) => {
        const at = new Date(a.created_at).getTime();
        const bt = new Date(b.created_at).getTime();
        return bt - at;
      }),
    [notes]
  );

  const loadNotes = useCallback(async () => {
    setMsg("");
    setLoading(true);
    try {
      const data = await fetchWithAuth("/notes");
      setNotes(data.notes ?? data);
    } catch (e) {
      setMsg(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  async function createNote(e) {
    e.preventDefault();
    setMsg("");
    try {
      const created = await fetchWithAuth("/notes", {
        method: "POST",
        body: JSON.stringify({ title, body }),
      });
      const note = created.note ?? created;
      setNotes((prev) => [note, ...prev]);
      setTitle("");
      setBody("");
    } catch (e2) {
      setMsg(e2?.message || String(e2));
    }
  }

  async function deleteNote(id) {
    setMsg("");
    try {
      await fetchWithAuth(`/notes/${id}`, { method: "DELETE" });
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (e) {
      setMsg(e?.message || String(e));
    }
  }

  async function handleLogout() {
    setMsg("");
    try {
      await signOut();
      window.location.assign("/");
    } catch (e) {
      setMsg(e?.message || String(e));
    }
  }

  return (
    <div className="container">
      <div className="card stack">
        <div className="row">
          <div className="stack" style={{ gap: 6 }}>
            <h1>App</h1>
            <p className="muted">
              Signed in as <b>{user?.email}</b>
            </p>
          </div>
          <div className="row" style={{ justifyContent: "flex-end" }}>
            <button className="btn" onClick={loadNotes} disabled={loading}>
              Refresh
            </button>
            <button className="btn" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>

        <hr />

        <form onSubmit={createNote} className="stack" style={{ maxWidth: 560 }}>
          <h2>Create note</h2>
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            required
          />
          <textarea
            className="textarea"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Body (optional)"
          />
          <button className="btn btn-primary" type="submit" disabled={!title.trim()}>
            Add
          </button>
        </form>

        <hr />

        <h2>Notes</h2>
        {loading ? (
          <p className="muted">Loading...</p>
        ) : sortedNotes.length === 0 ? (
          <p className="muted">No notes yet.</p>
        ) : (
          <div className="stack">
            {sortedNotes.map((n) => (
              <div key={n.id} className="note">
                <div className="row" style={{ alignItems: "flex-start" }}>
                  <div className="stack" style={{ gap: 6 }}>
                    <h3 className="note-title">{n.title}</h3>
                    {n.body && <p className="muted">{n.body}</p>}
                    {n.created_at && (
                      <p className="note-meta">{new Date(n.created_at).toLocaleString()}</p>
                    )}
                  </div>
                  <button className="btn btn-danger" onClick={() => deleteNote(n.id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {msg && <p className="muted">{msg}</p>}
      </div>
    </div>
  );
}

