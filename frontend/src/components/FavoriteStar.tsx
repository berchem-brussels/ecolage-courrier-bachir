/**
 * Étoile d'un courrier (CDC CE-155, version 0.6.7) : propre à la personne, sans aucun droit en plus. Un clic sur l'étoile d'une ligne
 * n'ouvre pas la fiche. Le serveur refuse l'étoile d'un courrier que la personne ne lit pas.
 */
import { useState } from 'react';
import { Button, message } from 'antd';
import { StarFilled, StarOutlined } from '@ant-design/icons';
import api, { ApiError } from '../api';
import { useI18n } from '../contexts/I18nContext';

export default function FavoriteStar({ id, value, onChange, size = 'small' }: { id: number; value: boolean; onChange?: (v: boolean) => void; size?: 'small' | 'middle' }) {
  const { t } = useI18n();
  const [on, setOn] = useState(value);
  const [busy, setBusy] = useState(false);
  const label = on ? t('fav.remove') : t('fav.add');
  const toggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setBusy(true);
    try {
      const r = await api.put<{ favorite: boolean }>(`/mails/${id}/favorite`, { favorite: !on });
      setOn(r.favorite);
      onChange?.(r.favorite);
    } catch (err) { message.error(err instanceof ApiError ? err.message : t('common.error')); } finally { setBusy(false); }
  };
  return (
    <Button type="text" size={size} loading={busy} aria-label={label} aria-pressed={on} title={label} onClick={toggle}
      icon={on ? <StarFilled style={{ color: '#d48806' }} /> : <StarOutlined />} />
  );
}
