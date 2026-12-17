/** Affiche un texte d'aide : {{clé}} devient le libellé réel de l'interface, [[n]] un repère numéroté, **texte** du gras. */
import React from 'react';
import { useI18n } from '../contexts/I18nContext';

export function Mark({ n }: { n: string }) {
  return <span className="help-mark" aria-label={`(${n})`}>{n}</span>;
}

/** Titre de procédure ou de parcours : {{clé}} devient le libellé, sans guillemets ; repères et gras retirés (kit de Renaud, 0.11.0). */
export function plainTitle(text: string, t: (k: string) => string): string {
  return text.replace(/\{\{([a-z0-9_.]+)\}\}/g, (_, k) => t(k)).replace(/\[\[\d+\]\]|\*\*/g, '');
}

export default function RichText({ text }: { text: string }) {
  const { t } = useI18n();
  const parts = text.split(/(\{\{[a-z0-9_.]+\}\}|\[\[\d+\]\]|\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) => {
        const key = /^\{\{([a-z0-9_.]+)\}\}$/.exec(p);
        if (key) return <strong key={i} className="help-ui">« {t(key[1])} »</strong>;
        const mark = /^\[\[(\d+)\]\]$/.exec(p);
        if (mark) return <Mark key={i} n={mark[1]} />;
        const bold = /^\*\*([^*]+)\*\*$/.exec(p);
        if (bold) return <strong key={i}>{bold[1]}</strong>;
        return <React.Fragment key={i}>{p}</React.Fragment>;
      })}
    </>
  );
}
