import { useState, useEffect, useRef, useCallback } from "react";

const PAGE_SIZE = 20;

const fetchItems = async (page, signal) => {
  const res = await fetch(
    `https://jsonplaceholder.typicode.com/posts?_page=${page}&_limit=${PAGE_SIZE}`,
    { signal }
  );
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json();
};

export default function App() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(true);

  const observer = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchItems(page, controller.signal)
      .then((data) => {
        setItems((prev) => [...prev, ...data]);
        setHasMore(data.length === PAGE_SIZE);
      })
      .catch((err) => {
        if (err.name !== "AbortError") setError(err.message);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [page]);

  const lastItemRef = useCallback(
    (node) => {
      if (loading || error) return;
      if (observer.current) observer.current.disconnect();

      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          setPage((p) => p + 1);
        }
      });

      if (node) observer.current.observe(node);
    },
    [loading, error, hasMore]
  );

  const retry = () => {
    setError(null);
    setLoading(true);
    fetchItems(page)
      .then((data) => {
        setItems((prev) => [...prev, ...data]);
        setHasMore(data.length === PAGE_SIZE);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  return (
    <div style={{ maxWidth: 600, margin: "0 auto" }}>
      {items.map((item, i) => (
        <div
          key={item.id}
          ref={i === items.length - 1 ? lastItemRef : null}
          style={{ padding: 16, borderBottom: "1px solid #ddd" }}
        >
          <h4>{item.title}</h4>
          <p>{item.body}</p>
        </div>
      ))}

      {loading && <p>Loading...</p>}
      {error && (
        <p>
          {error} <button onClick={retry}>Retry</button>
        </p>
      )}
      {!hasMore && <p>No more items</p>}
    </div>
  );
}