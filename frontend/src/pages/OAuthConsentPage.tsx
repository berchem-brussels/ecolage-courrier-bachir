/**
 * Écran de consentement OAuth 2.1 du connecteur MCP (standard 7.4), version 0.8.0, étape 21. Un assistant IA demande à agir au nom de
 * la personne connectée : l'écran dit qui demande (le nom que l'assistant a déclaré) et vers quelle adresse il sera renvoyé, et ce que
 * l'accord permet. « Autoriser » ou « Refuser » renvoient chez l'assistant ; le serveur recontrôle la demande entière à ce moment.
 * La demande arrive dans le chemin (base64url) : elle survit ainsi au passage par l'écran de connexion.
 */
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Button, Card, Space, Spin, Typography } from 'antd';
import { RobotOutlined } from '@ant-design/icons';
import api, { ApiError, qs } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { redirector } from './LoginPage';

const KEYS = ['client_id', 'redirect_uri', 'response_type', 'code_challenge', 'code_challenge_method', 'state'] as const;

/** Demande lue dans le chemin : un objet de textes courts aux clés connues, sinon null. */
export function decodeRequest(part: string | undefined): Record<string, string> | null {
  try {
    const b64 = String(part || '').replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))));
    if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
    const out: Record<string, string> = {};
    for (const k of KEYS) if (typeof json[k] === 'string' && json[k].length <= 500) out[k] = json[k];
    return out.client_id && out.redirect_uri ? out : null;
  } catch { return null; }
}

export default function OAuthConsentPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { req } = useParams();
  const request = useMemo(() => decodeRequest(req), [req]);
  const [info, setInfo] = useState<{ client_name: string; redirect_host: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!request) { setError(t('oauth.invalid')); return; }
    api.get<{ client_name: string; redirect_host: string }>(`/oauth/consent${qs(request)}`).then(setInfo).catch((e) => setError(e instanceof ApiError ? e.message : t('common.error')));
  }, [request, t]);
  const decide = async (approve: boolean) => {
    if (!request) return;
    setBusy(true);
    try {
      const r = await api.post<{ redirect: string }>('/oauth/consent', { ...request, approve });
      redirector.go(r.redirect);
    } catch (e) { setError(e instanceof ApiError ? e.message : t('common.error')); setBusy(false); }
  };
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '8vh 16px' }}>
      <Card style={{ maxWidth: 560, width: '100%' }}>
        <Typography.Title level={1} style={{ fontSize: 22 }}><RobotOutlined /> {t('oauth.title')}</Typography.Title>
        {error && <Alert type="error" showIcon message={error} />}
        {!error && !info && <Spin />}
        {!error && info && (
          <>
            <Typography.Paragraph><strong>{info.client_name}</strong> {t('oauth.asks')} <strong>{`${user?.first_name || ''} ${user?.last_name || ''}`.trim()}</strong> ({user?.email}).</Typography.Paragraph>
            <Typography.Paragraph>{t('oauth.returns')} <strong>{info.redirect_host}</strong></Typography.Paragraph>
            <Alert type="info" showIcon style={{ marginBottom: 16 }} message={t('oauth.scope.title')} description={<ul style={{ margin: 0, paddingLeft: 18 }}><li>{t('oauth.scope.rights')}</li><li>{t('oauth.scope.confirm')}</li><li>{t('oauth.scope.revoke')}</li></ul>} />
            <Alert type="warning" showIcon style={{ marginBottom: 16 }} message={t('oauth.warning')} />
            <Space wrap>
              <Button type="primary" loading={busy} onClick={() => decide(true)}>{t('oauth.approve')}</Button>
              <Button loading={busy} onClick={() => decide(false)}>{t('oauth.deny')}</Button>
            </Space>
          </>
        )}
      </Card>
    </div>
  );
}
