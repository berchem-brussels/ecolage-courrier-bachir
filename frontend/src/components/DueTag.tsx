/**
 * Échéance d'un courrier (CDC CE-074, CE-078) : la date, une étiquette rouge « En retard » quand elle est dépassée, une étiquette
 * « Prolongée » dont l'infobulle donne la date d'origine. Rien n'est affiché quand le type de courrier n'a pas de délai.
 */
import { Tag } from 'antd';
import dayjs from 'dayjs';
import { useI18n } from '../contexts/I18nContext';

export interface DueFields { due_date?: string | null; due_original?: string | null; late?: boolean }

export default function DueTag({ m }: { m: DueFields }) {
  const { t } = useI18n();
  if (!m.due_date) return null;
  const prolonged = !!m.due_original && m.due_original !== m.due_date;
  return (
    <span style={{ whiteSpace: 'nowrap' }}>
      {dayjs(m.due_date).format('L')}
      {m.late && <Tag color="red" style={{ marginLeft: 6 }}>{t('due.late')}</Tag>}
      {prolonged && <Tag style={{ marginLeft: 6 }} title={`${t('due.original')} : ${dayjs(m.due_original).format('L')}`}>{t('due.extended')}</Tag>}
    </span>
  );
}
