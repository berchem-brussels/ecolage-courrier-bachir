/**
 * Bandeau « Vous remplacez… » (CDC CE-003) : affiché en haut de chaque page tant que la personne remplace quelqu'un aujourd'hui, avec la
 * date de fin. Rien quand il n'y a pas de suppléance en cours. Les suppléances à venir, passées ou annulées n'y figurent pas.
 */
import { Alert } from 'antd';
import dayjs from 'dayjs';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';

export default function SubstitutionBanner() {
  const { t } = useI18n();
  const { user } = useAuth();
  return (
    <>
      {(user?.substituting || []).map((s) => (
        <Alert key={s.id} type="warning" showIcon style={{ marginBottom: 12 }}
          message={`${t('subst.banner')} ${s.first_name} ${s.last_name} (${s.entity_code}) ${t('subst.banner.until')} ${dayjs(s.ends_on).format('L')}`} />
      ))}
    </>
  );
}
