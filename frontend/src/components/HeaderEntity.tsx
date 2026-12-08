/** Sélecteur de l'entité active dans l'en-tête (CE-002, E3) : visible seulement pour qui a un rôle dans deux entités au moins. */
import { Select } from 'antd';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useEntities } from '../hooks';
import { pick } from '../labels';
import { readStoredEntity, storeEntity } from './EntityChoice';

export default function HeaderEntity({ compact }: { compact?: boolean }) {
  const { user } = useAuth();
  const { t, lang } = useI18n();
  const entities = useEntities();
  const [params, setParams] = useSearchParams();
  const mine = useMemo(() => {
    const ids = new Set([...(user?.entity_roles || []).map((r) => r.entity_id), ...(user?.substituting || []).map((s) => s.entity_id)]);
    return entities.filter((e) => ids.has(e.id));
  }, [entities, user]);
  if (mine.length < 2) return null;
  const code = params.get('entite') || readStoredEntity();
  const value = (mine.find((e) => e.code === code) || mine[0]).code;
  return (
    <Select id="header-entity" size="small" aria-label={t('layout.entity')} title={t('layout.entity')} value={value} style={{ width: compact ? 76 : 100 }} labelRender={({ value: v }) => String(v)}
      popupMatchSelectWidth={false} data-testid="header-entity"
      onChange={(v: string) => { storeEntity(v); const p = new URLSearchParams(params); p.set('entite', v); p.delete('page'); setParams(p); }}
      options={mine.map((e) => ({ value: e.code, label: compact ? e.code : `${e.code} · ${pick(e, 'name', lang)}` }))} />
  );
}
