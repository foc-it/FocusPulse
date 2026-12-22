import { useEffect } from 'react';

interface DocumentHeadProps {
  title: string;
  description?: string;
}

export function DocumentHead({ title, description }: DocumentHeadProps) {
  useEffect(() => {
    document.title = title;

    if (!description) return;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = description;
  }, [title, description]);

  return null;
}
