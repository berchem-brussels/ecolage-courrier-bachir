/**
 * Filtres d'une liste de courriers (CDC CE-121) : période de réception, type, service traitant (registre), urgence, niveau de
 * confidentialité. Le panneau se replie ; son compteur dit combien de filtres sont actifs ; tout se garde dans l'adresse.
 * Les listes de types et de services se chargent à l'ouverture du panneau, pas avant.
 */
import { useEffect, useState } from 'react';
import { Badge, Button, Card, Checkbox, DatePicker, Radio, Select, Space, Typography } from 'antd';
import { FilterOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api, { qs } from '../api';
import { useI18n } from '../contexts/I18nContext';
import { pick } from '../labels';
import { FILTER_PARAMS, activeFilterCount } from '../listQuery';

interface Option { id: number; label_fr: string; label_nl: string | null; name_fr?: string; name_nl?: string | null }

export default function ListFilters({ entityId, params, setParams, withService = false }: {
  entityId?: number; params: URLSearchParams; setParams: (p: URLSearchParams) => void; withService?: boolean;
}) {
  const { t, lang } = useI18n();
  const count = activeFilterCount(params);
  const [open, setOpen] = useState(count > 0);
  const [types, setTypes] = useState<Option[]>([]);
  const [services, setServices] = useState<Option[]>([]);

  useEffect(() => {
    if (!open || !entityId) return;
    api.get<Option[]>(`/mail-types${qs({ entity_id: entityId })}`).then((r) => setTypes(Array.isArray(r) ? r : [])).catch(() => setTypes([]));
    if (withService) api.get<Option[]>(`/services${qs({ entity_id: entityId })}`).then((r) => setServices(Array.isArray(r) ? r : [])).catch(() => setServices([]));
  }, [open, entityId, withService]);

  const set = (k: string, v: string | undefined) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v); else p.delete(k);
    p.delete('page');
    setParams(p);
  };
  const reset = () => {
    const p = new URLSearchParams(params);
    FILTER_PARAMS.forEach((k) => p.delete(k));
    p.delete('page');
    setParams(p);
  };
  const date = (k: string) => (params.get(k) ? dayjs(params.get(k)) : null);

  return (
    <div style={{ marginBottom: 16 }}>
      <Badge count={count} size="small" offset={[-4, 4]}>
        <Button icon={<FilterOutlined />} aria-expanded={open} onClick={() => setOpen(!open)}>{t('filters.title')}</Button>
      </Badge>
      {open && (
        <Card size="small" style={{ marginTop: 8 }} role="group" aria-label={t('filters.title')}>
          <Space wrap align="end" size={16}>
            <div>
              <label htmlFor="flt-du" style={{ display: 'block', marginBottom: 4 }}>{t('filters.from')}</label>
              <DatePicker id="flt-du" value={date('du')} format="DD/MM/YYYY" allowClear onChange={(d) => set('du', d ? d.format('YYYY-MM-DD') : undefined)} />
            </div>
            <div>
              <label htmlFor="flt-au" style={{ display: 'block', marginBottom: 4 }}>{t('filters.to')}</label>
              <DatePicker id="flt-au" value={date('au')} format="DD/MM/YYYY" allowClear onChange={(d) => set('au', d ? d.format('YYYY-MM-DD') : undefined)} />
            </div>
            <div>
              <label htmlFor="flt-type" style={{ display: 'block', marginBottom: 4 }}>{t('filters.type')}</label>
              <Select id="flt-type" allowClear showSearch optionFilterProp="label" style={{ minWidth: 200 }} placeholder={t('common.all')} value={params.get('type') ? Number(params.get('type')) : undefined}
                options={types.map((o) => ({ value: o.id, label: pick(o, 'label', lang) }))} onChange={(v) => set('type', v ? String(v) : undefined)} />
            </div>
            {withService && (
              <div>
                <label htmlFor="flt-service" style={{ display: 'block', marginBottom: 4 }}>{t('filters.service')}</label>
                <Select id="flt-service" allowClear showSearch optionFilterProp="label" style={{ minWidth: 220 }} placeholder={t('common.all')} value={params.get('service') ? Number(params.get('service')) : undefined}
                  options={services.map((o) => ({ value: o.id, label: pick({ x_fr: o.name_fr, x_nl: o.name_nl }, 'x', lang) }))} onChange={(v) => set('service', v ? String(v) : undefined)} />
              </div>
            )}
            <div>
              <Typography.Text id="flt-urgence-label" style={{ display: 'block', marginBottom: 4 }}>{t('filters.urgency')}</Typography.Text>
              <Radio.Group optionType="button" aria-labelledby="flt-urgence-label" value={params.get('urgence') || ''} onChange={(e) => set('urgence', e.target.value || undefined)}
                options={[{ value: '', label: t('common.all') }, { value: 'normale', label: t('mail.urgency.normale') }, { value: 'urgente', label: t('mail.urgency.urgente') }]} />
            </div>
            <div>
              <label htmlFor="flt-niveau" style={{ display: 'block', marginBottom: 4 }}>{t('filters.level')}</label>
              <Select id="flt-niveau" allowClear style={{ minWidth: 160 }} placeholder={t('common.all')} value={params.get('niveau') || undefined}
                options={(['normal', 'restreint', 'confidentiel'] as const).map((l) => ({ value: l, label: t(`mail.level.${l}`) }))} onChange={(v) => set('niveau', v || undefined)} />
            </div>
            <Checkbox checked={params.get('retard') === '1'} onChange={(e) => set('retard', e.target.checked ? '1' : undefined)}>{t('filters.late')}</Checkbox>
            <Button onClick={reset} disabled={count === 0}>{t('filters.reset')}</Button>
          </Space>
        </Card>
      )}
    </div>
  );
}
