import { useEffect } from 'react';

// Cada pantalla nombra la pestaña: con cinco pestañas abiertas, "Platty"
// repetido cinco veces no decía cuál era cuál.
export default function useDocumentTitle(title) {
  useEffect(() => {
    if (!title) return;
    const previo = document.title;
    document.title = `${title} · Platty`;
    return () => { document.title = previo; };
  }, [title]);
}
