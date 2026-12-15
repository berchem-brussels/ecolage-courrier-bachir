/**
 * Contacts : fenêtre de création ou de modification, et sélecteur avec recherche pendant la frappe (CDC CE-045).
 * La liste déroulante sert à chercher dans un catalogue, avec showSearch (standard v3.2, section 12.4).
 */
import { useEffect, useRef, useState } from 'react';
import { Button, Form, Input, Modal, Radio, Select, Space, Tag, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import api, { ApiError, qs } from '../api';
import GroupItem from './GroupItem';
import { useI18n } from '../contexts/I18nContext';
import { contactLabel } from '../labels';

export interface Contact {
  id: number; kind: 'personne' | 'organisation'; name: string; first_name: string | null; organisation: string | null; email: string | null;
  phone: string | null; street: string | null; postal_code: string | null; city: string | null; country: string | null;
  lang: 'fr' | 'nl' | 'autre'; company_number: string | null; is_demo: number; is_active: number; cancel_reason: string | null;
  /** Version 0.6.6 : organisation reliée (contact de la liste) et contact qui remplace un doublon fusionné. */
  organisation_id?: number | null; organisation_name?: string | null; merged_into?: number | null;
}

/** Numéro BCE : dix chiffres commençant par 0 ou 1, chiffre de contrôle 97 - (huit premiers mod 97) ; même règle que le serveur. */
export function bceValid(value: string): boolean {
  const d = value.toUpperCase().replace(/^BE/, '').replace(/[\s.\-]/g, '');
  if (!/^\d{9,10}$/.test(d)) return false;
  const n = d.length === 9 ? `0${d}` : d;
  if (n[0] !== '0' && n[0] !== '1') return false;
  return 97 - (Number(n.slice(0, 8)) % 97) === Number(n.slice(8));
}

/** Choix d'un contact actif d'une nature donnée, avec recherche pendant la frappe (organisation reliée, contact gardé d'une fusion). */
export function ContactSearchSelect({ value, onChange, id, kind, exclude, initial, label }: {
  value?: number | null; onChange?: (v: number | null) => void; id?: string; kind: 'personne' | 'organisation'; exclude?: number; initial?: { id: number; label: string } | null; label: string;
}) {
  const { t } = useI18n();
  const [options, setOptions] = useState<{ value: number; label: string }[]>(initial ? [{ value: initial.id, label: initial.label }] : []);
  const timer = useRef<number | undefined>(undefined);
  const search = (q: string) => {
    window.clearTimeout(timer.current);
    if (q.trim().length < 2) return;
    timer.current = window.setTimeout(async () => {
      try {
        const r = await api.page<Contact>(`/contacts${qs({ q: q.trim(), is_active: 1, kind, limit: 20 })}`);
        setOptions(r.data.filter((c) => c.id !== exclude).map((c) => ({ value: c.id, label: `${contactLabel(c)}${c.city ? `, ${c.city}` : ''}` })));
      } catch { setOptions([]); }
    }, 250);
  };
  return (
    <Select id={id} showSearch allowClear filterOption={false} value={value ?? undefined} placeholder={t('contact.search.short')} aria-label={label}
      onSearch={search} notFoundContent={null} options={options} onChange={(v) => onChange?.(v ?? null)} />
  );
}

export function ContactFormModal({ open, contact, onClose, onSaved }: {
  open: boolean; contact?: Contact | null; onClose: () => void; onSaved: (c: Contact) => void;
}) {
  const { t, hint } = useI18n();
  const [form] = Form.useForm();
  const kind = Form.useWatch('kind', form);
  useEffect(() => {
    if (open) { form.resetFields(); form.setFieldsValue(contact || { kind: 'personne', lang: 'fr' }); }
  }, [open, contact, form]);
  const save = async (v: Partial<Contact>) => {
    const body = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x === '' || x === undefined ? null : x]));
    try {
      const c = contact ? await api.put<Contact>(`/contacts/${contact.id}`, body) : await api.post<Contact>('/contacts', body);
      onSaved(c);
    } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); }
  };
  return (
    <Modal open={open} title={contact ? t('contact.edit') : t('contact.new')} okText={t('common.save')} cancelText={t('common.cancel')}
      onOk={() => form.submit()} onCancel={onClose} destroyOnClose>
      <Form form={form} layout="vertical" onFinish={save}>
        <GroupItem name="kind" tooltip={hint('contact.kind')} label={t('contact.kind')}>
          <Radio.Group aria-label={t('contact.kind')} optionType="button" options={[{ value: 'personne', label: t('contact.kind.personne') }, { value: 'organisation', label: t('contact.kind.organisation') }]} />
        </GroupItem>
        <Form.Item name="name" tooltip={hint('contact.name')} label={kind === 'organisation' ? t('contact.name.organisation') : t('contact.name')} rules={[{ required: true, max: 200 }]}><Input autoComplete="off" /></Form.Item>
        {kind !== 'organisation' && (
          <>
            <Form.Item name="first_name" tooltip={hint('contact.first_name')} label={t('contact.first_name')} rules={[{ max: 100 }]}><Input autoComplete="off" /></Form.Item>
            <Form.Item name="organisation_id" tooltip={hint('contact.organisation_id')} label={t('contact.organisation_id')}>
              <ContactSearchSelect kind="organisation" label={t('contact.organisation_id')} exclude={contact?.id}
                initial={contact?.organisation_id ? { id: contact.organisation_id, label: contact.organisation_name || '' } : null} />
            </Form.Item>
            {contact?.organisation && (
              <Form.Item name="organisation" tooltip={hint('contact.organisation')} label={t('contact.organisation.free')} rules={[{ max: 200 }]}><Input autoComplete="off" /></Form.Item>
            )}
          </>
        )}
        <GroupItem name="lang" tooltip={hint('contact.lang')} label={t('contact.lang')}>
          <Radio.Group aria-label={t('contact.lang')} optionType="button" options={(['fr', 'nl', 'autre'] as const).map((l) => ({ value: l, label: t(`mail.lang.${l}`) }))} />
        </GroupItem>
        <Space wrap style={{ width: '100%' }}>
          <Form.Item name="email" tooltip={hint('contact.email')} label={t('contact.email')} rules={[{ type: 'email', max: 200 }]}><Input autoComplete="off" /></Form.Item>
          <Form.Item name="phone" tooltip={hint('contact.phone')} label={t('contact.phone')} rules={[{ max: 50 }]}><Input autoComplete="off" /></Form.Item>
        </Space>
        <Form.Item name="street" tooltip={hint('contact.street')} label={t('contact.street')} rules={[{ max: 200 }]}><Input autoComplete="off" /></Form.Item>
        <Space wrap style={{ width: '100%' }}>
          <Form.Item name="postal_code" tooltip={hint('contact.postal_code')} label={t('contact.postal_code')} rules={[{ max: 20 }]}><Input autoComplete="off" style={{ width: 110 }} /></Form.Item>
          <Form.Item name="city" tooltip={hint('contact.city')} label={t('contact.city')} rules={[{ max: 100 }]}><Input autoComplete="off" /></Form.Item>
          <Form.Item name="country" tooltip={hint('contact.country')} label={t('contact.country')} rules={[{ max: 100 }]}><Input autoComplete="off" /></Form.Item>
        </Space>
        {kind === 'organisation' && (
          <Form.Item name="company_number" tooltip={hint('contact.company_number')} label={t('contact.company_number')}
            rules={[{ max: 20 }, { validator: (_, v) => (!v || bceValid(String(v)) ? Promise.resolve() : Promise.reject(new Error(t('contact.bce.invalid')))) }]}>
            <Input autoComplete="off" placeholder="0123.456.749" />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
}

/** Sélecteur d'expéditeur : recherche à partir de deux lettres ; « Nouveau contact » crée et choisit sans quitter le formulaire. */
export function ContactPicker({ value, onChange, onPicked, id, initial, label }: {
  value?: number; onChange?: (v: number | undefined) => void; onPicked?: (c: Contact) => void; id?: string; initial?: Contact | null; label?: string;
}) {
  const { t, hint } = useI18n();
  const [options, setOptions] = useState<Contact[]>(initial ? [initial] : []);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const search = (q: string) => {
    window.clearTimeout(timer.current);
    if (q.trim().length < 2) return;
    timer.current = window.setTimeout(async () => {
      setLoading(true);
      try { setOptions((await api.page<Contact>(`/contacts${qs({ q: q.trim(), is_active: 1, limit: 20 })}`)).data); } catch { setOptions([]); } finally { setLoading(false); }
    }, 250);
  };
  const choose = (c: Contact) => {
    setOptions((o) => (o.some((x) => x.id === c.id) ? o : [c, ...o]));
    onChange?.(c.id);
    onPicked?.(c);
  };
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, width: '100%' }}>
      <Select id={id} showSearch allowClear filterOption={false} value={value} loading={loading} placeholder={t('contact.pick')}
        aria-label={label || t('mail.sender')} style={{ flex: '1 1 220px', minWidth: 0 }} onSearch={search} notFoundContent={null}
        onChange={(v) => { onChange?.(v); const c = options.find((o) => o.id === v); if (c) onPicked?.(c); }}
        options={options.map((c) => ({ value: c.id, label: <span>{contactLabel(c)}{c.city ? `, ${c.city}` : ''} {c.is_demo ? <Tag>{t('common.fictive')}</Tag> : null}</span> }))} />
      <Button icon={<PlusOutlined />} onClick={() => setCreating(true)}>{t('contact.new')}</Button>
      <ContactFormModal open={creating} onClose={() => setCreating(false)}
        onSaved={(c) => { setCreating(false); choose(c); message.success(t('contact.created')); }} />
    </div>
  );
}
